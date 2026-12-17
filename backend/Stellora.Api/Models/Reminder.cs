namespace Stellora.Api.Models;

public sealed class Reminder
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid UserId { get; set; }
    public Guid? TaskId { get; set; }
    public Guid? GoalId { get; set; }
    public Guid? HabitId { get; set; }
    public DateTime DueAtUtc { get; set; }
    public DateTime? GeneratedAtUtc { get; set; }
}
