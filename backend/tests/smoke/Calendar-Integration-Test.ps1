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
    $email = 'calendar-test-' + [Guid]::NewGuid().ToString('N') + '@example.com'
    $password = 'Test-' + [Guid]::NewGuid().ToString('N') + '!'
    $null = Request POST '/api/auth/register' @{ email=$email; password=$password; displayName='Calendar Test' } $null 201
    $login = Request POST '/api/auth/login' @{ email=$email; password=$password } $null 200
    $profile = Request PUT '/api/users/me' @{ email=$email; displayName='Calendar Test'; timeZone='Europe/Prague' } $login.accessToken 200
    Assert-True ($profile.timeZone -eq 'Europe/Prague') 'Profile timezone is Europe/Prague'
    return $login.accessToken
}

function Assert-DayItem($items, $id, $message) {
    Assert-True (@($items | Where-Object { $_.id -eq $id }).Count -eq 1) $message
}

Write-Host "`n=== SETUP ===" -ForegroundColor Cyan
if (!(Test-NetConnection 127.0.0.1 -Port 5091 -InformationLevel Quiet)) { throw 'Start the isolated API first.' }
$token = New-Account
$otherToken = New-Account

# Choose a future Wednesday so day 3 is included by either common weekday numbering convention.
$target = [DateTime]::UtcNow.Date.AddDays(7)
while ($target.DayOfWeek -ne [DayOfWeek]::Wednesday) { $target = $target.AddDays(1) }
$from = $target.AddDays(-1).ToString('yyyy-MM-dd')
$to = $target.AddDays(1).ToString('yyyy-MM-dd')
$day = $target.ToString('yyyy-MM-dd')
$zone = [TimeZoneInfo]::FindSystemTimeZoneById('Central Europe Standard Time')
function Local-Utc([DateTime]$local) {
    return [TimeZoneInfo]::ConvertTimeToUtc([DateTime]::SpecifyKind($local, [DateTimeKind]::Unspecified), $zone).ToString('o')
}
$midnight = Local-Utc $target
$before = Local-Utc ($target.AddMinutes(-1))
$outside = Local-Utc ($target.AddDays(2))
$path = "/api/calendar?from=$from&to=$to"

