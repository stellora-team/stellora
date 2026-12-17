namespace Stellora.Api.Models;

public enum ConstellationStatus
{
    Locked = 0,
    Unlocked = 1,
    Completed = 2
}

public sealed class CosmosConstellation
{
    public Guid Id { get; set; } = Guid.NewGuid();

    public Guid CosmosId { get; set; }

    public int ConstellationId { get; set; }

    public int ProgressValue { get; set; }

    public string VisualState { get; set; } = "{}";

    public ConstellationStatus Status { get; set; } = ConstellationStatus.Locked;
}