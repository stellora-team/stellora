namespace Stellora.Api.Models;

public sealed class Constellation
{
    public int Id { get; set; }

    public int CategoryId { get; set; }

    public required string Code { get; set; }

    public required string Name { get; set; }

    public int SortOrder { get; set; }

    public int StarCount { get; set; }

    public required string StarCoordinates { get; set; }

    public required string StarLines { get; set; }
}