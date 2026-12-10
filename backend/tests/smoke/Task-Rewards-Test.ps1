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

function Assert-TaskReward($taskId, $count, $points, $category) {
    $id = [Guid]::Parse($taskId).ToString()

    $sql = @"
SELECT COUNT(*),
       COALESCE(SUM("Points"), 0),
       COALESCE(MAX("CategoryId"), 0)
FROM point_accruals
WHERE "ReferenceId" = '$id'
AND "EventType" = 'TaskCompleted';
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
        "Task reward: expected $expected, got $actual"
}

Write-Host "`n=== SETUP ===" -ForegroundColor Cyan

$email = 'task-xp-' + [Guid]::NewGuid().ToString('N') + '@example.com'
$password = 'Test-' + [Guid]::NewGuid().ToString('N') + '!'

$null = Request POST '/api/auth/register' @{
    email = $email
    password = $password
    displayName = 'Task XP Test'
} $null 201

$login = Request POST '/api/auth/login' @{
    email = $email
    password = $password
} $null 200

$token = $login.accessToken

$task = Request POST '/api/tasks' @{
    title = 'Task XP test'
    categoryId = 1
} $token 201

$t = $task.id

# Confirm API and SQL use the same database.

$id = [Guid]::Parse($t).ToString()

$sql = @"
SELECT COUNT(*) FROM tasks WHERE "Id" = '$id';
"@

$result = $sql | docker compose exec -T db psql `
    -X -U stellora -d $db -At -v ON_ERROR_STOP=1

if ($LASTEXITCODE -ne 0) {
    throw 'Database verification failed.'
}

Assert-True (($result | Out-String).Trim() -eq '1') `
    'API and SQL database match'

Assert-TaskReward $t 0 0 0

Write-Host "`n=== COMPLETE ===" -ForegroundColor Cyan

$null = Request PUT "/api/tasks/$t/status" `
    @{status='Completed'} $token 204

Assert-TaskReward $t 1 10 1

Write-Host "`n=== IDEMPOTENCY ===" -ForegroundColor Cyan

1..3 | ForEach-Object {
    $null = Request PUT "/api/tasks/$t/status" `
        @{status='Completed'} $token 204
}

Assert-TaskReward $t 1 10 1

Write-Host "`n=== REOPEN ===" -ForegroundColor Cyan

$null = Request PUT "/api/tasks/$t/status" `
    @{status='Active'} $token 204

Assert-TaskReward $t 0 0 0

Write-Host "`n=== RECOMPLETE ===" -ForegroundColor Cyan

$null = Request PUT "/api/tasks/$t/status" `
    @{status='Completed'} $token 204

Assert-TaskReward $t 1 10 1

Write-Host "`n=== UPDATE CATEGORY ===" -ForegroundColor Cyan

$null = Request PUT "/api/tasks/$t" @{
    title = 'Updated task XP test'
    categoryId = 2
} $token 200

Assert-TaskReward $t 1 10 2

Write-Host "`n=== DELETE COMPLETED TASK ===" -ForegroundColor Cyan

$null = Request DELETE "/api/tasks/$t" `
    $null $token 204

Assert-TaskReward $t 0 0 0

Write-Host "`n================================" -ForegroundColor Green
Write-Host "ALL TASK REWARD TESTS PASSED" -ForegroundColor Green
Write-Host "Assertions passed: $script:passed"
Write-Host "================================" -ForegroundColor Green