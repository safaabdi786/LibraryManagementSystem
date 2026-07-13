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
public class NotificationsController(ApplicationDbContext db) : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> GetAll()
    {
        var userId = User.GetUserId();
        await GenerateDueReminders(userId);
        return Ok(await db.Notifications.Where(x => x.UserId == userId)
            .OrderByDescending(x => x.CreatedAt)
            .Select(x => new { x.Id, x.Title, x.Message, x.Type, x.IsRead, x.CreatedAt })
            .ToListAsync());
    }

    [HttpPost("{id:int}/read")]
    public async Task<IActionResult> MarkRead(int id)
    {
        var notification = await db.Notifications.FirstOrDefaultAsync(x => x.Id == id && x.UserId == User.GetUserId());
        if (notification is null) return NotFound(new { message = "Notification not found." });
        notification.IsRead = true;
        await db.SaveChangesAsync();
        return Ok(new { message = "Notification marked as read." });
    }

    [HttpPost("read-all")]
    public async Task<IActionResult> MarkAllRead()
    {
        var items = await db.Notifications.Where(x => x.UserId == User.GetUserId() && !x.IsRead).ToListAsync();
        foreach (var item in items) item.IsRead = true;
        await db.SaveChangesAsync();
        return Ok(new { message = "All notifications marked as read." });
    }

    private async Task GenerateDueReminders(int userId)
    {
        var today = DateTime.UtcNow;
        var soon = today.AddDays(2);
        var records = await db.BorrowRecords.Include(x => x.Book)
            .Where(x => x.MemberId == userId && x.ReturnedAt == null && x.DueAt <= soon)
            .ToListAsync();

        foreach (var record in records)
        {
            var type = record.DueAt < today ? "ReturnReminder" : "DueReminder";
            var key = $"{type}-{record.Id}-{today:yyyyMMdd}";
            if (await db.Notifications.AnyAsync(x => x.UserId == userId && x.ReferenceKey == key)) continue;
            db.Notifications.Add(new Notification
            {
                UserId = userId,
                Title = record.DueAt < today ? "Book overdue" : "Due date reminder",
                Message = record.DueAt < today
                    ? $"'{record.Book!.Title}' is overdue. Please return it as soon as possible."
                    : $"'{record.Book!.Title}' is due on {record.DueAt:yyyy-MM-dd}.",
                Type = type,
                ReferenceKey = key
            });
        }
        await db.SaveChangesAsync();
    }
}
