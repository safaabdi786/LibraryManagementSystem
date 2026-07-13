using LibraryManagementSystem.Api.Data;
using LibraryManagementSystem.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace LibraryManagementSystem.Api.Services;

public class DueReminderBackgroundService(
    IServiceScopeFactory scopeFactory,
    ILogger<DueReminderBackgroundService> logger) : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        while (!stoppingToken.IsCancellationRequested)
        {
            try
            {
                await GenerateReminders(stoppingToken);
            }
            catch (Exception ex)
            {
                logger.LogError(ex, "Failed to generate due-date reminders.");
            }

            await Task.Delay(TimeSpan.FromHours(1), stoppingToken);
        }
    }

    private async Task GenerateReminders(CancellationToken cancellationToken)
    {
        using var scope = scopeFactory.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
        var now = DateTime.UtcNow;
        var dueSoon = now.AddDays(2);

        var records = await db.BorrowRecords
            .Include(x => x.Book)
            .Where(x => x.ReturnedAt == null && x.DueAt <= dueSoon)
            .ToListAsync(cancellationToken);

        foreach (var record in records)
        {
            if (record.DueAt < now && record.Status == BorrowStatus.Borrowed)
                record.Status = BorrowStatus.Overdue;

            var type = record.DueAt < now ? "ReturnReminder" : "DueReminder";
            var referenceKey = $"{type}-{record.Id}-{now:yyyyMMdd}";
            var exists = await db.Notifications.AnyAsync(
                x => x.UserId == record.MemberId && x.ReferenceKey == referenceKey,
                cancellationToken);

            if (exists) continue;

            db.Notifications.Add(new Notification
            {
                UserId = record.MemberId,
                Title = record.DueAt < now ? "Book overdue" : "Due date reminder",
                Message = record.DueAt < now
                    ? $"'{record.Book!.Title}' is overdue. Please return it as soon as possible."
                    : $"'{record.Book!.Title}' is due on {record.DueAt:yyyy-MM-dd}.",
                Type = type,
                ReferenceKey = referenceKey
            });
        }

        await db.SaveChangesAsync(cancellationToken);
    }
}
