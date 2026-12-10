namespace Stellora.Api.Contracts.Statistics;
public sealed record FocusDay(DateOnly Date, int CompletedSessions, long TotalSeconds, long Points);
public sealed record FocusStatisticsResponse(DateOnly From, DateOnly To, string TimeZone, int? CategoryId,
    int CompletedSessions, long TotalSeconds, long Points, List<FocusDay> Days);
