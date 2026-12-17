$ErrorActionPreference = 'Stop'

$base = 'http://127.0.0.1:5091'
$db = Read-Host 'Isolated database name'

if ($db -notmatch '^stellora_reconcile_\d{14}$') {
    throw 'Only isolated reconcile databases are allowed.'
}

$script:passed = 0

function Assert-True($condition, $message) {
    if (!$condition) {
        throw "FAIL: $message"
    }

    $script:passed++
    Write-Host "PASS: $message" -ForegroundColor Green
}

function Request($method, $path, $body, $token, $expected) {
    $options = @{
        Method = $method
        Uri = "$base$path"
        UseBasicParsing = $true
        ErrorAction = 'Stop'
    }

    if ($token) {
        $options.Headers = @{
            Authorization = "Bearer $token"
        }
    }

    if ($null -ne $body) {
        $options.ContentType = 'application/json'
        $options.Body = $body | ConvertTo-Json -Depth 10 -Compress
    }

    $response = Invoke-WebRequest @options

    Assert-True (
        [int]$response.StatusCode -eq $expected
    ) "$method $path -> $expected"

    if ($response.Content) {
        return ($response.Content | ConvertFrom-Json)
    }
}

function New-Account {
    $email = 'cosmos-' + [Guid]::NewGuid().ToString('N') + '@example.com'
    $password = 'Test-' + [Guid]::NewGuid().ToString('N') + '!'

    $null = Request POST '/api/auth/register' @{
        email = $email
        password = $password
        displayName = 'Cosmos Test'
    } $null 201

    $login = Request POST '/api/auth/login' @{
        email = $email
        password = $password
    } $null 200

    return $login.accessToken
}

function Assert-Cosmos($token, $points, $stars, $completed) {
    $cosmos = Request GET '/api/cosmos' $null $token 200

    Assert-True ($cosmos.totalPoints -eq $points) `
        "Total points: $points"

    Assert-True ($cosmos.unlockedStars -eq $stars) `
        "Unlocked stars: $stars"

    Assert-True ($cosmos.completedConstellations -eq $completed) `
        "Completed constellations: $completed"

    return $cosmos
}

Write-Host "`n=== SETUP ===" -ForegroundColor Cyan

$token = New-Account
$otherToken = New-Account

$initial = Assert-Cosmos $token 0 0 0

Assert-True ($initial.totalConstellations -eq 14) `
    'Fourteen constellation templates'

Assert-True (@($initial.categories).Count -eq 7) `
    'Seven categories'

Assert-True ($null -ne $initial.id) `
    'Cosmos initialized during registration'

foreach ($category in $initial.categories) {
    Assert-True (
        $category.constellations[0].status -eq 'Unlocked'
    ) 'First constellation unlocked by default'

    Assert-True (
        $category.constellations[1].status -eq 'Locked'
    ) 'Second constellation locked by default'
}

Write-Host "`n=== INITIALIZATION ===" -ForegroundColor Cyan

$sync = Request POST '/api/cosmos/sync' $null $token 200

Assert-True ($null -ne $sync.id) `
    'Cosmos initialized'

$cosmosId = [Guid]::Parse($sync.id).ToString()

Assert-True ($sync.id -eq $initial.id) `
    'Sync preserves registration cosmos ID'

$syncAgain = Request POST '/api/cosmos/sync' $null $token 200

Assert-True ($syncAgain.id -eq $cosmosId) `
    'Repeated sync preserves cosmos ID'

$sql = @"
SELECT COUNT(*)
FROM cosmos_constellations
WHERE "CosmosId" = '$cosmosId';
"@

$result = $sql | docker compose exec -T db psql `
    -X -U stellora -d $db -At -v ON_ERROR_STOP=1

if ($LASTEXITCODE -ne 0) {
    throw 'Database verification failed.'
}

Assert-True (($result | Out-String).Trim() -eq '14') `
    'Exactly 14 persisted constellations in selected database'

Write-Host "`n=== STAR UNLOCKING ===" -ForegroundColor Cyan

$taskIds = @()

for ($i = 1; $i -le 12; $i++) {
    $task = Request POST '/api/tasks' @{
        title = "Cosmos task $i"
        categoryId = 1
    } $token 201

    $taskIds += $task.id

    $null = Request PUT "/api/tasks/$($task.id)/status" `
        @{status='Completed'} $token 204

    if ($i -in @(1, 5, 6, 11, 12)) {
        $completed = 0

        if ($i -ge 5) { $completed = 1 }
        if ($i -ge 11) { $completed = 2 }

        $current = Assert-Cosmos `
            $token ($i * 10) ([Math]::Min($i, 11)) $completed

        $health = $current.categories |
            Where-Object { $_.categoryId -eq 1 }

        $first = $health.constellations[0]
        $second = $health.constellations[1]

        Assert-True (
            $first.unlockedStars -eq [Math]::Min($i, 5)
        ) 'First constellation star allocation'

        Assert-True (
            $second.unlockedStars -eq
            [Math]::Min(6, [Math]::Max(0, ($i - 5)))
        ) 'Second constellation star allocation'
    }
}

