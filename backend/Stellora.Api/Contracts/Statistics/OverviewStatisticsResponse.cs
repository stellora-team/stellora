namespace Stellora.Api.Contracts.Statistics;

public sealed record OverviewStatisticsResponse(
    DateOnly From,
    DateOnly To,
    string TimeZone,
    int? CategoryId,
    int CompletedTasks,
    int CompletedGoals,
    int HabitCompletions,
    long TotalPoints);