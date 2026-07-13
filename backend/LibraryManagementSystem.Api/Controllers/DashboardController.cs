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
public class DashboardController(ApplicationDbContext db) : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> Get()
    {
        await UpdateOverdueStatuses();
        var role = User.GetRole();
        var userId = User.GetUserId();

        var borrowQuery = db.BorrowRecords.AsQueryable();
        if (role == Roles.Member) borrowQuery = borrowQuery.Where(x => x.MemberId == userId);

        var result = new
        {
            totalBooks = await db.Books.SumAsync(x => x.TotalCopies),
            totalTitles = await db.Books.CountAsync(),
            totalMembers = await db.Users.CountAsync(x => x.Role == Roles.Member && x.IsActive),
            borrowedBooks = await borrowQuery.CountAsync(x => x.ReturnedAt == null),
            availableBooks = await db.Books.SumAsync(x => x.AvailableCopies),
            overdueBooks = await borrowQuery.CountAsync(x => x.Status == BorrowStatus.Overdue),
            unpaidFines = await db.Fines
                .Where(x => x.Status == FineStatus.Unpaid && (role != Roles.Member || x.BorrowRecord!.MemberId == userId))
                .SumAsync(x => (decimal?)x.Amount) ?? 0,
            recentBorrows = await borrowQuery
                .Include(x => x.Book)
                .Include(x => x.Member)
                .OrderByDescending(x => x.BorrowedAt)
                .Take(6)
                .Select(x => new
                {
                    x.Id,
                    bookTitle = x.Book!.Title,
                    memberName = x.Member!.FullName,
                    x.BorrowedAt,
                    x.DueAt,
                    status = x.Status.ToString()
                }).ToListAsync()
        };

        return Ok(result);
    }

    private async Task UpdateOverdueStatuses()
    {
        var records = await db.BorrowRecords
            .Where(x => x.ReturnedAt == null && x.DueAt < DateTime.UtcNow && x.Status == BorrowStatus.Borrowed)
            .ToListAsync();
        foreach (var record in records) record.Status = BorrowStatus.Overdue;
        if (records.Count > 0) await db.SaveChangesAsync();
    }
}
