using System.ComponentModel.DataAnnotations;
using System.Text.Json.Serialization;
using Stellora.Api.Models;

namespace Stellora.Api.Contracts.Goals;

public sealed class UpdateGoalRequest
{
    [Required]
    [StringLength(150, MinimumLength = 1)]
    public required string Title { get; set; }

    [StringLength(2000)]
    public string? Description { get; set; }

    [Range(1, int.MaxValue)]
    public int CategoryId { get; set; }

    [Required]
    public DateTime DeadlineUtc { get; set; }

    [JsonConverter(typeof(JsonStringEnumConverter))]
    public GoalStatus? Status { get; set; }

    [Range(0, 100)]
    public int? Progress { get; set; }
}