$task = Request POST '/api/tasks' @{title='Midnight task'; categoryId=1; deadlineUtc=$midnight} $token 201
$id = [Guid]::Parse($task.id).ToString()
$sql = "SELECT COUNT(*) FROM tasks WHERE `"Id`" = '$id';"
$result = $sql | docker compose exec -T db psql -X -U stellora -d $db -At -v ON_ERROR_STOP=1
if ($LASTEXITCODE -ne 0) { throw 'Database verification failed.' }
Assert-True (($result | Out-String).Trim() -eq '1') 'API and SQL database match'

$goal = Request POST '/api/goals' @{title='Midnight goal'; categoryId=1; deadlineUtc=$midnight} $token 201
$linked = Request POST '/api/tasks' @{title='Linked task'; categoryId=1; goalId=$goal.id; deadlineUtc=$midnight} $token 201
$previous = Request POST '/api/tasks' @{title='Before midnight'; categoryId=1; deadlineUtc=$before} $token 201
$noDeadline = Request POST '/api/tasks' @{title='No deadline'; categoryId=1} $token 201
$outsideTask = Request POST '/api/tasks' @{title='Exclusive upper boundary'; categoryId=1; deadlineUtc=$outside} $token 201
$habit = Request POST '/api/habits' @{title='Calendar habit'; categoryId=1; scheduledDays=@(1,2,3,4,5,6)} $token 201
$foreignTask = Request POST '/api/tasks' @{title='Other user task'; categoryId=1; deadlineUtc=$midnight} $otherToken 201
$foreignGoal = Request POST '/api/goals' @{title='Other user goal'; categoryId=1; deadlineUtc=$midnight} $otherToken 201
$foreignHabit = Request POST '/api/habits' @{title='Other user habit'; categoryId=1; scheduledDays=@(1,2,3,4,5,6)} $otherToken 201
$null = Request PUT "/api/tasks/$($linked.id)/status" @{status='Completed'} $token 204

Write-Host "`n=== CALENDAR RESPONSE ===" -ForegroundColor Cyan
$calendar = Request GET $path $null $token 200
Assert-True ($calendar.timeZone -eq 'Europe/Prague') 'Calendar timezone'
Assert-True ($calendar.from -eq $from -and $calendar.to -eq $to) 'Calendar bounds'
Assert-True (@($calendar.days).Count -eq 3) 'Three inclusive calendar days'
$middle = @($calendar.days | Where-Object { $_.date -eq $day })
Assert-True ($middle.Count -eq 1) 'Target local date exists exactly once'
$middle = $middle[0]
$first = $calendar.days[0]
$last = $calendar.days[2]
Assert-True ($first.date -eq $from -and $last.date -eq $to) 'Days ordered chronologically'
Assert-DayItem $middle.tasks $task.id 'UTC deadline grouped at Prague midnight'
Assert-DayItem $first.tasks $previous.id 'One minute before midnight belongs to previous day'
Assert-DayItem $middle.tasks $linked.id 'Linked task appears on its deadline'
Assert-DayItem $middle.goals $goal.id 'Goal appears on its deadline'
Assert-DayItem $middle.habits $habit.id 'Existing habit appears on Wednesday'
$completedTask = @($middle.tasks | Where-Object { $_.id -eq $linked.id })[0]
Assert-True ($completedTask.status -eq 'Completed' -and $completedTask.progress -eq 100 -and $completedTask.isCompleted -eq $true) 'Completed task state'
Assert-True ($completedTask.goalId -eq $goal.id) 'Linked goal ID preserved'
$completedGoal = @($middle.goals | Where-Object { $_.id -eq $goal.id })[0]
Assert-True ($completedGoal.status -eq 'Completed' -and $completedGoal.progress -eq 100 -and $completedGoal.isCompleted -eq $true) 'Completed goal state'
$habitItem = @($middle.habits | Where-Object { $_.id -eq $habit.id })[0]
Assert-True ($habitItem.isScheduled -eq $true -and $habitItem.isCompleted -eq $false) 'Existing habit fields preserved'
$allTasks = @($calendar.days | ForEach-Object { $_.tasks })
$allGoals = @($calendar.days | ForEach-Object { $_.goals })
$allHabits = @($calendar.days | ForEach-Object { $_.habits })
Assert-True (@($allTasks | Where-Object { $_.id -eq $noDeadline.id }).Count -eq 0) 'Undated task excluded'
Assert-True (@($allTasks | Where-Object { $_.id -eq $outsideTask.id }).Count -eq 0) 'Exclusive upper bound excluded'
Assert-True (@($allTasks | Where-Object { $_.id -eq $foreignTask.id }).Count -eq 0) 'Other user task excluded'
Assert-True (@($allGoals | Where-Object { $_.id -eq $foreignGoal.id }).Count -eq 0) 'Other user goal excluded'
Assert-True (@($allHabits | Where-Object { $_.id -eq $foreignHabit.id }).Count -eq 0) 'Other user habit excluded'
Assert-True ($null -ne $last.tasks -and @($last.tasks).Count -eq 0) 'Empty task array'
Assert-True ($null -ne $last.goals -and @($last.goals).Count -eq 0) 'Empty goal array'

Write-Host "`n=== VALIDATION ===" -ForegroundColor Cyan
$null = Request GET $path $null $null 401
$null = Request GET '/api/calendar' $null $token 400
$null = Request GET "/api/calendar?from=$to&to=$from" $null $token 400
$null = Request GET "/api/calendar?from=$from&to=$($target.AddDays(29).ToString('yyyy-MM-dd'))" $null $token 200
$null = Request GET "/api/calendar?from=$from&to=$($target.AddDays(30).ToString('yyyy-MM-dd'))" $null $token 400
$null = Request GET '/api/calendar?from=0001-01-01&to=0001-01-01' $null $token 400
$null = Request GET '/api/calendar?from=9999-12-31&to=9999-12-31' $null $token 400

Write-Host "`nALL CALENDAR INTEGRATION TESTS PASSED" -ForegroundColor Green
Write-Host "Assertions passed: $script:passed"
