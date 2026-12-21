using System.IdentityModel.Tokens.Jwt;
using System.ComponentModel.DataAnnotations;
using Microsoft.IdentityModel.Protocols;
using Microsoft.IdentityModel.Protocols.OpenIdConnect;
using Microsoft.IdentityModel.Tokens;

namespace Stellora.Api.Authentication;

public sealed record GoogleIdentity(string Subject, string Email, string Name);

public sealed class GoogleIdentityVerifier(IConfiguration settings)
{
    private readonly Microsoft.IdentityModel.Protocols.ConfigurationManager<OpenIdConnectConfiguration> _metadata =
        new("https://accounts.google.com/.well-known/openid-configuration",
            new OpenIdConnectConfigurationRetriever(), new HttpDocumentRetriever { RequireHttps = true });

    public bool IsConfigured => !string.IsNullOrWhiteSpace(settings["Google:ClientId"]);

    public async Task<GoogleIdentity?> VerifyAsync(string idToken, CancellationToken ct)
    {
        if (!IsConfigured) return null;
        var configuration = await _metadata.GetConfigurationAsync(ct);
        var handler = new JwtSecurityTokenHandler { MapInboundClaims = false };
        var parameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidIssuers = ["https://accounts.google.com", "accounts.google.com"],
            ValidateAudience = true,
            ValidAudience = settings["Google:ClientId"],
            ValidateIssuerSigningKey = true,
            IssuerSigningKeys = configuration.SigningKeys,
            RequireSignedTokens = true,
            RequireExpirationTime = true,
            ValidateLifetime = true,
            ClockSkew = TimeSpan.FromMinutes(1),
            ValidAlgorithms = [SecurityAlgorithms.RsaSha256]
        };
        try
        {
            var principal = handler.ValidateToken(idToken, parameters, out _);
            var subject = principal.FindFirst("sub")?.Value;
            var email = principal.FindFirst("email")?.Value;
            var verified = principal.FindFirst("email_verified")?.Value;
            var authorizedParty = principal.FindFirst("azp")?.Value;
            if (string.IsNullOrWhiteSpace(subject) || subject.Length > 255 ||
                string.IsNullOrWhiteSpace(email) || email.Length > 254 ||
                !new EmailAddressAttribute().IsValid(email) ||
                !string.Equals(verified, "true", StringComparison.OrdinalIgnoreCase) ||
                (authorizedParty != null && authorizedParty != settings["Google:ClientId"]))
                return null;
            // For a new account, require Google to be authoritative for the mailbox.
            // Non-Gmail, non-Workspace accounts must use normal registration.
            if (!email.EndsWith("@gmail.com", StringComparison.OrdinalIgnoreCase) &&
                string.IsNullOrWhiteSpace(principal.FindFirst("hd")?.Value))
                return null;
            var name = principal.FindFirst("name")?.Value?.Trim();
            if (string.IsNullOrWhiteSpace(name) || name.Length < 2) name = "Google user";
            return new GoogleIdentity(subject, email, name[..Math.Min(name.Length, 100)]);
        }
        catch (SecurityTokenSignatureKeyNotFoundException)
        {
            _metadata.RequestRefresh();
            return null;
        }
        catch (SecurityTokenException) { return null; }
        catch (ArgumentException) { return null; }
    }
}
