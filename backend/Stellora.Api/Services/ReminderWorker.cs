using Microsoft.EntityFrameworkCore;
using Stellora.Api.Data;
using Stellora.Api.Helpers;
using Stellora.Api.Models;
namespace Stellora.Api.Services;
public sealed class ReminderWorker(IServiceScopeFactory scopes,ILogger<ReminderWorker> logger) : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        using var timer=new PeriodicTimer(TimeSpan.FromSeconds(15));
        do {
            try { await Process(stoppingToken); }
            catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested) { return; }
            catch (Exception ex) { logger.LogError("Reminder processing failed ({ErrorType}).",ex.GetType().Name); }
        } while (await timer.WaitForNextTickAsync(stoppingToken));
    }
    private async Task Process(CancellationToken ct)
    {
        using var scope=scopes.CreateScope();
        var db=scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var now=DateTime.UtcNow;
        var candidates=await db.Reminders.AsNoTracking().Where(x=>x.GeneratedAtUtc==null&&x.DueAtUtc<=now).OrderBy(x=>x.DueAtUtc).Take(100).Select(x=>new {x.Id,x.UserId}).ToListAsync(ct);
        foreach(var candidate in candidates) {
            await using var tx=await db.Database.BeginTransactionAsync(ct);
            await UserMutationLock.AcquireAsync(db,candidate.UserId,ct);
            var x=await db.Reminders.SingleOrDefaultAsync(x=>x.Id==candidate.Id&&x.UserId==candidate.UserId&&x.GeneratedAtUtc==null&&x.DueAtUtc<=now,ct);
            if(x!=null) {
                var exists=x.TaskId is Guid t ? await db.Tasks.AnyAsync(a=>a.Id==t&&a.UserId==x.UserId,ct) : x.GoalId is Guid g ? await db.Goals.AnyAsync(a=>a.Id==g&&a.UserId==x.UserId,ct) : await db.Habits.AnyAsync(a=>a.Id==x.HabitId&&a.UserId==x.UserId,ct);
                if(exists) db.Notifications.Add(new Notification {UserId=x.UserId,ReminderId=x.Id,CreatedAtUtc=DateTime.UtcNow,TaskId=x.TaskId,GoalId=x.GoalId,HabitId=x.HabitId});
                x.GeneratedAtUtc=DateTime.UtcNow;
                await db.SaveChangesAsync(ct);
            }
            await tx.CommitAsync(ct);
            db.ChangeTracker.Clear();
        }
    }
}
