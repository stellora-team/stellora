using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Stellora.Api.Contracts.Statistics;
using Stellora.Api.Data;
using Stellora.Api.Services;

namespace Stellora.Api.Controllers;

[ApiController]
[Authorize]
[Route("api/statistics")]
[ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
public sealed class StatisticsController : ControllerBase
{
    private readonly AppDbContext _dbContext;
    private readonly StatisticsService _statisticsService;

    public StatisticsController(
        AppDbContext dbContext,
        StatisticsService statisticsService)
    {
        _dbContext = dbContext;
        _statisticsService = statisticsService;
    }
[HttpGet("focus")]
public Task<IActionResult> GetFocus([FromQuery, Required] DateOnly? from, [FromQuery, Required] DateOnly? to,
    CancellationToken cancellationToken, [FromQuery, Range(1, int.MaxValue)] int? categoryId = null)
    => ExecuteStatisticsAsync(from!.Value, to!.Value, categoryId, _statisticsService.GetFocusAsync, cancellationToken);

[HttpGet("tasks")]
public Task<IActionResult> GetTasks(
    [FromQuery, Required] DateOnly? from,
    [FromQuery, Required] DateOnly? to,
    CancellationToken cancellationToken,
    [FromQuery, Range(1, int.MaxValue)] int? categoryId = null)
{
    return ExecuteStatisticsAsync(
        from!.Value,
        to!.Value,
        categoryId,
        _statisticsService.GetTasksAsync,
        cancellationToken);
}

[HttpGet("goals")]
public Task<IActionResult> GetGoals(
    [FromQuery, Required] DateOnly? from,
    [FromQuery, Required] DateOnly? to,
    CancellationToken cancellationToken,
    [FromQuery, Range(1, int.MaxValue)] int? categoryId = null)
{
    return ExecuteStatisticsAsync(
        from!.Value,
        to!.Value,
        categoryId,
        _statisticsService.GetGoalsAsync,
        cancellationToken);
}

[HttpGet("points")]
public Task<IActionResult> GetPoints(
    [FromQuery, Required] DateOnly? from,
    [FromQuery, Required] DateOnly? to,
    CancellationToken cancellationToken,
    [FromQuery, Range(1, int.MaxValue)] int? categoryId = null)
{
    return ExecuteStatisticsAsync(
        from!.Value,
        to!.Value,
        categoryId,
        _statisticsService.GetPointsAsync,
        cancellationToken);
}

[HttpGet("overview")]
public Task<IActionResult> GetOverview(
    [FromQuery, Required] DateOnly? from,
    [FromQuery, Required] DateOnly? to,
    CancellationToken cancellationToken,
    [FromQuery, Range(1, int.MaxValue)] int? categoryId = null)
{
    return ExecuteStatisticsAsync(
        from!.Value,
        to!.Value,
        categoryId,
        _statisticsService.GetOverviewAsync,
        cancellationToken);
}

private async Task<IActionResult> ExecuteStatisticsAsync<T>(
    DateOnly from,
    DateOnly to,
    int? categoryId,
    Func<Guid, DateOnly, DateOnly, TimeZoneInfo,
        int?, CancellationToken, Task<T>> handler,
    CancellationToken cancellationToken)
{
    if (!Guid.TryParse(
            User.FindFirst("sub")?.Value,
            out var userId))
    {
        return Unauthorized();
    }

    if (from > to)
    {
        ModelState.AddModelError(
            nameof(to),
            "End date must be on or after start date.");

        return ValidationProblem(ModelState);
    }

    if (to.DayNumber - from.DayNumber + 1 > 366)
    {
        ModelState.AddModelError(
            nameof(to),
            "The requested period must not exceed 366 days.");

        return ValidationProblem(ModelState);
    }

    if (from.Year < 1900 || to.Year > 9998)
    {
        ModelState.AddModelError(
            nameof(from),
            "The requested dates are outside the supported range.");

        return ValidationProblem(ModelState);
    }

    var timeZoneId = await _dbContext.Users
        .AsNoTracking()
        .Where(user => user.Id == userId)
        .Select(user => user.TimeZone)
        .SingleOrDefaultAsync(cancellationToken);

    if (timeZoneId is null)
        return Unauthorized();

    if (categoryId.HasValue)
    {
        var exists = await _dbContext.Categories
            .AnyAsync(
                category => category.Id == categoryId.Value,
                cancellationToken);

        if (!exists)
        {
            ModelState.AddModelError(
                nameof(categoryId),
                "Category does not exist.");

            return ValidationProblem(ModelState);
        }
    }

    var timeZone = TimeZoneInfo.FindSystemTimeZoneById(
        timeZoneId);

    var result = await handler(
        userId,
        from,
        to,
        timeZone,
        categoryId,
        cancellationToken);

    return Ok(result);
}
    [HttpGet("habits")]
    public async Task<ActionResult<HabitStatisticsResponse>> GetHabits(
        [FromQuery, Required] DateOnly? from,
        [FromQuery, Required] DateOnly? to,
        CancellationToken cancellationToken,
        [FromQuery, Range(1, int.MaxValue)] int? categoryId = null)
    {
        if (!Guid.TryParse(User.FindFirst("sub")?.Value, out var userId))
        {
            return Unauthorized();
        }

        var start = from!.Value;
        var end = to!.Value;

        if (start > end)
        {
            ModelState.AddModelError(
                nameof(to),
                "End date must be on or after start date.");

            return ValidationProblem(ModelState);
        }

        var dayCount = end.DayNumber - start.DayNumber + 1;

        if (dayCount > 366)
        {
            ModelState.AddModelError(
                nameof(to),
                "The requested period must not exceed 366 days.");

            return ValidationProblem(ModelState);
        }

        if (categoryId.HasValue)
        {
            var categoryExists = await _dbContext.Categories
                .AnyAsync(
                    category => category.Id == categoryId.Value,
                    cancellationToken);

            if (!categoryExists)
            {
                ModelState.AddModelError(
                    nameof(categoryId),
                    "Category does not exist.");

                return ValidationProblem(ModelState);
            }
        }

        var query =
            from completion in _dbContext.HabitCompletions.AsNoTracking()
            join habit in _dbContext.Habits.AsNoTracking()
                on completion.HabitId equals habit.Id
            where habit.UserId == userId
                  && completion.CompletedOn >= start
                  && completion.CompletedOn <= end
            select new
            {
                HabitId = habit.Id,
                habit.Title,
                habit.CategoryId,
                completion.CompletedOn
            };

        if (categoryId.HasValue)
        {
            query = query.Where(
                item => item.CategoryId == categoryId.Value);
        }

        // Одна агрегация даёт данные и для графика, и для итогов.
        var aggregates = await query
            .GroupBy(item => new
            {
                item.HabitId,
                item.Title,
                item.CategoryId,
                item.CompletedOn
            })
            .Select(group => new
            {
                group.Key.HabitId,
                group.Key.Title,
                group.Key.CategoryId,
                group.Key.CompletedOn,
                CompletedCount = group.Count()
            })
            .ToListAsync(cancellationToken);

        var countsByDay = aggregates
            .GroupBy(item => item.CompletedOn)
            .ToDictionary(
                group => group.Key,
                group => group.Sum(item => item.CompletedCount));

        var days = new List<HabitDailyStatisticsResponse>(dayCount);

        for (var offset = 0; offset < dayCount; offset++)
        {
            var date = start.AddDays(offset);

            days.Add(new HabitDailyStatisticsResponse(
                date,
                countsByDay.GetValueOrDefault(date)));
        }

        var habits = aggregates
            .GroupBy(item => new
            {
                item.HabitId,
                item.Title,
                item.CategoryId
            })
            .Select(group => new HabitCompletionStatisticsResponse(
                group.Key.HabitId,
                group.Key.Title,
                group.Key.CategoryId,
                group.Sum(item => item.CompletedCount)))
            .OrderByDescending(item => item.CompletedCount)
            .ThenBy(item => item.HabitId)
            .ToList();

        return Ok(new HabitStatisticsResponse(
            start,
            end,
            categoryId,
            days.Sum(day => day.CompletedCount),
            habits.Count,
            days,
            habits));
    }
}