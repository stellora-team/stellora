using System.Text.Json;

namespace Stellora.Api.Contracts.Cosmos;

public sealed record CosmosResponse(
    Guid? Id,
    long TotalPoints,
    int TotalConstellations,
    int CompletedConstellations,
    int UnlockedStars,
    List<CosmosCategoryResponse> Categories);

public sealed record CosmosCategoryResponse(
    int CategoryId,
    string Code,
    string Name,
    long Points,
    List<CosmosConstellationResponse> Constellations);

public sealed record CosmosConstellationResponse(
    int Id,
    string Code,
    string Name,
    int SortOrder,
    int StarCount,
    int UnlockedStars,
    int RequiredPoints,
    int ProgressValue,
    string Status,
    JsonElement StarCoordinates,
    JsonElement StarLines);