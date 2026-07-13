using System.Data;
using LibraryManagementSystem.Api.Contracts;
using LibraryManagementSystem.Api.Data;
using LibraryManagementSystem.Api.Extensions;
using LibraryManagementSystem.Api.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace LibraryManagementSystem.Api.Controllers;

[ApiController]
[Route("api/borrow-requests")]
[Authorize]
public class BorrowRequestsController(ApplicationDbContext db) : ControllerBase
{
    [HttpPost("{bookId:int}")]
    [Authorize(Roles = Roles.Member)]
    public async Task<IActionResult> Send(int bookId)
    {
        var memberId = User.GetUserId();
        var member = await db.Users.FirstOrDefaultAsync(x =>
            x.Id == memberId && x.Role == Roles.Member && x.IsActive);

        if (member is null)
            return Unauthorized(new { message = "Your member account is inactive or unavailable." });

        var book = await db.Books.FirstOrDefaultAsync(x => x.Id == bookId);
        if (book is null) return NotFound(new { message = "Book not found." });
        if (book.AvailableCopies <= 0)
            return BadRequest(new { message = "This book currently has no available copy." });

        var hasActiveCopy = await db.BorrowRecords.AnyAsync(x =>
            x.MemberId == memberId && x.BookId == bookId && x.ReturnedAt == null);
        if (hasActiveCopy)
            return BadRequest(new { message = "You already have an active copy of this book." });

        var hasPendingRequest = await db.BorrowRequests.AnyAsync(x =>
            x.MemberId == memberId && x.BookId == bookId && x.Status == BorrowRequestStatus.Pending);
        if (hasPendingRequest)
            return BadRequest(new { message = "You already sent a pending request for this book." });

        var activeBorrowCount = await db.BorrowRecords.CountAsync(x =>
            x.MemberId == memberId && x.ReturnedAt == null);
        if (activeBorrowCount >= 5)
            return BadRequest(new { message = "You cannot have more than five active borrowed books." });

        var request = new BorrowRequestEntity
        {
            BookId = bookId,
            MemberId = memberId,
            Status = BorrowRequestStatus.Pending,
            RequestedAt = DateTime.UtcNow
        };

        db.BorrowRequests.Add(request);

        var staffIds = await db.Users
            .Where(x => x.IsActive && (x.Role == Roles.Admin || x.Role == Roles.Librarian))
            .Select(x => x.Id)
            .ToListAsync();

        foreach (var staffId in staffIds)
        {
            db.Notifications.Add(new Notification
            {
                UserId = staffId,
                Title = "New borrow request",
                Message = $"{member.FullName} requested '{book.Title}'.",
                Type = "BorrowRequest",
                ReferenceKey = $"borrow-request-{Guid.NewGuid():N}"
            });
        }

        await db.SaveChangesAsync();

        return Ok(new
        {
            message = "Borrow request sent successfully.",
            request.Id,
            status = request.Status.ToString()
        });
    }

    [HttpGet("my")]
    [Authorize(Roles = Roles.Member)]
    public async Task<IActionResult> GetMyRequests()
    {
        var memberId = User.GetUserId();

        var requests = await db.BorrowRequests
            .AsNoTracking()
            .Where(x => x.MemberId == memberId)
            .OrderByDescending(x => x.RequestedAt)
            .Select(x => new
            {
                x.Id,
                x.BookId,
                bookTitle = x.Book!.Title,
                coverImageUrl = x.Book.CoverImageUrl,
                x.RequestedAt,
                x.ReviewedAt,
                status = x.Status.ToString(),
                x.RejectionReason
            })
            .ToListAsync();

        return Ok(requests);
    }

    [HttpDelete("{id:int}")]
    [Authorize(Roles = Roles.Member)]
    public async Task<IActionResult> Cancel(int id)
    {
        var memberId = User.GetUserId();
        var request = await db.BorrowRequests.FirstOrDefaultAsync(x =>
            x.Id == id && x.MemberId == memberId);

        if (request is null)
            return NotFound(new { message = "Request not found or it does not belong to you." });
        if (request.Status != BorrowRequestStatus.Pending)
            return BadRequest(new { message = "Only pending requests can be cancelled." });

        db.BorrowRequests.Remove(request);
        await db.SaveChangesAsync();
        return Ok(new { message = "Borrow request cancelled." });
    }

