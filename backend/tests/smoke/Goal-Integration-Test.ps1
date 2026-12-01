
$ErrorActionPreference = 'Stop'
$base = 'http://127.0.0.1:5091'
$script:passed = 0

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

    try {
        $response = Invoke-WebRequest @options
        $code = [int]$response.StatusCode
    }
    catch {
        if (!$_.Exception.Response) { throw }

        $code = [int]$_.Exception.Response.StatusCode

        if ($code -ne $expected) {
            throw "$method $path expected $expected, got $code"
        }

        Write-Host "PASS $method $path -> $code" -ForegroundColor Green
        return $null
    }

    if ($code -ne $expected) {
        throw "$method $path expected $expected, got $code"
    }

    Write-Host "PASS $method $path -> $code" -ForegroundColor Green

    if ($response.Content) {
        return ($response.Content | ConvertFrom-Json)
    }
}

function Assert-True($condition, $message) {
    if (!$condition) {
        throw "FAIL: $message"
    }

    $script:passed++
    Write-Host "PASS: $message" -ForegroundColor Cyan
}

function Account {
    $email = 'goal-test-' +
        [Guid]::NewGuid().ToString('N') +
        '@example.com'

    $password = 'Test-' +
        [Guid]::NewGuid().ToString('N') + '!'

    $null = Request POST '/api/auth/register' @{
        email = $email
        displayName = 'Goal Integration Test'
        password = $password
    } $null 201

    $login = Request POST '/api/auth/login' @{
        email = $email
        password = $password
    } $null 200

    Assert-True ($null -ne $login.accessToken) 'Access token received'

    return $login.accessToken
}

function New-Goal($title, $token) {
    return (Request POST '/api/goals' @{
        title = $title
        description = 'Integration test'
        categoryId = 1
        deadlineUtc = [DateTime]::UtcNow.AddDays(30).ToString('o')
    } $token 201)
}

function New-TaskPayload($title, $goalId) {
    return @{
        title = $title
        description = 'Integration test'
        categoryId = 1
        goalId = $goalId
        deadlineUtc = [DateTime]::UtcNow.AddDays(7).ToString('o')
    }
}

function Assert-Goal($id, $token, $progress, $status) {
    $goal = Request GET "/api/goals/$id" $null $token 200

    Assert-True ($goal.progress -eq $progress) `
        "Goal $id progress = $progress"

    Assert-True ($goal.status -eq $status) `
        "Goal $id status = $status"

    if ($status -eq 'Completed') {
        Assert-True ($null -ne $goal.completedAtUtc) `
            'Completion timestamp exists'
    }
    else {
        Assert-True ($null -eq $goal.completedAtUtc) `
            'Completion timestamp is cleared'
    }

    return $goal
}

Write-Host "`n=== SETUP ===" -ForegroundColor Yellow

$first = Account
$second = Account

$goalA = New-Goal 'Goal A' $first
$goalB = New-Goal 'Goal B' $first
$foreignGoal = New-Goal 'Foreign goal' $second

$a = $goalA.id
$b = $goalB.id

Write-Host "`n=== OWNERSHIP ===" -ForegroundColor Yellow

$foreignPayload = New-TaskPayload 'Foreign link' $foreignGoal.id

$null = Request POST '/api/tasks' `
    $foreignPayload $first 400

$null = Request GET "/api/goals/$a" `
    $null $second 404

Write-Host "`n=== CREATE AND FILTER ===" -ForegroundColor Yellow

$payload1 = New-TaskPayload 'Task 1' $a
$payload2 = New-TaskPayload 'Task 2' $a

$task1 = Request POST '/api/tasks' $payload1 $first 201
$task2 = Request POST '/api/tasks' $payload2 $first 201

$t1 = $task1.id
$t2 = $task2.id

Assert-True ($task1.goalId -eq $a) 'Task 1 linked to goal A'
Assert-True ($task2.goalId -eq $a) 'Task 2 linked to goal A'

$null = Assert-Goal $a $first 0 'Active'

$page = Request GET "/api/tasks?goalId=$a" $null $first 200

Assert-True ($page.totalCount -eq 2) 'GoalId filter returns two tasks'

$null = Request PUT "/api/tasks/$t1" `
    $foreignPayload $first 400

Write-Host "`n=== PROGRESS ===" -ForegroundColor Yellow

$null = Request PUT "/api/tasks/$t1/status" `
    @{status='Completed'} $first 204

$null = Assert-Goal $a $first 50 'ProgressUpdated'

$null = Request PUT "/api/tasks/$t2/status" `
    @{status='Completed'} $first 204

