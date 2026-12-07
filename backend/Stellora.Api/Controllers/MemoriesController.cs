using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Stellora.Api.Data;
using Stellora.Api.Models;
namespace Stellora.Api.Controllers;
[ApiController, Authorize, Route("api/memories")]
[ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
public sealed class MemoriesController(AppDbContext db) : ControllerBase
{
    public sealed record SaveRequest([Required, StringLength(200)] string Title, [Required, StringLength(4000)] string Content, [Required] DateOnly? OccurredOn);
    private static object ToResponse(MemoryEntry x) => new { x.Id, x.Title, x.Content, x.OccurredOn };
    private async Task<bool> ValidDate(Guid uid, DateOnly? date, CancellationToken ct)
    {
        var zone = await db.Users.Where(x => x.Id == uid).Select(x => x.TimeZone).SingleAsync(ct);
        var today = DateOnly.FromDateTime(TimeZoneInfo.ConvertTimeFromUtc(DateTime.UtcNow, TimeZoneInfo.FindSystemTimeZoneById(zone)));
        return date.HasValue && date.Value.Year >= 1900 && date.Value <= today;
    }
    [HttpGet]
    public async Task<IActionResult> List(CancellationToken ct, [FromQuery, Range(1,1000000)] int page=1, [FromQuery, Range(1,100)] int pageSize=20)
    {
        if (!Guid.TryParse(User.FindFirst("sub")?.Value,out var uid)) return Unauthorized();
        var q = db.Memories.AsNoTracking().Where(x=>x.UserId==uid);
        var items = await q.OrderByDescending(x=>x.OccurredOn).ThenBy(x=>x.Id).Skip((page-1)*pageSize).Take(pageSize).ToListAsync(ct);
        return Ok(new { items=items.Select(ToResponse), page, pageSize, totalCount=await q.CountAsync(ct) });
    }
    [HttpGet("{id:guid}")]
    public async Task<IActionResult> Get(Guid id,CancellationToken ct)
    {
        if (!Guid.TryParse(User.FindFirst("sub")?.Value,out var uid)) return Unauthorized();
        var x=await db.Memories.AsNoTracking().SingleOrDefaultAsync(x=>x.Id==id&&x.UserId==uid,ct);
        return x is null ? NotFound() : Ok(ToResponse(x));
    }
    [HttpPost]
    public async Task<IActionResult> Create(SaveRequest r,CancellationToken ct)
    {
        if (!Guid.TryParse(User.FindFirst("sub")?.Value,out var uid)) return Unauthorized();
        if (!await ValidDate(uid,r.OccurredOn,ct)) return BadRequest("Invalid memory date.");
        var x=new MemoryEntry {UserId=uid,Title=r.Title.Trim(),Content=r.Content,OccurredOn=r.OccurredOn!.Value};
        db.Memories.Add(x); await db.SaveChangesAsync(ct);
        return CreatedAtAction(nameof(Get),new {id=x.Id},ToResponse(x));
    }
    [HttpPut("{id:guid}")]
    public async Task<IActionResult> Update(Guid id,SaveRequest r,CancellationToken ct)
    {
        if (!Guid.TryParse(User.FindFirst("sub")?.Value,out var uid)) return Unauthorized();
        if (!await ValidDate(uid,r.OccurredOn,ct)) return BadRequest("Invalid memory date.");
        var n=await db.Memories.Where(x=>x.Id==id&&x.UserId==uid).ExecuteUpdateAsync(s=>s.SetProperty(x=>x.Title,r.Title.Trim()).SetProperty(x=>x.Content,r.Content).SetProperty(x=>x.OccurredOn,r.OccurredOn!.Value),ct);
        return n==0 ? NotFound() : NoContent();
    }
    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Delete(Guid id,CancellationToken ct)
    {
        if (!Guid.TryParse(User.FindFirst("sub")?.Value,out var uid)) return Unauthorized();
        return await db.Memories.Where(x=>x.Id==id&&x.UserId==uid).ExecuteDeleteAsync(ct)==0 ? NotFound() : NoContent();
    }
}