    [HttpGet]
    [Authorize(Roles = Roles.Staff)]
    public async Task<IActionResult> GetAll([FromQuery] string? status)
    {
        var query = db.BorrowRequests.AsNoTracking().AsQueryable();

        if (Enum.TryParse<BorrowRequestStatus>(status, true, out var parsedStatus))
            query = query.Where(x => x.Status == parsedStatus);

        var requests = await query
            .OrderByDescending(x => x.RequestedAt)
            .Select(x => new
            {
                x.Id,
                x.BookId,
                bookTitle = x.Book!.Title,
                coverImageUrl = x.Book.CoverImageUrl,
                availableCopies = x.Book.AvailableCopies,
                x.MemberId,
                memberName = x.Member!.FullName,
                memberEmail = x.Member.Email,
                x.RequestedAt,
                x.ReviewedAt,
                reviewedBy = x.ReviewedByUser == null ? null : x.ReviewedByUser.FullName,
                status = x.Status.ToString(),
                x.RejectionReason
            })
            .ToListAsync();

        return Ok(requests);
    }

    [HttpPost("{id:int}/approve")]
    [Authorize(Roles = Roles.Staff)]
    public async Task<IActionResult> Approve(int id)
    {
        var reviewerId = User.GetUserId();
        await using var transaction = await db.Database.BeginTransactionAsync(IsolationLevel.Serializable);

        try
        {
            var request = await db.BorrowRequests
                .Include(x => x.Book)
                .Include(x => x.Member)
                .FirstOrDefaultAsync(x => x.Id == id);

            if (request is null) return NotFound(new { message = "Borrow request not found." });
            if (request.Status != BorrowRequestStatus.Pending)
                return BadRequest(new { message = "This request has already been reviewed." });
            if (request.Member is null || !request.Member.IsActive || request.Member.Role != Roles.Member)
                return BadRequest(new { message = "The member account is inactive or unavailable." });
            if (request.Book is null || request.Book.AvailableCopies <= 0)
                return BadRequest(new { message = "No available copy remains for this book." });

            var hasActiveCopy = await db.BorrowRecords.AnyAsync(x =>
                x.MemberId == request.MemberId && x.BookId == request.BookId && x.ReturnedAt == null);
            if (hasActiveCopy)
                return BadRequest(new { message = "The member already has an active copy of this book." });

            var activeBorrowCount = await db.BorrowRecords.CountAsync(x =>
                x.MemberId == request.MemberId && x.ReturnedAt == null);
            if (activeBorrowCount >= 5)
                return BadRequest(new { message = "The member already has the maximum of five active books." });

            var borrowedAt = DateTime.UtcNow;
            var record = new BorrowRecord
            {
                BookId = request.BookId,
                MemberId = request.MemberId,
                BorrowedAt = borrowedAt,
                DueAt = borrowedAt.AddDays(14),
                Status = BorrowStatus.Borrowed
            };

            request.Status = BorrowRequestStatus.Approved;
            request.ReviewedAt = borrowedAt;
            request.ReviewedByUserId = reviewerId;
            request.RejectionReason = null;
            request.Book.AvailableCopies--;

            db.BorrowRecords.Add(record);
            db.Notifications.Add(new Notification
            {
                UserId = request.MemberId,
                Title = "Borrow request approved",
                Message = $"Your request for '{request.Book.Title}' was approved. Due date: {record.DueAt:yyyy-MM-dd}.",
                Type = "BorrowApproved",
                ReferenceKey = $"borrow-request-approved-{request.Id}"
            });

            await db.SaveChangesAsync();
            await transaction.CommitAsync();

            return Ok(new
            {
                message = "Borrow request approved successfully.",
                borrowId = record.Id,
                record.DueAt
            });
        }
        catch
        {
            await transaction.RollbackAsync();
            throw;
        }
    }

    [HttpPost("{id:int}/reject")]
    [Authorize(Roles = Roles.Staff)]
    public async Task<IActionResult> Reject(int id, RejectBorrowRequestRequest requestBody)
    {
        var request = await db.BorrowRequests
            .Include(x => x.Book)
            .FirstOrDefaultAsync(x => x.Id == id);

        if (request is null) return NotFound(new { message = "Borrow request not found." });
        if (request.Status != BorrowRequestStatus.Pending)
            return BadRequest(new { message = "This request has already been reviewed." });

        request.Status = BorrowRequestStatus.Rejected;
        request.ReviewedAt = DateTime.UtcNow;
        request.ReviewedByUserId = User.GetUserId();
        request.RejectionReason = string.IsNullOrWhiteSpace(requestBody.Reason)
            ? "No reason provided."
            : requestBody.Reason.Trim();

        db.Notifications.Add(new Notification
        {
            UserId = request.MemberId,
            Title = "Borrow request rejected",
            Message = $"Your request for '{request.Book!.Title}' was rejected. Reason: {request.RejectionReason}",
            Type = "BorrowRejected",
            ReferenceKey = $"borrow-request-rejected-{request.Id}"
        });

        await db.SaveChangesAsync();
        return Ok(new { message = "Borrow request rejected." });
    }
}
