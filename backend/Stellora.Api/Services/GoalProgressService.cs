using Microsoft.EntityFrameworkCore;
using Stellora.Api.Data;
using Stellora.Api.Models;
using Stellora.Api.Helpers;

namespace Stellora.Api.Services;

public sealed class GoalProgressService
{
    private readonly AppDbContext _dbContext;

    public GoalProgressService(AppDbContext dbContext)
    {
        _dbContext = dbContext;
    }

    
    public async Task RecalculateAsync(
        Guid userId,
        Guid goalId,
        CancellationToken cancellationToken)
    {
        var goal = await _dbContext.Goals
            .SingleOrDefaultAsync(
                g => g.Id == goalId &&
                     g.UserId == userId,
                cancellationToken);

        if (goal is null)
            return;

        var statistics = await _dbContext.Tasks
            .Where(t => t.GoalId == goalId &&
                        t.UserId == userId)
            .GroupBy(t => t.GoalId)
            .Select(group => new
            {
                Total = group.Count(),
                Completed = group.Count(
                    t => t.Status == TaskItemStatus.Completed)
            })
            .SingleOrDefaultAsync(cancellationToken);

        var total = statistics?.Total ?? 0;
        var completed = statistics?.Completed ?? 0;

        var progress = total == 0
            ? 0
            : (int)(100L * completed / total);

        var nextStatus = progress switch
        {
            100 => GoalStatus.Completed,
            0 => GoalStatus.Active,
            _ => GoalStatus.ProgressUpdated
        };

        if (goal.Progress != progress ||
            goal.Status != nextStatus)
        {
            var now = DateTime.UtcNow;

            goal.Progress = progress;
            goal.Status = nextStatus;
            goal.UpdatedAtUtc = now;

            goal.CompletedAtUtc =
                nextStatus == GoalStatus.Completed
                    ? goal.CompletedAtUtc ?? now
                    : null;
        }

        await PointAccrualHelper.SyncGoalRewardAsync(
            _dbContext,
            goal,
            cancellationToken);
    }
    
    public async Task RecalculateAffectedAsync(
        Guid userId,
        CancellationToken cancellationToken,
        params Guid?[] goalIds)
    {
        foreach (var goalId in goalIds
                     .Where(id => id.HasValue)
                     .Select(id => id.GetValueOrDefault())
                     .Distinct()
                     .OrderBy(id => id))
        {
            await RecalculateAsync(
                userId,
                goalId,
                cancellationToken);
        }
    }
}