Write-Host "`n=== CATEGORY ISOLATION ===" -ForegroundColor Cyan

$learningTask = Request POST '/api/tasks' @{
    title = 'Learning star'
    categoryId = 2
} $token 201

$null = Request PUT "/api/tasks/$($learningTask.id)/status" `
    @{status='Completed'} $token 204

$current = Assert-Cosmos $token 130 12 2

$learning = $current.categories |
    Where-Object { $_.categoryId -eq 2 }

Assert-True ($learning.points -eq 10) `
    'Learning category has 10 XP'

Assert-True ($learning.constellations[0].unlockedStars -eq 1) `
    'Learning category unlocks its own star'

Write-Host "`n=== USER ISOLATION ===" -ForegroundColor Cyan

$other = Assert-Cosmos $otherToken 0 0 0

Assert-True ($null -ne $other.id) `
    'Other user has own cosmos'

Assert-True ($other.id -ne $cosmosId) `
    'Cosmos IDs are isolated between users'

Write-Host "`n=== REVOKE XP ===" -ForegroundColor Cyan

foreach ($id in $taskIds[0..1]) {
    $null = Request PUT "/api/tasks/$id/status" `
        @{status='Active'} $token 204
}

$current = Assert-Cosmos $token 110 11 1

$health = $current.categories |
    Where-Object { $_.categoryId -eq 1 }

Assert-True ($health.constellations[1].unlockedStars -eq 5) `
    'Revocation removes one previously unlocked star'

Assert-True ($health.constellations[1].status -eq 'Unlocked') `
    'Completed constellation returns to Unlocked'

Write-Host "`n=== PERSIST PROGRESS ===" -ForegroundColor Cyan

$sync = Request POST '/api/cosmos/sync' $null $token 200

$sql = @"
SELECT "Status" || '|' || "ProgressValue"
FROM cosmos_constellations
WHERE "CosmosId" = '$cosmosId'
AND "ConstellationId" = 2;
"@

$result = $sql | docker compose exec -T db psql `
    -X -U stellora -d $db -At -v ON_ERROR_STOP=1

if ($LASTEXITCODE -ne 0) {
    throw 'PostgreSQL query failed.'
}

Assert-True (($result | Out-String).Trim() -eq 'Unlocked|83') `
    'Persisted constellation progress is 83 percent'

Write-Host "`n=== CONCURRENT SYNC ===" -ForegroundColor Cyan

Add-Type -AssemblyName System.Net.Http

$client = New-Object System.Net.Http.HttpClient

try {
    $client.DefaultRequestHeaders.Authorization =
        New-Object System.Net.Http.Headers.AuthenticationHeaderValue(
            'Bearer', $token
        )

    $requests = @()

    foreach ($i in 1..10) {
        $requests += $client.PostAsync(
            "$base/api/cosmos/sync",
            $null
        )
    }

    foreach ($request in $requests) {
        $response = $request.GetAwaiter().GetResult()

        try {
            Assert-True (
                [int]$response.StatusCode -eq 200
            ) 'Concurrent sync returned 200'

            $body = $response.Content.ReadAsStringAsync().
                GetAwaiter().GetResult() | ConvertFrom-Json

            Assert-True ($body.id -eq $cosmosId) `
                'Concurrent sync preserves cosmos ID'

            Assert-True ($body.totalPoints -eq 110) `
                'Concurrent sync preserves XP'
        }
        finally {
            $response.Dispose()
        }
    }
}
finally {
    $client.Dispose()
}

$sql = @"
SELECT COUNT(*), COUNT(DISTINCT "ConstellationId")
FROM cosmos_constellations
WHERE "CosmosId" = '$cosmosId';
"@

$result = $sql | docker compose exec -T db psql `
    -X -U stellora -d $db -At -v ON_ERROR_STOP=1

if ($LASTEXITCODE -ne 0) {
    throw 'PostgreSQL query failed.'
}

Assert-True (($result | Out-String).Trim() -eq '14|14') `
    'Concurrent sync creates no duplicate constellations'

Write-Host "`n================================" -ForegroundColor Green
Write-Host "ALL COSMOS INTEGRATION TESTS PASSED" -ForegroundColor Green
Write-Host "Assertions passed: $script:passed"
Write-Host "================================" -ForegroundColor Green
