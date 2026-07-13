using LibraryManagementSystem.Api.Contracts;
using LibraryManagementSystem.Api.Data;
using LibraryManagementSystem.Api.Extensions;
using LibraryManagementSystem.Api.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace LibraryManagementSystem.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class BorrowsController(ApplicationDbContext db, IConfiguration configuration) : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> GetAll([FromQuery] string? status, [FromQuery] int? memberId)
    {
        await UpdateOverdueStatuses();
        var role = User.GetRole();
        var currentUserId = User.GetUserId();
        var query = db.BorrowRecords.Include(x => x.Book).Include(x => x.Member).Include(x => x.Fine).AsQueryable();

        if (role == Roles.Member) query = query.Where(x => x.MemberId == currentUserId);
        else if (memberId.HasValue) query = query.Where(x => x.MemberId == memberId.Value);

        if (Enum.TryParse<BorrowStatus>(status, true, out var parsedStatus))
            query = query.Where(x => x.Status == parsedStatus);

        return Ok(await query.OrderByDescending(x => x.BorrowedAt).Select(x => new
        {
            x.Id,
            x.BookId,
            bookTitle = x.Book!.Title,
            coverImageUrl = x.Book.CoverImageUrl,
            x.MemberId,
            memberName = x.Member!.FullName,
            x.BorrowedAt,
            x.DueAt,
            x.ReturnedAt,
            x.RenewalCount,
            status = x.Status.ToString(),
            fineAmount = x.Fine == null ? 0 : x.Fine.Amount,
            fineStatus = x.Fine == null ? null : x.Fine.Status.ToString()
        }).ToListAsync());
    }

    [HttpPost]
    [Authorize(Roles = Roles.Staff)]
    public async Task<IActionResult> Borrow(BorrowRequest request)
    {
        var book = await db.Books.FindAsync(request.BookId);
        var member = await db.Users.FirstOrDefaultAsync(x => x.Id == request.MemberId && x.Role == Roles.Member && x.IsActive);
        if (book is null || member is null) return BadRequest(new { message = "Book or active member not found." });
        if (book.AvailableCopies <= 0) return BadRequest(new { message = "No available copy for this book." });
        if (await db.BorrowRecords.AnyAsync(x => x.BookId == book.Id && x.MemberId == member.Id && x.ReturnedAt == null))
            return BadRequest(new { message = "Member already has an active copy of this book." });

        var record = new BorrowRecord
        {
            BookId = book.Id,
            MemberId = member.Id,
            DueAt = DateTime.UtcNow.AddDays(request.Days)
        };
        book.AvailableCopies--;
        db.BorrowRecords.Add(record);
        db.Notifications.Add(new Notification
        {
            UserId = member.Id,
            Title = "Book borrowed",
            Message = $"You borrowed '{book.Title}'. Due date: {record.DueAt:yyyy-MM-dd}.",
            Type = "Borrow",
            ReferenceKey = $"borrow-{Guid.NewGuid():N}"
        });
        await db.SaveChangesAsync();
        return Ok(new { message = "Book borrowed successfully.", record.Id, record.DueAt });
    }

    [HttpPost("{id:int}/return")]
    public async Task<IActionResult> Return(int id)
    {
        var role = User.GetRole();
        var userId = User.GetUserId();

        var query = db.BorrowRecords
            .Include(x => x.Book)
            .Include(x => x.Member)
            .Include(x => x.Fine)
            .AsQueryable();

        if (role == Roles.Member)
            query = query.Where(x => x.MemberId == userId);

        var record = await query.FirstOrDefaultAsync(x => x.Id == id);

        if (record is null)
        {
            return role == Roles.Member
                ? NotFound(new { message = "This borrow record does not belong to you." })
                : NotFound(new { message = "Borrow record not found." });
        }

        if (record.ReturnedAt is not null)
            return BadRequest(new { message = "Book is already returned." });

        record.ReturnedAt = DateTime.UtcNow;
        record.Status = BorrowStatus.Returned;

        if (record.Book!.AvailableCopies < record.Book.TotalCopies)
            record.Book.AvailableCopies++;

        var amount = CalculateFine(record.DueAt, record.ReturnedAt.Value);
        if (amount > 0 && record.Fine is null)
            db.Fines.Add(new Fine { BorrowRecordId = record.Id, Amount = amount });

        db.Notifications.Add(new Notification
        {
            UserId = record.MemberId,
            Title = "Book returned",
            Message = amount > 0
                ? $"'{record.Book.Title}' was returned. An overdue fine of ${amount:0.00} was added."
                : $"'{record.Book.Title}' was returned successfully.",
            Type = "Return",
            ReferenceKey = $"return-{record.Id}"
        });
        await db.SaveChangesAsync();
        return Ok(new { message = "Book returned successfully.", fine = amount });
    }

    [HttpPost("{id:int}/renew")]
    public async Task<IActionResult> Renew(int id)
    {
        var record = await db.BorrowRecords.Include(x => x.Book).FirstOrDefaultAsync(x => x.Id == id);
        if (record is null) return NotFound(new { message = "Borrow record not found." });
        var isMember = User.GetRole() == Roles.Member;
        if (isMember && record.MemberId != User.GetUserId()) return Forbid();
        if (record.ReturnedAt is not null) return BadRequest(new { message = "Returned books cannot be renewed." });
        if (record.DueAt < DateTime.UtcNow) return BadRequest(new { message = "Overdue books must be returned before renewal." });
        if (record.RenewalCount >= 2) return BadRequest(new { message = "Maximum of two renewals reached." });

        record.DueAt = record.DueAt.AddDays(7);
        record.RenewalCount++;
        db.Notifications.Add(new Notification
        {
            UserId = record.MemberId,
            Title = "Borrow renewed",
            Message = $"'{record.Book!.Title}' was renewed. New due date: {record.DueAt:yyyy-MM-dd}.",
            Type = "Renew",
            ReferenceKey = $"renew-{record.Id}-{record.RenewalCount}"
        });
        await db.SaveChangesAsync();
        return Ok(new { message = "Borrow renewed successfully.", record.DueAt, record.RenewalCount });
    }

    private decimal CalculateFine(DateTime dueAt, DateTime endAt)
    {
        if (endAt <= dueAt) return 0;
        var days = (int)Math.Ceiling((endAt - dueAt).TotalDays);
        var rate = configuration.GetValue<decimal>("Fine:DailyRate", 0.50m);
        return days * rate;
    }

    private async Task UpdateOverdueStatuses()
    {
        var records = await db.BorrowRecords.Where(x => x.ReturnedAt == null && x.DueAt < DateTime.UtcNow && x.Status == BorrowStatus.Borrowed).ToListAsync();
        foreach (var record in records) record.Status = BorrowStatus.Overdue;
        if (records.Count > 0) await db.SaveChangesAsync();
    }
}
