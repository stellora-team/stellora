using Microsoft.EntityFrameworkCore;
using Stellora.Api.Contracts.Statistics;
using Stellora.Api.Data;
using Stellora.Api.Models;

namespace Stellora.Api.Services;

public sealed class StatisticsService
{
    private readonly AppDbContext _dbContext;

    public StatisticsService(AppDbContext dbContext)
    {
        _dbContext = dbContext;
    }

    private sealed record CompletionEntry(
        int CategoryId,
        DateTime CompletedAtUtc);

    private static (DateTime Start, DateTime End) GetUtcRange(
        DateOnly from,
        DateOnly to,
        TimeZoneInfo timeZone)
    {
        return (
            TimeZoneInfo.ConvertTimeToUtc(
                from.ToDateTime(TimeOnly.MinValue),
                timeZone),

            TimeZoneInfo.ConvertTimeToUtc(
                to.AddDays(1).ToDateTime(TimeOnly.MinValue),
                timeZone)
        );
    }

    private static DateOnly GetLocalDate(
        DateTime utc,
        TimeZoneInfo timeZone)
    {
        return DateOnly.FromDateTime(
            TimeZoneInfo.ConvertTimeFromUtc(utc, timeZone));
    }

    private static IEnumerable<DateOnly> EnumerateDays(
        DateOnly from,
        DateOnly to)
    {
        var count = to.DayNumber - from.DayNumber + 1;

        for (var i = 0; i < count; i++)
            yield return from.AddDays(i);
    }

    public async Task<CompletionStatisticsResponse> GetTasksAsync(
        Guid userId,
        DateOnly from,
        DateOnly to,
        TimeZoneInfo timeZone,
        int? categoryId,
        CancellationToken cancellationToken)
    {
        var (start, end) = GetUtcRange(from, to, timeZone);

        var query = _dbContext.Tasks
            .AsNoTracking()
            .Where(task =>
                task.UserId == userId &&
                task.Status == TaskItemStatus.Completed &&
                task.CompletedAtUtc.HasValue &&
                task.CompletedAtUtc.Value >= start &&
                task.CompletedAtUtc.Value < end);

        if (categoryId.HasValue)
        {
            query = query.Where(
                task => task.CategoryId == categoryId.Value);
        }

        var entries = await query
            .Select(task => new CompletionEntry(
                task.CategoryId,
                task.CompletedAtUtc!.Value))
            .ToListAsync(cancellationToken);

        var counts = await _dbContext.Tasks.AsNoTracking()
            .Where(x => x.UserId == userId && (!categoryId.HasValue || x.CategoryId == categoryId.Value))
            .GroupBy(x => x.Status).Select(g => new { Status = g.Key, Count = g.Count() })
            .ToDictionaryAsync(x => x.Status, x => x.Count, cancellationToken);
        return BuildCompletionStatistics(entries, from, to, timeZone, categoryId) with
        {
            StatusDistribution = new TaskStatusDistribution(
                counts.GetValueOrDefault(TaskItemStatus.Created) + counts.GetValueOrDefault(TaskItemStatus.Scheduled),
                counts.GetValueOrDefault(TaskItemStatus.Active),
                counts.GetValueOrDefault(TaskItemStatus.Completed))
        };
    }

    public async Task<CompletionStatisticsResponse> GetGoalsAsync(
        Guid userId,
        DateOnly from,
        DateOnly to,
        TimeZoneInfo timeZone,
        int? categoryId,
        CancellationToken cancellationToken)
    {
        var (start, end) = GetUtcRange(from, to, timeZone);

        var query = _dbContext.Goals
            .AsNoTracking()
            .Where(goal =>
                goal.UserId == userId &&
                goal.Status == GoalStatus.Completed &&
                goal.CompletedAtUtc.HasValue &&
                goal.CompletedAtUtc.Value >= start &&
                goal.CompletedAtUtc.Value < end);

        if (categoryId.HasValue)
        {
            query = query.Where(
                goal => goal.CategoryId == categoryId.Value);
        }

        var entries = await query
            .Select(goal => new CompletionEntry(
                goal.CategoryId,
                goal.CompletedAtUtc!.Value))
            .ToListAsync(cancellationToken);

        return BuildCompletionStatistics(
            entries, from, to, timeZone, categoryId);
    }

    private static CompletionStatisticsResponse
        BuildCompletionStatistics(
            List<CompletionEntry> entries,
            DateOnly from,
            DateOnly to,
            TimeZoneInfo timeZone,
            int? categoryId)
    {
        var countsByDay = entries
            .GroupBy(entry =>
                GetLocalDate(entry.CompletedAtUtc, timeZone))
            .ToDictionary(
                group => group.Key,
                group => group.Count());

        var days = EnumerateDays(from, to)
            .Select(date => new DailyCompletionStatisticsResponse(
                date,
                countsByDay.GetValueOrDefault(date)))
            .ToList();

        var categories = entries
            .GroupBy(entry => entry.CategoryId)
            .Select(group => new CategoryCompletionStatisticsResponse(
                group.Key,
                group.Count()))
            .OrderByDescending(item => item.CompletedCount)
            .ThenBy(item => item.CategoryId)
            .ToList();

        return new CompletionStatisticsResponse(
            from,
            to,
            timeZone.Id,
            categoryId,
            entries.Count,
            days,
            categories);
    }