$completed = Assert-Goal $a $first 100 'Completed'

Write-Host "`n=== IDEMPOTENCY ===" -ForegroundColor Yellow

$null = Request PUT "/api/tasks/$t2/status" `
    @{status='Completed'} $first 204

$repeat = Assert-Goal $a $first 100 'Completed'

Assert-True ($repeat.completedAtUtc -eq $completed.completedAtUtc) `
    'Repeated completion preserves timestamp'

Write-Host "`n=== REOPEN ===" -ForegroundColor Yellow

$null = Request PUT "/api/tasks/$t2/status" `
    @{status='Active'} $first 204

$null = Assert-Goal $a $first 50 'ProgressUpdated'

$null = Request PUT "/api/tasks/$t2/status" `
    @{status='Completed'} $first 204

$null = Assert-Goal $a $first 100 'Completed'

Write-Host "`n=== MANUAL OVERRIDE PROTECTION ===" -ForegroundColor Yellow

$goalUpdate = @{
    title = 'Goal A'
    description = 'Invalid override'
    categoryId = 1
    deadlineUtc = [DateTime]::UtcNow.AddDays(30).ToString('o')
    progress = 20
    status = 'ProgressUpdated'
}

$null = Request PUT "/api/goals/$a" `
    $goalUpdate $first 409

$null = Assert-Goal $a $first 100 'Completed'

Write-Host "`n=== MOVE BETWEEN GOALS ===" -ForegroundColor Yellow

$null = Request PUT "/api/tasks/$t2/status" `
    @{status='Active'} $first 204

$payload1.goalId = $b

$moved = Request PUT "/api/tasks/$t1" `
    $payload1 $first 200

Assert-True ($moved.goalId -eq $b) 'Task moved to goal B'

$null = Assert-Goal $a $first 0 'Active'
$null = Assert-Goal $b $first 100 'Completed'

Write-Host "`n=== UNLINK AND DELETE ===" -ForegroundColor Yellow

$payload1.goalId = $null

$unlinked = Request PUT "/api/tasks/$t1" `
    $payload1 $first 200

Assert-True ($null -eq $unlinked.goalId) 'Task unlinked'

$null = Assert-Goal $b $first 0 'Active'

$payload1.goalId = $b

$null = Request PUT "/api/tasks/$t1" `
    $payload1 $first 200

$null = Assert-Goal $b $first 100 'Completed'

$null = Request DELETE "/api/tasks/$t1" `
    $null $first 204

$null = Assert-Goal $b $first 0 'Active'

$null = Request DELETE "/api/goals/$a" `
    $null $first 204

$remaining = Request GET "/api/tasks/$t2" `
    $null $first 200

Assert-True ($null -eq $remaining.goalId) `
    'Deleting a goal preserves and unlinks its tasks'

Write-Host "`n=== MANUAL GOAL LIFECYCLE ===" -ForegroundColor Yellow

$manualGoal = New-Goal 'Manual goal' $first
$m = $manualGoal.id

$manualPayload = @{
    title = 'Manual goal'
    description = 'Manual lifecycle test'
    categoryId = 1
    deadlineUtc = [DateTime]::UtcNow.AddDays(30).ToString('o')
    status = 'Completed'
    progress = 100
}

$null = Request PUT "/api/goals/$m" `
    $manualPayload $first 200

$null = Assert-Goal $m $first 100 'Completed'

$manualPayload.status = 'Active'
$manualPayload.progress = 0

$null = Request PUT "/api/goals/$m" `
    $manualPayload $first 200

$null = Assert-Goal $m $first 0 'Active'

$manualPayload.status = 'ProgressUpdated'
$manualPayload.progress = 40

$null = Request PUT "/api/goals/$m" `
    $manualPayload $first 200

$null = Assert-Goal $m $first 40 'ProgressUpdated'

$manualPayload.status = 'Created'
$manualPayload.progress = 0

$null = Request PUT "/api/goals/$m" `
    $manualPayload $first 400

$null = Assert-Goal $m $first 40 'ProgressUpdated'

Write-Host "`n==============================" -ForegroundColor Green
Write-Host "ALL GOAL API SMOKE TESTS PASSED" -ForegroundColor Green
Write-Host "Assertions passed: $script:passed"
Write-Host "==============================" -ForegroundColor Green

Write-Host "Goal B ID: $b"
Write-Host "Manual goal ID: $m"
Write-Host "Remaining task ID: $t2"
Write-Host "Test accounts remain in the isolated database."
