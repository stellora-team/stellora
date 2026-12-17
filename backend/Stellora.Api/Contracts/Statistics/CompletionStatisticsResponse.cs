namespace Stellora.Api.Contracts.Statistics;

public sealed record CompletionStatisticsResponse(
    DateOnly From,
    DateOnly To,
    string TimeZone,
    int? CategoryId,
    int TotalCompletions,
    List<DailyCompletionStatisticsResponse> Days,
    List<CategoryCompletionStatisticsResponse> Categories)
{
    [System.Text.Json.Serialization.JsonIgnore(Condition = System.Text.Json.Serialization.JsonIgnoreCondition.WhenWritingNull)]
    public TaskStatusDistribution? StatusDistribution { get; init; }
}

public sealed record TaskStatusDistribution(int NotStarted, int InProgress, int Completed);

public sealed record DailyCompletionStatisticsResponse(
    DateOnly Date,
    int CompletedCount);

public sealed record CategoryCompletionStatisticsResponse(
    int CategoryId,
    int CompletedCount);