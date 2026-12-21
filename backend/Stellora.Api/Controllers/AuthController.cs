using System.Security.Cryptography;
using Stellora.Api.Services;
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

        await InitializeCosmosAsync(user, cancellationToken);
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

    [AllowAnonymous]
    [EnableRateLimiting("login")]
    [HttpPost("google")]
    public async Task<ActionResult<LoginResponse>> GoogleLogin(
        GoogleLoginRequest request,
        [FromServices] GoogleIdentityVerifier verifier,
        [FromServices] TokenService tokens,
        CancellationToken ct)
    {
        Response.Headers["Cache-Control"] = "no-store";
        if (!verifier.IsConfigured)
            return Problem(statusCode: 503, title: "Google sign-in is not configured.");

        GoogleIdentity? identity;
        try { identity = await verifier.VerifyAsync(request.IdToken, ct); }
        catch (InvalidOperationException) { return Problem(statusCode: 503, title: "Google sign-in is temporarily unavailable."); }
        if (identity is null) return InvalidCredentials();

        await using var tx = await _dbContext.Database.BeginTransactionAsync(ct);
        var users = await _dbContext.Users.FromSqlInterpolated(
            $"""SELECT * FROM users WHERE "GoogleSubject" = {identity.Subject} FOR UPDATE""")
            .ToListAsync(ct);
        var user = users.SingleOrDefault();
        if (user is null)
        {
            var normalized = identity.Email.ToUpperInvariant();
            if (await _dbContext.Users.AnyAsync(u => u.NormalizedEmail == normalized, ct))
                return Problem(statusCode: 409, title: "Account already exists",
                    detail: "Use your existing email/password account. Google accounts are not automatically linked.");
            user = new AppUser
            {
                Email = identity.Email,
                NormalizedEmail = normalized,
                DisplayName = identity.Name,
                GoogleSubject = identity.Subject,
                PasswordHash = string.Empty
            };
            user.PasswordHash = _passwordHasher.HashPassword(user, Convert.ToHexString(RandomNumberGenerator.GetBytes(32)));
            _dbContext.Users.Add(user);
            try
            {
                await _dbContext.SaveChangesAsync(ct);
                await InitializeCosmosAsync(user, ct);
            }
            catch (DbUpdateException e) when (e.InnerException is PostgresException
                { SqlState: PostgresErrorCodes.UniqueViolation })
            {
                return Problem(statusCode: 409, title: "Account already exists", detail: "Please sign in again.");
            }
        }

        var now = DateTimeOffset.FromUnixTimeSeconds(DateTimeOffset.UtcNow.ToUnixTimeSeconds()).UtcDateTime;
        var session = new UserSession { UserId = user.Id, CreatedAtUtc = now, ExpiresAtUtc = now.AddMinutes(tokens.LifetimeMinutes) };
        _dbContext.UserSessions.Add(session);
        await _dbContext.SaveChangesAsync(ct);
        await tx.CommitAsync(ct);
        return Ok(new LoginResponse(tokens.CreateAccessToken(session), "Bearer", session.ExpiresAtUtc));
    }

    [AllowAnonymous]
    [EnableRateLimiting("login")]
    [HttpPost("forgot-password")]
    public IActionResult ForgotPassword(ForgotPasswordRequest request, [FromServices] PasswordResetService recovery)
    {
        Response.Headers["Cache-Control"] = "no-store";
        if (!recovery.IsConfigured || !recovery.TryQueue(request.Email))
            return Problem(statusCode: 503, title: "Password recovery is temporarily unavailable.");
        return Accepted(new { message = "If an account exists, a recovery code will be sent." });
    }

    [AllowAnonymous]
    [EnableRateLimiting("login")]
    [HttpPost("reset-password")]
    public async Task<IActionResult> ResetPassword(ResetPasswordRequest request, CancellationToken ct)
    {
        Response.Headers["Cache-Control"] = "no-store";
        var email = request.Email.Trim().ToUpperInvariant();
        await using var tx = await _dbContext.Database.BeginTransactionAsync(ct);
        var users = await _dbContext.Users.FromSqlInterpolated(
            $"""SELECT * FROM users WHERE "NormalizedEmail" = {email} FOR UPDATE""").ToListAsync(ct);
        var user = users.SingleOrDefault();
        var hash = PasswordResetService.Hash(request.Token.Trim().ToUpperInvariant());
        if (user?.PasswordResetHash is null || user.PasswordResetExpiresAtUtc is null ||
            user.PasswordResetExpiresAtUtc <= DateTime.UtcNow ||
            !CryptographicOperations.FixedTimeEquals(
                System.Text.Encoding.UTF8.GetBytes(hash),
                System.Text.Encoding.UTF8.GetBytes(user.PasswordResetHash)))
            return Problem(statusCode: 400, title: "Invalid or expired recovery code");

        user.PasswordHash = _passwordHasher.HashPassword(user, request.NewPassword);
        user.PasswordResetHash = null;
        user.PasswordResetExpiresAtUtc = null;
        await _dbContext.SaveChangesAsync(ct);
        var now = DateTime.UtcNow;
        await _dbContext.UserSessions.Where(x => x.UserId == user.Id && x.RevokedAtUtc == null)
            .ExecuteUpdateAsync(setters => setters.SetProperty(x => x.RevokedAtUtc, (DateTime?)now), ct);
        await tx.CommitAsync(ct);
        return NoContent();
    }

    private async Task InitializeCosmosAsync(AppUser user, CancellationToken cancellationToken)
    {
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