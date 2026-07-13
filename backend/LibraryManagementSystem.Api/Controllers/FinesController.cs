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
public class FinesController(ApplicationDbContext db, IConfiguration configuration) : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> GetAll()
    {
        var query = db.Fines
            .Include(x => x.BorrowRecord).ThenInclude(x => x!.Book)
            .Include(x => x.BorrowRecord).ThenInclude(x => x!.Member)
            .AsQueryable();
        if (User.GetRole() == Roles.Member) query = query.Where(x => x.BorrowRecord!.MemberId == User.GetUserId());

        return Ok(await query.OrderByDescending(x => x.CreatedAt).Select(x => new
        {
            x.Id,
            x.BorrowRecordId,
            x.Amount,
            status = x.Status.ToString(),
            x.CreatedAt,
            x.PaidAt,
            bookTitle = x.BorrowRecord!.Book!.Title,
            memberName = x.BorrowRecord.Member!.FullName,
            x.BorrowRecord.DueAt,
            x.BorrowRecord.ReturnedAt
        }).ToListAsync());
    }

    [HttpGet("calculate/{borrowId:int}")]
    public async Task<IActionResult> Calculate(int borrowId)
    {
        var record = await db.BorrowRecords.FindAsync(borrowId);
        if (record is null) return NotFound(new { message = "Borrow record not found." });
        if (User.GetRole() == Roles.Member && record.MemberId != User.GetUserId()) return Forbid();
        var end = record.ReturnedAt ?? DateTime.UtcNow;
        var days = end > record.DueAt ? (int)Math.Ceiling((end - record.DueAt).TotalDays) : 0;
        var rate = configuration.GetValue<decimal>("Fine:DailyRate", 0.50m);
        return Ok(new { overdueDays = days, dailyRate = rate, amount = days * rate });
    }

    [HttpPost("{id:int}/pay")]
    public async Task<IActionResult> Pay(int id)
    {
        var fine = await db.Fines.Include(x => x.BorrowRecord).FirstOrDefaultAsync(x => x.Id == id);
        if (fine is null) return NotFound(new { message = "Fine not found." });
        if (User.GetRole() == Roles.Member && fine.BorrowRecord!.MemberId != User.GetUserId()) return Forbid();
        if (fine.Status == FineStatus.Paid) return BadRequest(new { message = "Fine is already paid." });

        fine.Status = FineStatus.Paid;
        fine.PaidAt = DateTime.UtcNow;
        db.Notifications.Add(new Notification
        {
            UserId = fine.BorrowRecord!.MemberId,
            Title = "Fine paid",
            Message = $"Fine payment of ${fine.Amount:0.00} was recorded.",
            Type = "Fine",
            ReferenceKey = $"fine-paid-{fine.Id}"
        });
        await db.SaveChangesAsync();
        return Ok(new { message = "Fine paid successfully." });
    }
}
