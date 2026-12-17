using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Npgsql;
using Stellora.Api.Contracts.Auth;
using Stellora.Api.Data;
using AppUser = Stellora.Api.Models.User;
using Stellora.Api.Authentication;
using Stellora.Api.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.RateLimiting;

namespace Stellora.Api.Controllers;

[ApiController]
[Route("api/auth")]
public sealed class AuthController : ControllerBase
{
    private readonly AppDbContext _dbContext;
    private readonly IPasswordHasher<AppUser> _passwordHasher;

    public AuthController(
        AppDbContext dbContext,
        IPasswordHasher<AppUser> passwordHasher)
    {
        _dbContext = dbContext;
        _passwordHasher = passwordHasher;
    }
    
    [AllowAnonymous]
    [HttpPost("register")]
    public async Task<ActionResult<RegisterResponse>> Register(
        [FromBody] RegisterRequest request,
        CancellationToken cancellationToken)
    {
        var normalizedEmail = request.Email.ToUpperInvariant();

        var emailExists = await _dbContext.Users.AnyAsync(
            user => user.NormalizedEmail == normalizedEmail,
            cancellationToken);

        if (emailExists)
        {
            return EmailAlreadyRegistered();
        }

        var user = new AppUser
        {
            Email = request.Email,
            NormalizedEmail = normalizedEmail,
            DisplayName = request.DisplayName,
            PasswordHash = string.Empty
        };

        user.PasswordHash = _passwordHasher.HashPassword(
            user,
            request.Password);

        await using var transaction =
            await _dbContext.Database.BeginTransactionAsync(cancellationToken);

        _dbContext.Users.Add(user);

        try
        {
            await _dbContext.SaveChangesAsync(cancellationToken);
        }
        catch (DbUpdateException exception)
            when (exception.InnerException is PostgresException
            {
                SqlState: PostgresErrorCodes.UniqueViolation,
                ConstraintName: "ux_users_normalized_email"
            })
        {
            // Інший запит міг створити користувача після нашої перевірки.
            return EmailAlreadyRegistered();
        }

        var cosmos = new PersonalCosmos
        {
            UserId = user.Id
        };

        _dbContext.PersonalCosmos.Add(cosmos);

        var templates = await _dbContext.Constellations
            .AsNoTracking()
            .ToListAsync(cancellationToken);

        var firstConstellationIdsByCategory = templates
            .GroupBy(template => template.CategoryId)
            .Select(group => group
                .OrderBy(template => template.SortOrder)
                .ThenBy(template => template.Id)
                .First()
                .Id)
            .ToHashSet();

        var userConstellations = templates.Select(template => new CosmosConstellation
        {
            CosmosId = cosmos.Id,
            ConstellationId = template.Id,
            Status = firstConstellationIdsByCategory.Contains(template.Id)
                ? ConstellationStatus.Unlocked
                : ConstellationStatus.Locked
        });

        _dbContext.CosmosConstellations.AddRange(userConstellations);

        await _dbContext.SaveChangesAsync(cancellationToken);
        await transaction.CommitAsync(cancellationToken);

        var response = new RegisterResponse(
            user.Id,
            user.Email,
            user.DisplayName,
            user.CreatedAtUtc);

        return StatusCode(StatusCodes.Status201Created, response);
    }
    
    [AllowAnonymous]
    [EnableRateLimiting("login")]
    [HttpPost("login")]
    public async Task<ActionResult<LoginResponse>> Login(
        [FromBody] LoginRequest request,
        [FromServices] TokenService tokenService,
        [FromServices] DummyPasswordVerifier dummyPasswordVerifier,
        CancellationToken cancellationToken)
    {
        Response.Headers["Cache-Control"] = "no-store";

        var normalizedEmail = request.Email.ToUpperInvariant();

        await using var transaction =
            await _dbContext.Database.BeginTransactionAsync(cancellationToken);

        var users = await _dbContext.Users
            .FromSqlInterpolated(
                $"""
                 SELECT * FROM users
                 WHERE "NormalizedEmail" = {normalizedEmail}
                 FOR UPDATE
                 """)
            .ToListAsync(cancellationToken);

        var user = users.SingleOrDefault();

        if (user is null)
        {
            dummyPasswordVerifier.Verify(request.Password);
            return InvalidCredentials();
        }

        var verificationResult = _passwordHasher.VerifyHashedPassword(
            user,
            user.PasswordHash,
            request.Password);

        if (verificationResult == PasswordVerificationResult.Failed)
        {
            return InvalidCredentials();
        }

        if (verificationResult == PasswordVerificationResult.SuccessRehashNeeded)
        {
            user.PasswordHash = _passwordHasher.HashPassword(
                user,
                request.Password);
        }

        // JWT зберігає час з точністю до секунд.
        var now = DateTimeOffset
            .FromUnixTimeSeconds(DateTimeOffset.UtcNow.ToUnixTimeSeconds())
            .UtcDateTime;

        var session = new UserSession
        {
            UserId = user.Id,
            CreatedAtUtc = now,
            ExpiresAtUtc = now.AddMinutes(tokenService.LifetimeMinutes)
        };

        var accessToken = tokenService.CreateAccessToken(session);

        _dbContext.UserSessions.Add(session);

        await _dbContext.SaveChangesAsync(cancellationToken);
        await transaction.CommitAsync(cancellationToken);

        return Ok(new LoginResponse(
            accessToken,
            "Bearer",
            session.ExpiresAtUtc));
    }
    [Authorize]
    [HttpPost("logout")]
    public async Task<IActionResult> Logout(
        CancellationToken cancellationToken)
    {
        Response.Headers["Cache-Control"] = "no-store";

        var userIdClaim = User.FindFirst("sub")?.Value;
        var sessionIdClaim = User.FindFirst("sid")?.Value;

        if (!Guid.TryParse(userIdClaim, out var userId) ||
            !Guid.TryParse(sessionIdClaim, out var sessionId))
        {
            return Unauthorized();
        }

        var now = DateTime.UtcNow;

        await _dbContext.UserSessions
            .Where(session =>
                session.Id == sessionId &&
                session.UserId == userId &&
                session.RevokedAtUtc == null)
            .ExecuteUpdateAsync(
                setters => setters.SetProperty(
                    session => session.RevokedAtUtc,
                    (DateTime?)now),
                cancellationToken);

        return NoContent();
    }

    private ObjectResult InvalidCredentials()
    {
        return Problem(
            statusCode: StatusCodes.Status401Unauthorized,
            title: "Invalid credentials",
            detail: "Email or password is incorrect.");
    }

    private ObjectResult EmailAlreadyRegistered()
    {
        return Problem(
            statusCode: StatusCodes.Status409Conflict,
            title: "Email already registered",
            detail: "An account with this email already exists.");
    }
}