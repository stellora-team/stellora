
$ErrorActionPreference = 'Stop'

$base = 'http://127.0.0.1:5091'
$db = 'stellora_reconcile_20261201024122'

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
        $options.Body = $body |
            ConvertTo-Json -Depth 10 -Compress
    }

    $response = Invoke-WebRequest @options

    Assert-True (
        [int]$response.StatusCode -eq $expected
    ) "$method $path -> $expected"

    if ($response.Content) {
        return ($response.Content | ConvertFrom-Json)
    }
}

function Assert-Reward($goalId, $count, $points, $category) {
    $id = [Guid]::Parse($goalId).ToString()

    $sql = @"
SELECT COUNT(*),
       COALESCE(SUM("Points"), 0),
       COALESCE(MAX("CategoryId"), 0)
FROM point_accruals
WHERE "ReferenceId" = '$id'
AND "EventType" = 'GoalCompleted';
"@

    $result = $sql | docker compose exec -T db psql `
        -X -U stellora -d $db -At `
        -v ON_ERROR_STOP=1

    if ($LASTEXITCODE -ne 0) {
        throw 'PostgreSQL query failed.'
    }

    $actual = ($result | Out-String).Trim()
    $expected = "$count|$points|$category"

    Assert-True ($actual -eq $expected) `
        "Reward: expected $expected, got $actual"
}

Write-Host "`n=== SETUP ===" -ForegroundColor Cyan

$email = 'reward-test-' +
    [Guid]::NewGuid().ToString('N') + '@example.com'

$password = 'Test-' +
    [Guid]::NewGuid().ToString('N') + '!'

$null = Request POST '/api/auth/register' @{
    email = $email
    password = $password
    displayName = 'Reward Test'
} $null 201

$login = Request POST '/api/auth/login' @{
    email = $email
    password = $password
} $null 200

$token = $login.accessToken

$goalPayload = @{
    title = 'Reward test goal'
    description = 'XP integration test'
    categoryId = 1
    deadlineUtc = [DateTime]::UtcNow.AddDays(30).ToString('o')
}

$goal = Request POST '/api/goals' `
    $goalPayload $token 201

$g = $goal.id

$task = Request POST '/api/tasks' @{
    title = 'Reward test task'
    categoryId = 1
    goalId = $g
} $token 201

$t = $task.id

Assert-Reward $g 0 0 0

Write-Host "`n=== AWARD XP ===" -ForegroundColor Cyan

$null = Request PUT "/api/tasks/$t/status" `
    @{status='Completed'} $token 204

Assert-Reward $g 1 50 1

Write-Host "`n=== IDEMPOTENCY ===" -ForegroundColor Cyan

1..3 | ForEach-Object {
    $null = Request PUT "/api/tasks/$t/status" `
        @{status='Completed'} $token 204
}

Assert-Reward $g 1 50 1

Write-Host "`n=== REVOKE XP ===" -ForegroundColor Cyan

$null = Request PUT "/api/tasks/$t/status" `
    @{status='Active'} $token 204

Assert-Reward $g 0 0 0

Write-Host "`n=== RESTORE XP ===" -ForegroundColor Cyan

$null = Request PUT "/api/tasks/$t/status" `
    @{status='Completed'} $token 204

Assert-Reward $g 1 50 1

Write-Host "`n=== CHANGE CATEGORY ===" -ForegroundColor Cyan

$goalPayload.categoryId = 2
$goalPayload.title = 'Updated reward goal'

$null = Request PUT "/api/goals/$g" `
    $goalPayload $token 200

Assert-Reward $g 1 50 2

Write-Host "`n=== DELETE GOAL ===" -ForegroundColor Cyan

$null = Request DELETE "/api/goals/$g" `
    $null $token 204

Assert-Reward $g 0 0 0

$remaining = Request GET "/api/tasks/$t" `
    $null $token 200

Assert-True ($null -eq $remaining.goalId) `
    'Task survived goal deletion'

Write-Host "`n=== CONCURRENCY SETUP ===" -ForegroundColor Cyan

$parallelGoal = Request POST '/api/goals' @{
    title = 'Concurrency test goal'
    categoryId = 1
    deadlineUtc = [DateTime]::UtcNow.AddDays(30).ToString('o')
} $token 201

$pg = $parallelGoal.id
$taskIds = @()

1..10 | ForEach-Object {
    $created = Request POST '/api/tasks' @{
        title = "Concurrent task $_"
        categoryId = 1
        goalId = $pg
    } $token 201

    $taskIds += $created.id
}

Assert-Reward $pg 0 0 0

Add-Type -AssemblyName System.Net.Http

function Invoke-ParallelStatus($ids, $status) {
    $client = New-Object System.Net.Http.HttpClient

    try {
        $client.DefaultRequestHeaders.Authorization =
            New-Object System.Net.Http.Headers.AuthenticationHeaderValue(
                'Bearer', $token
            )

        $requests = @()

        foreach ($taskId in $ids) {
            $json = @{status=$status} |
                ConvertTo-Json -Compress

            $content = New-Object System.Net.Http.StringContent(
                $json,
                [System.Text.Encoding]::UTF8,
                'application/json'
            )

            $requests += $client.PutAsync(
                "$base/api/tasks/$taskId/status",
                $content
            )
        }

        foreach ($request in $requests) {
            $response = $request.GetAwaiter().GetResult()

            try {
                Assert-True (
                    [int]$response.StatusCode -eq 204
                ) "Concurrent $status request -> 204"
            }
            finally {
                $response.Dispose()
            }
        }
    }
    finally {
        $client.Dispose()
    }
}

Write-Host "`n=== PARALLEL COMPLETION ===" -ForegroundColor Cyan

Invoke-ParallelStatus $taskIds 'Completed'

$result = Request GET "/api/goals/$pg" `
    $null $token 200

Assert-True ($result.progress -eq 100) `
    'Concurrent completion: progress 100%'

Assert-True ($result.status -eq 'Completed') `
    'Concurrent completion: status Completed'

Assert-Reward $pg 1 50 1

Write-Host "`n=== PARALLEL REOPEN ===" -ForegroundColor Cyan

Invoke-ParallelStatus ($taskIds[0..4]) 'Active'

$result = Request GET "/api/goals/$pg" `
    $null $token 200

Assert-True ($result.progress -eq 50) `
    'Concurrent reopen: progress 50%'

Assert-True ($result.status -eq 'ProgressUpdated') `
    'Concurrent reopen: status ProgressUpdated'

Assert-Reward $pg 0 0 0

Write-Host "`n=== PARALLEL RECOMPLETION ===" -ForegroundColor Cyan

Invoke-ParallelStatus ($taskIds[0..4]) 'Completed'

$result = Request GET "/api/goals/$pg" `
    $null $token 200

Assert-True ($result.progress -eq 100) `
    'Concurrent recompletion: progress 100%'

Assert-Reward $pg 1 50 1

Write-Host "`n==============================" -ForegroundColor Green
Write-Host "ALL REWARD AND CONCURRENCY TESTS PASSED" -ForegroundColor Green
Write-Host "Assertions passed: $script:passed"
Write-Host "==============================" -ForegroundColor Green
