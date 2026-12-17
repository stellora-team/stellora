param([string]$Base = 'http://localhost:5080', [switch]$FullFocus)
$ErrorActionPreference = 'Stop'
$script:passed = 0
function Check($condition, [string]$label) {
    if (-not $condition) { throw "FAIL: $label" }
    $script:passed++; Write-Host "PASS: $label" -ForegroundColor Green
}
function Api($method, $path, $token = '', $body = $null, [int]$expected = 200) {
    $p = @{ Method=$method; Uri="$Base$path"; UseBasicParsing=$true; ErrorAction='Stop' }
    if ($token) { $p.Headers = @{Authorization="Bearer $token"} }
    if ($null -ne $body) { $p.ContentType='application/json'; $p.Body=($body | ConvertTo-Json -Depth 10 -Compress) }
    $response = $null; $content = $null
    try { $response = Invoke-WebRequest @p; $status = [int]$response.StatusCode; $content = $response.Content }
    catch { if (-not $_.Exception.Response) { throw }; $status = [int]$_.Exception.Response.StatusCode; $content = $_.ErrorDetails.Message }
    if ($status -ne $expected) { throw "FAIL: $method $path expected $expected got $status : $content" }
    Check $true "$method $path -> $status"
    if ($response -and $content) { return ($content | ConvertFrom-Json) }
}
try {
    $tag = [guid]::NewGuid().ToString('N').Substring(0,12)
    $password = 'Smoke!Test2026#' + $tag
    function NewUser($suffix) {
        $email = "smoke-$tag-$suffix@example.com"
        $null = Api POST '/api/auth/register' '' @{email=$email;displayName="Smoke $suffix";password=$password} 201
        $login = Api POST '/api/auth/login' '' @{email=$email;password=$password}
        Check ([bool]$login.accessToken) "token $suffix"
        return $login.accessToken
    }
    $a=NewUser 'a'; $b=NewUser 'b'
    $null=Api GET '/api/memories' '' $null 401
    $cats=Api GET '/api/categories' $a
    $cat=@($cats)[0].id; Check ($cat -gt 0) 'category available'
    $deadline=[DateTime]::UtcNow.AddDays(7).ToString('o')
    $goal=Api POST '/api/goals' $a @{title="Smoke goal $tag";categoryId=$cat;deadlineUtc=$deadline} 201
    $task=Api POST '/api/tasks' $a @{title="Smoke task $tag";categoryId=$cat;goalId=$goal.id;deadlineUtc=$deadline} 201
    Check ($goal.id -and $task.id) 'goal and task IDs'
    $null=Api POST '/api/focus-sessions/start' $a @{} 400
    $null=Api POST '/api/focus-sessions/start' $b @{taskId=$task.id} 404
    $s=Api POST '/api/focus-sessions/start' $a @{taskId=$task.id} 201
    $f="/api/focus-sessions/$($s.id)"
    Check ($s.status -eq 'Running') 'focus running'
    $null=Api POST '/api/focus-sessions/start' $a @{goalId=$goal.id} 409
    $null=Api GET $f $b $null 404
    $null=Api POST "$f/finish" $b $null 404
    Start-Sleep 2
    $p=Api POST "$f/pause" $a
    Check ($p.status -eq 'Paused' -and $p.elapsedSeconds -ge 1) 'focus paused with elapsed time'
    Start-Sleep 3
    $p2=Api GET $f $a
    Check ($p2.elapsedSeconds -eq $p.elapsedSeconds) 'pause freezes elapsed time'
    $null=Api POST '/api/focus-sessions/start' $a @{goalId=$goal.id} 409
    $r=Api POST "$f/resume" $a
    Check ($r.status -eq 'Running') 'focus resumed'
    $date=[DateTime]::UtcNow.ToString('yyyy-MM-dd'); $from=[DateTime]::UtcNow.AddDays(-1).ToString('yyyy-MM-dd'); $to=[DateTime]::UtcNow.AddDays(1).ToString('yyyy-MM-dd')
    $range="?from=$from&to=$to"
    $before=Api GET "/api/statistics/points$range" $a
    if ($FullFocus) { Write-Host 'Waiting 25 minutes for real server-side accrual...'; Start-Sleep 1501 } else { Start-Sleep 2 }
    $end=Api POST "$f/finish" $a
    Check ($end.status -eq 'Completed' -and $end.points -eq [math]::Floor($end.elapsedSeconds/1500)) 'focus completed; point calculation'
    if ($FullFocus) { Check ($end.points -ge 1) 'positive focus award' }
    $after=Api GET "/api/statistics/points$range" $a
    Check (($after.totalPoints-$before.totalPoints) -eq $end.points) 'ledger award matches session'
    $again=Api POST "$f/finish" $a
    $after2=Api GET "/api/statistics/points$range" $a
    Check ($again.elapsedSeconds -eq $end.elapsedSeconds -and $after2.totalPoints -eq $after.totalPoints) 'finish idempotent'
    $null=Api POST "$f/resume" $a $null 409
    $list=Api GET '/api/focus-sessions' $a
    Check (@($list.items | Where-Object id -eq $s.id).Count -eq 1) 'session listed'
    $fs=Api GET "/api/statistics/focus$range" $a
    Check ($fs.completedSessions -eq 1 -and $fs.totalSeconds -eq $end.elapsedSeconds -and $fs.points -eq $end.points) 'focus statistics'
    $stats=Api GET "/api/statistics/tasks$range" $a
    Check ($stats.statusDistribution.notStarted -eq 1 -and $stats.statusDistribution.inProgress -eq 0 -and $stats.statusDistribution.completed -eq 0) 'task distribution'
    $null=Api GET '/api/cosmos' $a
    $memory=@{title='Smoke memory';content='Test content';occurredOn=$from}
    $m=Api POST '/api/memories' $a $memory 201; $mp="/api/memories/$($m.id)"
    $null=Api GET $mp $a; $null=Api GET $mp $b $null 404
    $null=Api PUT $mp $b $memory 404; $null=Api DELETE $mp $b $null 404
    $memory.title='Updated memory'; $null=Api PUT $mp $a $memory 204
    $m2=Api GET $mp $a; Check ($m2.title -eq $memory.title) 'memory update persisted'
    $ml=Api GET '/api/memories' $a; Check (@($ml.items | Where-Object id -eq $m.id).Count -eq 1) 'memory listed'
    $memory.occurredOn=[DateTime]::UtcNow.AddDays(10).ToString('yyyy-MM-dd'); $null=Api POST '/api/memories' $a $memory 400
    $null=Api DELETE $mp $a $null 204; $null=Api GET $mp $a $null 404
    $due=[DateTimeOffset]::UtcNow.AddMinutes(5).ToString('o')
    $rem=@{taskId=$task.id;dueAt=$due}
    $null=Api POST '/api/reminders' $b $rem 404
    $null=Api POST '/api/reminders' $a @{taskId=$task.id;dueAt=[DateTimeOffset]::UtcNow.AddMinutes(-5).ToString('o')} 400
    $rm=Api POST '/api/reminders' $a $rem 201; $rp="/api/reminders/$($rm.id)"
    $null=Api GET $rp $a; $null=Api GET $rp $b $null 404; $null=Api DELETE $rp $b $null 404
    $null=Api PUT $rp $b $rem 404
    $rem.dueAt=[DateTimeOffset]::UtcNow.AddSeconds(12).ToString('o'); $null=Api PUT $rp $a $rem
    $rl=Api GET '/api/reminders' $a; Check (@($rl.items | Where-Object id -eq $rm.id).Count -eq 1) 'reminder listed'
    Write-Host 'Waiting for ReminderWorker...'
    $n=$null
    for($i=0;$i -lt 15;$i++){ Start-Sleep 4; $nl=Api GET '/api/notifications' $a; $n=@($nl.items | Where-Object reminderId -eq $rm.id); if($n.Count -gt 0){break} }
    Check ($n.Count -eq 1) 'notification generated once'
    $np="/api/notifications/$($n[0].id)/read"
    $null=Api PUT $np $b $null 404; $null=Api PUT $np $a $null 204
    $nl=Api GET '/api/notifications' $a; $read=@($nl.items | Where-Object reminderId -eq $rm.id); Check ([bool]$read[0].readAtUtc) 'notification read persisted'
    Start-Sleep 16
    $nl=Api GET '/api/notifications' $a; Check (@($nl.items | Where-Object reminderId -eq $rm.id).Count -eq 1) 'no duplicate notification on next worker tick'
    $null=Api DELETE $rp $a $null 204; $null=Api GET $rp $a $null 404
    Write-Host "ALL PASSED: $script:passed checks" -ForegroundColor Green
    if (-not $FullFocus) { Write-Host 'Positive 25-minute point award NOT tested; run with -FullFocus for that.' -ForegroundColor Yellow }
} catch { Write-Host "FAILED after $script:passed checks: $_" -ForegroundColor Red; exit 1 }
