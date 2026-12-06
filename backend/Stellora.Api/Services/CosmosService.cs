using System.Data;
using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Stellora.Api.Contracts.Cosmos;
using Stellora.Api.Data;
using Stellora.Api.Helpers;
using Stellora.Api.Models;

namespace Stellora.Api.Services;

public sealed class CosmosService
{
    private const int PointsPerStar = 10;

    private readonly AppDbContext _dbContext;

    public CosmosService(AppDbContext dbContext)
    {
        _dbContext = dbContext;
    }

    public async Task<CosmosResponse> GetAsync(
        Guid userId,
        CancellationToken cancellationToken)
    {
        await using var transaction =
            await _dbContext.Database.BeginTransactionAsync(
                IsolationLevel.RepeatableRead,
                cancellationToken);

        var response = await BuildAsync(
            userId,
            cancellationToken);

        await transaction.CommitAsync(cancellationToken);

        return response;
    }

    private async Task<CosmosResponse> BuildAsync(
        Guid userId,
        CancellationToken cancellationToken)
    {
        var cosmosId = await _dbContext.PersonalCosmos
            .AsNoTracking()
            .Where(item => item.UserId == userId)
            .Select(item => (Guid?)item.Id)
            .SingleOrDefaultAsync(cancellationToken);

        var pointGroups = await _dbContext.PointAccruals
            .AsNoTracking()
            .Where(point => point.UserId == userId)
            .GroupBy(point => point.CategoryId)
            .Select(group => new
            {
                CategoryId = group.Key,
                Points = group.Sum(point => (long)point.Points)
            })
            .ToListAsync(cancellationToken);

        var totalPoints = pointGroups.Sum(group => group.Points);

        var pointsByCategory = pointGroups
            .Where(group => group.CategoryId.HasValue)
            .ToDictionary(
                group => group.CategoryId!.Value,
                group => group.Points);

        var categories = await _dbContext.Categories
            .AsNoTracking()
            .OrderBy(category => category.SortOrder)
            .ThenBy(category => category.Id)
            .ToListAsync(cancellationToken);

        var templates = await _dbContext.Constellations
            .AsNoTracking()
            .OrderBy(item => item.SortOrder)
            .ThenBy(item => item.Id)
            .ToListAsync(cancellationToken);

        var templatesByCategory = templates.ToLookup(
            item => item.CategoryId);

        var categoryResponses =
            new List<CosmosCategoryResponse>();

        var completedConstellations = 0;
        var totalUnlockedStars = 0;

        foreach (var category in categories)
        {
            var categoryPoints =
                pointsByCategory.GetValueOrDefault(category.Id);

            var remainingPoints = categoryPoints;

            var constellationResponses =
                new List<CosmosConstellationResponse>();

            foreach (var template in templatesByCategory[category.Id])
            {
                var requiredPoints = checked(
                    template.StarCount * PointsPerStar);

                var allocatedPoints = (int)Math.Clamp(
                    remainingPoints,
                    0L,
                    (long)requiredPoints);

                remainingPoints -= allocatedPoints;

                var unlockedStars =
                    allocatedPoints / PointsPerStar;

                var progress = requiredPoints == 0
                    ? 100
                    : (int)(100L * allocatedPoints / requiredPoints);

                var isFirstConstellation =
                    constellationResponses.Count == 0;

                // Completing the previous constellation unlocks this one even
                // when no points remain to light its first star yet.
                var previousCompleted = !isFirstConstellation &&
                    constellationResponses[^1].Status ==
                    nameof(ConstellationStatus.Completed);

                var status = progress == 100
                    ? ConstellationStatus.Completed
                    : isFirstConstellation || previousCompleted
                        ? ConstellationStatus.Unlocked
                        : ConstellationStatus.Locked;
                
                if (status == ConstellationStatus.Completed)
                    completedConstellations++;

                totalUnlockedStars += unlockedStars;

                constellationResponses.Add(
                    new CosmosConstellationResponse(
                        template.Id,
                        template.Code,
                        template.Name,
                        template.SortOrder,
                        template.StarCount,
                        unlockedStars,
                        requiredPoints,
                        progress,
                        status.ToString(),
                        ParseJson(template.StarCoordinates),
                        ParseJson(template.StarLines)));
            }

            categoryResponses.Add(
                new CosmosCategoryResponse(
                    category.Id,
                    category.Code,
                    category.Name,
                    categoryPoints,
                    constellationResponses));
        }

        return new CosmosResponse(
            cosmosId,
            totalPoints,
            templates.Count,
            completedConstellations,
            totalUnlockedStars,
            categoryResponses);
    }

    public async Task<CosmosResponse> SyncAsync(
        Guid userId,
        CancellationToken cancellationToken)
    {
        await using var transaction =
            await _dbContext.Database.BeginTransactionAsync(
                cancellationToken);

        await UserMutationLock.AcquireAsync(
            _dbContext,
            userId,
            cancellationToken);

        var cosmos = await _dbContext.PersonalCosmos
            .SingleOrDefaultAsync(
                item => item.UserId == userId,
                cancellationToken);

        if (cosmos is null)
        {
            cosmos = new PersonalCosmos
            {
                UserId = userId
            };

            _dbContext.PersonalCosmos.Add(cosmos);

            await _dbContext.SaveChangesAsync(
                cancellationToken);
        }

        var response = await BuildAsync(
            userId,
            cancellationToken);

        var existing = await _dbContext.CosmosConstellations
            .Where(item => item.CosmosId == cosmos.Id)
            .ToDictionaryAsync(
                item => item.ConstellationId,
                cancellationToken);

        foreach (var category in response.Categories)
        {
            foreach (var item in category.Constellations)
            {
                if (!existing.TryGetValue(item.Id, out var state))
                {
                    state = new CosmosConstellation
                    {
                        CosmosId = cosmos.Id,
                        ConstellationId = item.Id
                    };

                    _dbContext.CosmosConstellations.Add(state);
                }

                state.ProgressValue = item.ProgressValue;

                state.Status =
                    Enum.Parse<ConstellationStatus>(item.Status);

                state.VisualState = JsonSerializer.Serialize(new
                {
                    unlockedStars = item.UnlockedStars,
                    starCount = item.StarCount
                });
            }
        }

        cosmos.ProgressData = JsonSerializer.Serialize(new
        {
            totalPoints = response.TotalPoints,
            completedConstellations =
                response.CompletedConstellations,
            unlockedStars = response.UnlockedStars
        });

        cosmos.UpdatedAtUtc = DateTime.UtcNow;

        await _dbContext.SaveChangesAsync(cancellationToken);

        await transaction.CommitAsync(cancellationToken);

        return response with { Id = cosmos.Id };
    }

    private static JsonElement ParseJson(string value)
    {
        using var document = JsonDocument.Parse(value);

        return document.RootElement.Clone();
    }
}