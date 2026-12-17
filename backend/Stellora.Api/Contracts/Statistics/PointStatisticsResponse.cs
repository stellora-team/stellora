namespace Stellora.Api.Contracts.Statistics;

public sealed record PointStatisticsResponse(
    DateOnly From,
    DateOnly To,
    string TimeZone,
    int? CategoryId,
    long TotalPoints,
    List<DailyPointStatisticsResponse> Days,
    List<CategoryPointStatisticsResponse> Categories,
    List<EventPointStatisticsResponse> Events);

public sealed record DailyPointStatisticsResponse(
    DateOnly Date,
    long Points);

public sealed record CategoryPointStatisticsResponse(
    int? CategoryId,
    long Points);

public sealed record EventPointStatisticsResponse(
    string EventType,
    int Count,
    long Points);