namespace Stellora.Api.Models;

public enum FocusSessionStatus
{
    Created = 0,
    Active = 1,
    Paused = 2,
    Completed = 3,
    Cancelled = 4
}

public sealed class FocusSession
{
    public Guid Id { get; set; } = Guid.NewGuid();

    public Guid UserId { get; set; }

    public Guid? TaskId { get; set; }

    public Guid? GoalId { get; set; }

    public DateTime StartedAtUtc { get; set; } = DateTime.UtcNow;

    public DateTime? EndedAtUtc { get; set; }

    public FocusSessionStatus Status { get; set; } = FocusSessionStatus.Active;

    public int ActualDurationSeconds { get; set; }

    public DateTime CreatedAtUtc { get; set; } = DateTime.UtcNow;

    public DateTime? UpdatedAtUtc { get; set; }

    public bool TryTransitionTo(FocusSessionStatus nextStatus)
    {
        if (Status == nextStatus)
        {
            return true;
        }

        var isAllowed = (Status, nextStatus) switch
        {
            (FocusSessionStatus.Created, FocusSessionStatus.Active) => true,
            (FocusSessionStatus.Created, FocusSessionStatus.Cancelled) => true,
            (FocusSessionStatus.Active, FocusSessionStatus.Paused) => true,
            (FocusSessionStatus.Active, FocusSessionStatus.Completed) => true,
            (FocusSessionStatus.Active, FocusSessionStatus.Cancelled) => true,
            (FocusSessionStatus.Paused, FocusSessionStatus.Active) => true,
            (FocusSessionStatus.Paused, FocusSessionStatus.Completed) => true,
            (FocusSessionStatus.Paused, FocusSessionStatus.Cancelled) => true,
            _ => false
        };

        if (!isAllowed)
        {
            return false;
        }

        Status = nextStatus;

        if (nextStatus is FocusSessionStatus.Completed or FocusSessionStatus.Cancelled)
        {
            EndedAtUtc ??= DateTime.UtcNow;
        }

        UpdatedAtUtc = DateTime.UtcNow;
        return true;
    }
}