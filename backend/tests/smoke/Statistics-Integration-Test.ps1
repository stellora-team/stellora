$ErrorActionPreference = 'Stop'
$base = 'http://127.0.0.1:5091'
$db = Read-Host 'Isolated database name'
if ($db -notmatch '^stellora_reconcile_\d{14}$') {
    throw 'Only isolated reconcile databases are allowed.'
}
$script:passed = 0

function Assert-True($condition, $message) {
    if (!$condition) { throw "FAIL: $message" }
    $script:passed++
    Write-Host "PASS: $message" -ForegroundColor Green
}

function Request($method, $path, $body, $token, $expected) {
    $options = @{ Method = $method; Uri = "$base$path"; UseBasicParsing = $true; ErrorAction = 'Stop' }
    if ($token) { $options.Headers = @{ Authorization = "Bearer $token" } }
    if ($null -ne $body) {
        $options.ContentType = 'application/json'
        $options.Body = $body | ConvertTo-Json -Depth 10 -Compress
    }
    try {
        $response = Invoke-WebRequest @options
    } catch {
        if ($null -eq $_.Exception.Response) { throw }
        $code = [int]$_.Exception.Response.StatusCode
        Assert-True ($code -eq $expected) "$method $path -> expected $expected, got $code"
        return
    }
    Assert-True ([int]$response.StatusCode -eq $expected) "$method $path -> $expected"
    if ($response.Content) { return ($response.Content | ConvertFrom-Json) }
}

function New-Account {
    $email = 'statistics-test-' + [Guid]::NewGuid().ToString('N') + '@example.com'
    $password = 'Test-' + [Guid]::NewGuid().ToString('N') + '!'
    $null = Request POST '/api/auth/register' @{ email=$email; password=$password; displayName='Statistics Test' } $null 201
    $login = Request POST '/api/auth/login' @{ email=$email; password=$password } $null 200
    $profile = Request PUT '/api/users/me' @{ email=$email; displayName='Statistics Test'; timeZone='Europe/Prague' } $login.accessToken 200
    Assert-True ($profile.timeZone -eq 'Europe/Prague') 'Profile timezone is Europe/Prague'
    return $login.accessToken
}

