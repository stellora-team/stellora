using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Stellora.Api.Data;
namespace Stellora.Api.Controllers;
[ApiController, Authorize, Route("api/notifications")]
[ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
public sealed class NotificationsController(AppDbContext db) : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> List(CancellationToken ct,[FromQuery] bool unreadOnly=false,[FromQuery] int page=1,[FromQuery] int pageSize=20)
    {
        if (!Guid.TryParse(User.FindFirst("sub")?.Value,out var uid)) return Unauthorized();
        if(page is <1 or >1000000 || pageSize is <1 or >100) return BadRequest();
        var q=db.Notifications.AsNoTracking().Where(x=>x.UserId==uid&&(!unreadOnly||x.ReadAtUtc==null));
        var items=await q.OrderByDescending(x=>x.CreatedAtUtc).ThenBy(x=>x.Id).Skip((page-1)*pageSize).Take(pageSize).Select(x=>new {x.Id,x.ReminderId,x.TaskId,x.GoalId,x.HabitId,x.CreatedAtUtc,x.ReadAtUtc}).ToListAsync(ct);
        return Ok(new {items,page,pageSize,totalCount=await q.CountAsync(ct)});
    }
    [HttpPut("{id:guid}/read")]
    public async Task<IActionResult> Read(Guid id,CancellationToken ct)
    {
        if (!Guid.TryParse(User.FindFirst("sub")?.Value,out var uid)) return Unauthorized();
        var now=DateTime.UtcNow;
        var n=await db.Notifications.Where(x=>x.Id==id&&x.UserId==uid).ExecuteUpdateAsync(s=>s.SetProperty(x=>x.ReadAtUtc,x=>x.ReadAtUtc??now),ct);
        return n==0 ? NotFound() : NoContent();
    }
}
