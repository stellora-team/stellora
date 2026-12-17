$ErrorActionPreference = 'Stop'
$project = 'backend/Stellora.Api/Stellora.Api.csproj'
if (!(Test-Path $project)) { throw 'Run this script from the Stellora repository root.' }
if (!(Test-Path 'backend/Stellora.Api/Models/TaskItem.cs') -or
    (Test-Path 'backend/Stellora.Api/Models/WorkTask.cs')) {
    throw 'Expected the reconciled team branch, without WorkTask.'
}
# This script always creates a NEW database. It never reuses or drops a database.
$dbName = 'stellora_reconcile_' + (Get-Date -Format 'yyyyMMddHHmmss')
docker compose up -d --wait db
if ($LASTEXITCODE -ne 0) { throw 'Database container failed to start.' }
docker compose exec -T db createdb -U stellora $dbName
if ($LASTEXITCODE -ne 0) { throw 'Could not create an isolated database. Stopped.' }
Write-Host "Isolated database: $dbName (the original stellora database is unchanged)"
$securePassword = Read-Host 'Local PostgreSQL password from .env (input is hidden)' -AsSecureString
$connection = New-Object System.Data.Common.DbConnectionStringBuilder
$connection['Host'] = '127.0.0.1'
$connection['Port'] = '5432'
$connection['Database'] = $dbName
$connection['Username'] = 'stellora'
$connection['Password'] = (New-Object System.Net.NetworkCredential('', $securePassword)).Password
$names = @('ConnectionStrings__DefaultConnection', 'Jwt__Issuer', 'Jwt__Audience',
    'Jwt__SigningKey', 'Jwt__LifetimeMinutes', 'ASPNETCORE_ENVIRONMENT', 'DOTNET_ENVIRONMENT')
$previous = @{}
foreach ($name in $names) { $previous[$name] = [Environment]::GetEnvironmentVariable($name, 'Process') }
try {
    $env:ConnectionStrings__DefaultConnection = $connection.ConnectionString
    $env:Jwt__Issuer = 'stellora-local-reconcile'
    $env:Jwt__Audience = 'stellora-local-reconcile'
    $bytes = New-Object byte[] 32
    $rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
    try { $rng.GetBytes($bytes) } finally { $rng.Dispose() }
    $env:Jwt__SigningKey = [Convert]::ToBase64String($bytes)
    $env:Jwt__LifetimeMinutes = '60'
    $env:ASPNETCORE_ENVIRONMENT = 'Development'
    $env:DOTNET_ENVIRONMENT = 'Development'
    dotnet ef database update --project $project --startup-project $project -- --environment Development
    if ($LASTEXITCODE -ne 0) { throw 'Migration failed. The original database was not modified.' }
    Write-Host 'Swagger: http://localhost:5091/swagger/index.html'
    Write-Host 'Keep this terminal open. Run Smoke-Test.ps1 in another PowerShell terminal.'
    dotnet run --no-launch-profile --project $project -- --urls http://127.0.0.1:5091
    if ($LASTEXITCODE -ne 0) { throw 'API stopped with an error.' }
}
finally {
    foreach ($name in $names) { [Environment]::SetEnvironmentVariable($name, $previous[$name], 'Process') }
    $connection.Clear()
    $securePassword = $null
}