function Sql($query) {
    $result = $query | docker compose exec -T db psql -X -U stellora -d $db -At -v ON_ERROR_STOP=1
    if ($LASTEXITCODE -ne 0) { throw 'PostgreSQL query failed.' }
    return ($result | Out-String).Trim()
}
function Stat($endpoint, $suffix = '') {
    return (Request GET "/api/statistics/${endpoint}?from=$from&to=$to$suffix" $null $token 200)
}
function Assert-Total($response, $expected, $message) {
    Assert-True ($response.totalCompletions -eq $expected) $message
    Assert-True (($response.days | Measure-Object -Property completedCount -Sum).Sum -eq $expected) "$message (daily sum)"
    $sum = ($response.categories | Measure-Object -Property completedCount -Sum).Sum
    Assert-True ([long]$sum -eq $expected) "$message (category sum)"
}
if (!(Test-NetConnection 127.0.0.1 -Port 5091 -InformationLevel Quiet)) { throw 'Start the isolated API first.' }
Write-Host "`n=== SETUP ===" -ForegroundColor Cyan
$token = New-Account
$otherToken = New-Account
$zone = [TimeZoneInfo]::FindSystemTimeZoneById('Central Europe Standard Time')
$today = [TimeZoneInfo]::ConvertTimeFromUtc([DateTime]::UtcNow, $zone).Date
$from = $today.AddDays(-1).ToString('yyyy-MM-dd')
$to = $today.AddDays(1).ToString('yyyy-MM-dd')
$day = $today.ToString('yyyy-MM-dd')
$deadline = [DateTime]::UtcNow.AddDays(30).ToString('o')
$goal = Request POST '/api/goals' @{title='Statistics goal'; categoryId=1; deadlineUtc=$deadline} $token 201
$task = Request POST '/api/tasks' @{title='Linked task'; categoryId=1; goalId=$goal.id} $token 201
$id = [Guid]::Parse($task.id).ToString()
Assert-True ((Sql "SELECT COUNT(*) FROM tasks WHERE `"Id`" = '$id';") -eq '1') 'API and SQL database match'
$standalone = Request POST '/api/tasks' @{title='Category two task'; categoryId=2; deadlineUtc=$deadline} $token 201
$active = Request POST '/api/tasks' @{title='Incomplete task'; categoryId=1} $token 201
$foreign = Request POST '/api/tasks' @{title='Foreign task'; categoryId=1} $otherToken 201
foreach ($item in @($task,$standalone)) {
    $null = Request PUT "/api/tasks/$($item.id)/status" @{status='Completed'} $token 204
}
$null = Request PUT "/api/tasks/$($foreign.id)/status" @{status='Completed'} $otherToken 204

Write-Host "`n=== COMPLETIONS AND XP ===" -ForegroundColor Cyan
$t = Stat 'tasks'
$g = Stat 'goals'
$p = Stat 'points'
$o = Stat 'overview'
Assert-Total $t 2 'Two completed tasks, foreign and incomplete tasks excluded'
Assert-Total $g 1 'One completed goal'
Assert-True ($t.timeZone -eq 'Europe/Prague' -and $t.from -eq $from -and $t.to -eq $to) 'Timezone and bounds'
Assert-True (@($t.days).Count -eq 3 -and $t.days[0].date -eq $from -and $t.days[2].date -eq $to) 'Inclusive ordered days'
Assert-True ($p.totalPoints -eq 70) 'Two tasks and one goal = 70 XP'
Assert-True (($p.days | Measure-Object -Property points -Sum).Sum -eq 70) 'Daily XP sum'
Assert-True (($p.categories | Measure-Object -Property points -Sum).Sum -eq 70) 'Category XP sum'
Assert-True (@($p.events | Where-Object { $_.eventType -eq 'TaskCompleted' -and $_.count -eq 2 -and $_.points -eq 20 }).Count -eq 1) 'Task event breakdown'
Assert-True (@($p.events | Where-Object { $_.eventType -eq 'GoalCompleted' -and $_.count -eq 1 -and $_.points -eq 50 }).Count -eq 1) 'Goal event breakdown'
Assert-True ($o.completedTasks -eq 2 -and $o.completedGoals -eq 1 -and $o.totalPoints -eq 70 -and $o.habitCompletions -eq 0) 'Overview matches detail endpoints'
$h = Stat 'habits'
Assert-True ($h.totalCompletions -eq 0 -and @($h.days).Count -eq 3) 'Existing habits endpoint, empty history'

Write-Host "`n=== FILTERS ===" -ForegroundColor Cyan
Assert-Total (Stat 'tasks' '&categoryId=2') 1 'Category two tasks'
Assert-Total (Stat 'goals' '&categoryId=2') 0 'Category two goals empty'
$p2 = Stat 'points' '&categoryId=2'
Assert-True ($p2.totalPoints -eq 10 -and $p2.categoryId -eq 2) 'Category two XP'
$o1 = Stat 'overview' '&categoryId=1'
Assert-True ($o1.completedTasks -eq 1 -and $o1.completedGoals -eq 1 -and $o1.totalPoints -eq 60) 'Category one overview'
$future = $today.AddDays(10).ToString('yyyy-MM-dd')
$empty = Request GET "/api/statistics/tasks?from=$future&to=$future" $null $token 200
Assert-True ($empty.totalCompletions -eq 0 -and @($empty.days).Count -eq 1 -and $empty.days[0].completedCount -eq 0 -and @($empty.categories).Count -eq 0) 'Empty period zero filled'

Write-Host "`n=== REOPEN AND RESTORE ===" -ForegroundColor Cyan
$null = Request PUT "/api/tasks/$($task.id)/status" @{status='Active'} $token 204
$o = Stat 'overview'
Assert-True ($o.completedTasks -eq 1 -and $o.completedGoals -eq 0 -and $o.totalPoints -eq 10) 'Reopening removes task and goal completions and XP'
$null = Request PUT "/api/tasks/$($task.id)/status" @{status='Completed'} $token 204
$o = Stat 'overview'
Assert-True ($o.completedTasks -eq 2 -and $o.completedGoals -eq 1 -and $o.totalPoints -eq 70) 'Recompletion restores totals'

Write-Host "`n=== VALIDATION ===" -ForegroundColor Cyan
foreach ($endpoint in @('tasks','goals','points','overview')) {
    $path = "/api/statistics/$endpoint"
    $null = Request GET "${path}?from=$from&to=$to" $null $null 401
    $null = Request GET $path $null $token 400
    $null = Request GET "${path}?from=$to&to=$from" $null $token 400
    $null = Request GET "${path}?from=$from&to=$to&categoryId=0" $null $token 400
    $null = Request GET "${path}?from=$from&to=$to&categoryId=2147483647" $null $token 400
    $null = Request GET "${path}?from=2025-01-01&to=2026-01-02" $null $token 400
    $null = Request GET "${path}?from=9999-12-31&to=9999-12-31" $null $token 400
}
$null = Request GET '/api/statistics/tasks?from=2025-01-01&to=2026-01-01' $null $token 200
Write-Host "`nALL STATISTICS INTEGRATION TESTS PASSED" -ForegroundColor Green
Write-Host "Assertions passed: $script:passed"
