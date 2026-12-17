using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Stellora.Api.Contracts.Cosmos;
using Stellora.Api.Services;

namespace Stellora.Api.Controllers;

[ApiController]
[Authorize]
[Route("api/cosmos")]
[ResponseCache(
    NoStore = true,
    Location = ResponseCacheLocation.None)]
public sealed class CosmosController : ControllerBase
{
    private readonly CosmosService _cosmosService;

    public CosmosController(CosmosService cosmosService)
    {
        _cosmosService = cosmosService;
    }

    [HttpGet]
    public async Task<ActionResult<CosmosResponse>> Get(
        CancellationToken cancellationToken)
    {
        if (!Guid.TryParse(
                User.FindFirst("sub")?.Value,
                out var userId))
        {
            return Unauthorized();
        }

        return Ok(await _cosmosService.GetAsync(
            userId,
            cancellationToken));
    }

    [HttpPost("sync")]
    public async Task<ActionResult<CosmosResponse>> Sync(
        CancellationToken cancellationToken)
    {
        if (!Guid.TryParse(
                User.FindFirst("sub")?.Value,
                out var userId))
        {
            return Unauthorized();
        }

        return Ok(await _cosmosService.SyncAsync(
            userId,
            cancellationToken));
    }
}