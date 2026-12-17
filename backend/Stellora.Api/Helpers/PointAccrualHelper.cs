using Microsoft.EntityFrameworkCore;
using Npgsql;
using Stellora.Api.Data;
using Stellora.Api.Models;

namespace Stellora.Api.Helpers;

public static class PointAccrualHelper
{
    private const int TaskCompletionPoints = 10;
    private const int GoalCompletionPoints = 50;
    public static async Task<bool> TryAwardAsync(
        AppDbContext dbContext,
        Guid userId,
        PointEventType eventType,
        Guid referenceId,
        int points,
        int? categoryId = null,
        string? description = null,
        CancellationToken cancellationToken = default)
    {
        if (points <= 0)
        {
            return false;
        }

        var alreadyAwarded = await dbContext.PointAccruals
            .AsNoTracking()
            .AnyAsync(
                accrual =>
                    accrual.UserId == userId &&
                    accrual.EventType == eventType &&
                    accrual.ReferenceId == referenceId,
                cancellationToken);

        if (alreadyAwarded)
        {
            return false;
        }

        var accrual = new PointAccrual
        {
            UserId = userId,
            CategoryId = categoryId,
            EventType = eventType,
            ReferenceId = referenceId,
            Points = points,
            Description = description
        };

        dbContext.PointAccruals.Add(accrual);

        try
        {
            await dbContext.SaveChangesAsync(cancellationToken);
            return true;
        }
        catch (DbUpdateException exception)
            when (exception.InnerException is PostgresException
            {
                SqlState: PostgresErrorCodes.UniqueViolation,
                ConstraintName: "ux_point_accruals_user_event_ref"
            })
        {

            dbContext.Entry(accrual).State = EntityState.Detached;
            return false;
        }
    }


    public static async Task SyncGoalRewardAsync(
        AppDbContext dbContext,
        Goal goal,
        CancellationToken cancellationToken)
    {
        if (dbContext.Database.CurrentTransaction is null)
        {
            throw new InvalidOperationException(
                "Goal reward synchronization requires a transaction.");
        }

        if (goal.Status != GoalStatus.Completed)
        {
            await RevokeGoalRewardAsync(
                dbContext,
                goal.UserId,
                goal.Id,
                cancellationToken);

            return;
        }

        var description = $"Goal completed: {goal.Title}";

        var updatedCount = await dbContext.PointAccruals
            .Where(accrual =>
                accrual.UserId == goal.UserId &&
                accrual.EventType == PointEventType.GoalCompleted &&
                accrual.ReferenceId == goal.Id)
            .ExecuteUpdateAsync(
                setters => setters
                    .SetProperty(
                        accrual => accrual.CategoryId,
                        (int?)goal.CategoryId)
                    .SetProperty(
                        accrual => accrual.Description,
                        description),
                cancellationToken);

        if (updatedCount > 0)
            return;

        await TryAwardAsync(
            dbContext,
            goal.UserId,
            PointEventType.GoalCompleted,
            goal.Id,
            points: GoalCompletionPoints,
            categoryId: goal.CategoryId,
            description: description,
            cancellationToken: cancellationToken);
    }


    public static async Task SyncTaskRewardAsync(
        AppDbContext dbContext,
        TaskItem task,
        CancellationToken cancellationToken)
    {
        if (dbContext.Database.CurrentTransaction is null)
        {
            throw new InvalidOperationException(
                "Task reward synchronization requires a transaction.");
        }

        if (task.Status != TaskItemStatus.Completed)
        {
            await RevokeTaskRewardAsync(
                dbContext,
                task.UserId,
                task.Id,
                cancellationToken);

            return;
        }

        var description = $"Task completed: {task.Title}";

        var updatedCount = await dbContext.PointAccruals
            .Where(accrual =>
                accrual.UserId == task.UserId &&
                accrual.EventType == PointEventType.TaskCompleted &&
                accrual.ReferenceId == task.Id)
            .ExecuteUpdateAsync(
                setters => setters
                    .SetProperty(
                        accrual => accrual.CategoryId,
                        (int?)task.CategoryId)
                    .SetProperty(
                        accrual => accrual.Description,
                        description),
                cancellationToken);

        if (updatedCount > 0)
            return;

        await TryAwardAsync(
            dbContext,
            task.UserId,
            PointEventType.TaskCompleted,
            task.Id,
            points: TaskCompletionPoints,
            categoryId: task.CategoryId,
            description: description,
            cancellationToken: cancellationToken);
    }

    public static async Task RevokeTaskRewardAsync(
        AppDbContext dbContext,
        Guid userId,
        Guid taskId,
        CancellationToken cancellationToken)
    {
        await dbContext.PointAccruals
            .Where(accrual =>
                accrual.UserId == userId &&
                accrual.EventType == PointEventType.TaskCompleted &&
                accrual.ReferenceId == taskId)
            .ExecuteDeleteAsync(cancellationToken);
    }


    public static async Task RevokeGoalRewardAsync(
        AppDbContext dbContext,
        Guid userId,
        Guid goalId,
        CancellationToken cancellationToken)
    {
        await dbContext.PointAccruals
            .Where(accrual =>
                accrual.UserId == userId &&
                accrual.EventType == PointEventType.GoalCompleted &&
                accrual.ReferenceId == goalId)
            .ExecuteDeleteAsync(cancellationToken);
    }

}