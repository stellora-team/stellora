namespace Stellora.Api.Models;

public enum NotificationSource
{
    Reminder = 1,
    GoalDeadline = 2,
    TaskDeadline = 3,
    HabitSchedule = 4,
    System = 5
}

public enum NotificationDeliveryStatus
{
    Pending = 0,
    Sent = 1,
    Delivered = 2,
    Failed = 3,
    Read = 4
}

public sealed class Notification
{
    public Guid Id { get; set; } = Guid.NewGuid();

    public Guid UserId { get; set; }

    public Guid? ReminderId { get; set; }

    public NotificationSource Source { get; set; }

    public Guid? SourceEntityId { get; set; }

    public required string Title { get; set; }

    public string? Message { get; set; }

    public DateTime ScheduledAtUtc { get; set; } = DateTime.UtcNow;

    public DateTime? DeliveredAtUtc { get; set; }

    public DateTime? ReadAtUtc { get; set; }

    public NotificationDeliveryStatus DeliveryStatus { get; set; } = NotificationDeliveryStatus.Pending;

    public string? ErrorMessage { get; set; }

    public DateTime CreatedAtUtc { get; set; } = DateTime.UtcNow;
}