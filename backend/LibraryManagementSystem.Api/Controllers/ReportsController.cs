using LibraryManagementSystem.Api.Data;
using LibraryManagementSystem.Api.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace LibraryManagementSystem.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = Roles.Admin + "," + Roles.Librarian)]
public class ReportsController(ApplicationDbContext db) : ControllerBase
{
    [HttpGet("borrows")]
    public async Task<IActionResult> BorrowReport([FromQuery] DateTime? from, [FromQuery] DateTime? to)
    {
        var query = db.BorrowRecords.Include(x => x.Book).Include(x => x.Member).AsQueryable();
        if (from.HasValue) query = query.Where(x => x.BorrowedAt >= from.Value);
        if (to.HasValue) query = query.Where(x => x.BorrowedAt < to.Value.AddDays(1));
        return Ok(await query.OrderByDescending(x => x.BorrowedAt).Select(x => new
        {
            x.Id,
            bookTitle = x.Book!.Title,
            memberName = x.Member!.FullName,
            x.BorrowedAt,
            x.DueAt,
            x.ReturnedAt,
            status = x.Status.ToString()
        }).ToListAsync());
    }

    [HttpGet("overdue")]
    public async Task<IActionResult> OverdueReport()
    {
        var rows = await db.BorrowRecords
            .Include(x => x.Book).Include(x => x.Member)
            .Where(x => x.ReturnedAt == null && x.DueAt < DateTime.UtcNow)
            .OrderBy(x => x.DueAt)
            .Select(x => new
            {
                x.Id,
                bookTitle = x.Book!.Title,
                memberName = x.Member!.FullName,
                memberEmail = x.Member.Email,
                x.DueAt
            }).ToListAsync();

        return Ok(rows.Select(x => new
        {
            x.Id,
            x.bookTitle,
            x.memberName,
            x.memberEmail,
            x.DueAt,
            overdueDays = Math.Max(1, (int)Math.Ceiling((DateTime.UtcNow - x.DueAt).TotalDays))
        }));
    }

    [HttpGet("active-members")]
    public async Task<IActionResult> ActiveMembersReport() => Ok(await db.Users
        .Where(x => x.Role == Roles.Member && x.IsActive)
        .Select(x => new
        {
            x.Id,
            x.FullName,
            x.Email,
            x.Phone,
            totalBorrows = x.BorrowRecords.Count,
            activeBorrows = x.BorrowRecords.Count(b => b.ReturnedAt == null)
        }).OrderByDescending(x => x.totalBorrows).ToListAsync());

    [HttpGet("most-borrowed")]
    public async Task<IActionResult> MostBorrowedBooks() => Ok(await db.Books
        .Select(x => new
        {
            x.Id,
            x.Title,
            authorName = x.Author!.Name,
            borrowCount = x.BorrowRecords.Count,
            x.AvailableCopies,
            x.TotalCopies
        }).OrderByDescending(x => x.borrowCount).Take(20).ToListAsync());
}
