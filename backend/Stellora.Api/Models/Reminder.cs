namespace Stellora.Api.Models;

public enum ReminderActivityType
{
    Task = 1,
    Goal = 2,
    Habit = 3
}

public sealed class Reminder
{
    public Guid Id { get; set; } = Guid.NewGuid();

    public Guid UserId { get; set; }

    public ReminderActivityType ActivityType { get; set; }

    public Guid ActivityId { get; set; }

    public DateTime RemindAtUtc { get; set; }

    public bool IsEnabled { get; set; } = true;

    public string? Message { get; set; }

    public DateTime CreatedAtUtc { get; set; } = DateTime.UtcNow;

    public DateTime? UpdatedAtUtc { get; set; }
}