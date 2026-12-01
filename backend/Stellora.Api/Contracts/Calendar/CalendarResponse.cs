namespace Stellora.Api.Contracts.Calendar;

public sealed record CalendarResponse(
    DateOnly From,
    DateOnly To,
    string TimeZone,
    List<CalendarDayResponse> Days);

public sealed record CalendarDayResponse(
    DateOnly Date,
    List<CalendarHabitResponse> Habits,
    List<CalendarTaskResponse> Tasks,
    List<CalendarGoalResponse> Goals);

public sealed record CalendarHabitResponse(
    Guid Id,
    string Title,
    int CategoryId,
    bool IsScheduled,
    bool IsCompleted);

public sealed record CalendarTaskResponse(
    Guid Id,
    string Title,
    int CategoryId,
    Guid? GoalId,
    DateTime DeadlineUtc,
    string Status,
    int Progress,
    bool IsCompleted);

public sealed record CalendarGoalResponse(
    Guid Id,
    string Title,
    int CategoryId,
    DateTime DeadlineUtc,
    string Status,
    int Progress,
    bool IsCompleted);