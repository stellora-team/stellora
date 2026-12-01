namespace Stellora.Api.Contracts.Statistics;

public sealed record CompletionStatisticsResponse(
    DateOnly From,
    DateOnly To,
    string TimeZone,
    int? CategoryId,
    int TotalCompletions,
    List<DailyCompletionStatisticsResponse> Days,
    List<CategoryCompletionStatisticsResponse> Categories);

public sealed record DailyCompletionStatisticsResponse(
    DateOnly Date,
    int CompletedCount);

public sealed record CategoryCompletionStatisticsResponse(
    int CategoryId,
    int CompletedCount);