    public async Task<PointStatisticsResponse> GetPointsAsync(
        Guid userId,
        DateOnly from,
        DateOnly to,
        TimeZoneInfo timeZone,
        int? categoryId,
        CancellationToken cancellationToken)
    {
        var (start, end) = GetUtcRange(from, to, timeZone);

        var query = _dbContext.PointAccruals
            .AsNoTracking()
            .Where(point =>
                point.UserId == userId &&
                point.CreatedAtUtc >= start &&
                point.CreatedAtUtc < end);

        if (categoryId.HasValue)
        {
            query = query.Where(
                point => point.CategoryId == categoryId.Value);
        }

        var entries = await query
            .Select(point => new
            {
                point.CategoryId,
                point.EventType,
                point.Points,
                point.CreatedAtUtc
            })
            .ToListAsync(cancellationToken);

        var pointsByDay = entries
            .GroupBy(entry =>
                GetLocalDate(entry.CreatedAtUtc, timeZone))
            .ToDictionary(
                group => group.Key,
                group => group.Sum(entry => (long)entry.Points));

        var days = EnumerateDays(from, to)
            .Select(date => new DailyPointStatisticsResponse(
                date,
                pointsByDay.GetValueOrDefault(date)))
            .ToList();

        var categories = entries
            .GroupBy(entry => entry.CategoryId)
            .Select(group => new CategoryPointStatisticsResponse(
                group.Key,
                group.Sum(entry => (long)entry.Points)))
            .OrderByDescending(item => item.Points)
            .ThenBy(item => item.CategoryId)
            .ToList();

        var events = entries
            .GroupBy(entry => entry.EventType)
            .Select(group => new EventPointStatisticsResponse(
                group.Key.ToString(),
                group.Count(),
                group.Sum(entry => (long)entry.Points)))
            .OrderByDescending(item => item.Points)
            .ThenBy(item => item.EventType)
            .ToList();

        return new PointStatisticsResponse(
            from,
            to,
            timeZone.Id,
            categoryId,
            entries.Sum(entry => (long)entry.Points),
            days,
            categories,
            events);
    }

    public async Task<OverviewStatisticsResponse> GetOverviewAsync(
        Guid userId,
        DateOnly from,
        DateOnly to,
        TimeZoneInfo timeZone,
        int? categoryId,
        CancellationToken cancellationToken)
    {
        var (start, end) = GetUtcRange(from, to, timeZone);

        var completedTasks = await _dbContext.Tasks
            .AsNoTracking()
            .CountAsync(task =>
                task.UserId == userId &&
                task.Status == TaskItemStatus.Completed &&
                task.CompletedAtUtc.HasValue &&
                task.CompletedAtUtc.Value >= start &&
                task.CompletedAtUtc.Value < end &&
                (!categoryId.HasValue ||
                 task.CategoryId == categoryId.Value),
                cancellationToken);

        var completedGoals = await _dbContext.Goals
            .AsNoTracking()
            .CountAsync(goal =>
                goal.UserId == userId &&
                goal.Status == GoalStatus.Completed &&
                goal.CompletedAtUtc.HasValue &&
                goal.CompletedAtUtc.Value >= start &&
                goal.CompletedAtUtc.Value < end &&
                (!categoryId.HasValue ||
                 goal.CategoryId == categoryId.Value),
                cancellationToken);

        var habitCompletions = await _dbContext.HabitCompletions
            .AsNoTracking()
            .Join(
                _dbContext.Habits.AsNoTracking(),
                completion => completion.HabitId,
                habit => habit.Id,
                (completion, habit) => new
                {
                    Completion = completion,
                    Habit = habit
                })
            .Where(item =>
                item.Habit.UserId == userId &&
                item.Completion.CompletedOn >= from &&
                item.Completion.CompletedOn <= to &&
                (!categoryId.HasValue ||
                 item.Habit.CategoryId == categoryId.Value))
            .CountAsync(cancellationToken);

        var totalPoints = await _dbContext.PointAccruals
            .AsNoTracking()
            .Where(point =>
                point.UserId == userId &&
                point.CreatedAtUtc >= start &&
                point.CreatedAtUtc < end &&
                (!categoryId.HasValue ||
                 point.CategoryId == categoryId.Value))
            .SumAsync(
                point => (long)point.Points,
                cancellationToken);

        return new OverviewStatisticsResponse(
            from,
            to,
            timeZone.Id,
            categoryId,
            completedTasks,
            completedGoals,
            habitCompletions,
            totalPoints);
    }
    public async Task<FocusStatisticsResponse> GetFocusAsync(Guid userId, DateOnly from, DateOnly to,
        TimeZoneInfo timeZone, int? categoryId, CancellationToken ct)
    {
        var (start,end) = GetUtcRange(from,to,timeZone);
        var sessions = await _dbContext.FocusSessions.AsNoTracking()
            .Where(x => x.UserId == userId && x.FinishedAtUtc >= start && x.FinishedAtUtc < end &&
                (!categoryId.HasValue || x.CategoryId == categoryId.Value))
            .Select(x => new { x.FinishedAtUtc, x.ElapsedSeconds }).ToListAsync(ct);
        var days = sessions.GroupBy(x => GetLocalDate(x.FinishedAtUtc!.Value,timeZone))
            .ToDictionary(g => g.Key,g => new FocusDay(g.Key,g.Count(),g.Sum(x => x.ElapsedSeconds),g.Sum(x => x.ElapsedSeconds / 1500)));
        return new FocusStatisticsResponse(from,to,timeZone.Id,categoryId,sessions.Count,
            sessions.Sum(x => x.ElapsedSeconds),sessions.Sum(x => x.ElapsedSeconds / 1500),
            EnumerateDays(from,to).Select(d => days.GetValueOrDefault(d) ?? new FocusDay(d,0,0,0)).ToList());
    }
}