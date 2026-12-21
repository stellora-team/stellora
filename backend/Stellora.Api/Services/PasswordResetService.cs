using System.Net;
using System.Net.Mail;
using System.Security.Cryptography;
using System.Text;
using System.Threading.Channels;
using Microsoft.EntityFrameworkCore;
using Stellora.Api.Data;

namespace Stellora.Api.Services;

public sealed class PasswordResetService(
    IServiceScopeFactory scopes, IConfiguration settings, ILogger<PasswordResetService> logger)
    : BackgroundService
{
    private readonly Channel<string> _queue = Channel.CreateBounded<string>(100);

    public bool IsConfigured =>
        !string.IsNullOrWhiteSpace(settings["Smtp:Host"]) &&
        !string.IsNullOrWhiteSpace(settings["Smtp:From"]);

    public bool TryQueue(string email) => _queue.Writer.TryWrite(email.Trim().ToUpperInvariant());

    public static string Hash(string token) =>
        Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(token)));

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        await foreach (var email in _queue.Reader.ReadAllAsync(stoppingToken))
        {
            try { await SendAsync(email, stoppingToken); }
            catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested) { break; }
            catch (Exception) { logger.LogWarning("Password recovery delivery failed."); }
        }
    }

    private async Task SendAsync(string email, CancellationToken ct)
    {
        using var scope = scopes.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var user = await db.Users.AsNoTracking().SingleOrDefaultAsync(u => u.NormalizedEmail == email, ct);
        if (user is null) return;
        var now = DateTime.UtcNow;
        // A cooldown protects a mailbox from repeated delivery requests.
        var cooldown = now.AddMinutes(29);
        var token = Convert.ToHexString(RandomNumberGenerator.GetBytes(32));
        var hash = Hash(token);
        var expiry = now.AddMinutes(30);
        var count = await db.Users.Where(u => u.Id == user.Id && u.NormalizedEmail == email &&
            (u.PasswordResetExpiresAtUtc == null || u.PasswordResetExpiresAtUtc <= cooldown))
            .ExecuteUpdateAsync(setters => setters
                .SetProperty(u => u.PasswordResetHash, hash)
                .SetProperty(u => u.PasswordResetExpiresAtUtc, (DateTime?)expiry), ct);
        if (count != 1) return;
        try
        {
            using var message = new MailMessage(settings["Smtp:From"]!, user.Email)
            {
                Subject = "Stellora — відновлення пароля",
                Body = $"Код відновлення: {token}\n\nВведіть його у формі відновлення пароля Stellora. Код діє 30 хвилин. Якщо ви не запитували відновлення, проігноруйте лист."
            };
            using var smtp = new SmtpClient(settings["Smtp:Host"]!, settings.GetValue("Smtp:Port", 587))
            {
                EnableSsl = true,
                UseDefaultCredentials = false
            };
            if (!string.IsNullOrWhiteSpace(settings["Smtp:Username"]))
                smtp.Credentials = new NetworkCredential(settings["Smtp:Username"], settings["Smtp:Password"]);
            using var timeout = CancellationTokenSource.CreateLinkedTokenSource(ct);
            timeout.CancelAfter(TimeSpan.FromSeconds(20));
            await smtp.SendMailAsync(message, timeout.Token);
        }
        catch
        {
            // Clear only the token that failed delivery; never overwrite a later token.
            await db.Users.Where(u => u.Id == user.Id && u.PasswordResetHash == hash)
                .ExecuteUpdateAsync(setters => setters
                    .SetProperty(u => u.PasswordResetHash, (string?)null)
                    .SetProperty(u => u.PasswordResetExpiresAtUtc, (DateTime?)null), ct);
            throw;
        }
    }
}
