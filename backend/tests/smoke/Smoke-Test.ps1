$ErrorActionPreference = 'Stop'
# Fixed loopback endpoint used only by Start-Isolated.ps1.
$base = 'http://127.0.0.1:5091'
function Request($method, $path, $body, $token, $expected) {
    $options = @{ Method=$method; Uri="$base$path"; UseBasicParsing=$true; ErrorAction='Stop' }
    if ($token) { $options.Headers = @{ Authorization="Bearer $token" } }
    if ($null -ne $body) {
        $options.ContentType = 'application/json'
        $options.Body = $body | ConvertTo-Json -Depth 10 -Compress
    }
    try {
        $response = Invoke-WebRequest @options
        $code = [int]$response.StatusCode
    }
    catch {
        if (!$_.Exception.Response) { throw }
        $code = [int]$_.Exception.Response.StatusCode
        if ($code -ne $expected) { throw "$method $path expected $expected, got $code" }
        Write-Host "PASS $method $path -> $code"
        return $null
    }
    if ($code -ne $expected) { throw "$method $path expected $expected, got $code" }
    Write-Host "PASS $method $path -> $code"
    if ($response.Content) { return ($response.Content | ConvertFrom-Json) }
}
function Account {
    $email = 'reconcile-' + [Guid]::NewGuid().ToString('N') + '@example.com'
    $password = 'Test-' + [Guid]::NewGuid().ToString('N') + '!'
    $null = Request POST '/api/auth/register' @{email=$email;displayName='Reconcile Test';password=$password} $null 201
    $login = Request POST '/api/auth/login' @{email=$email;password=$password} $null 200
    return $login.accessToken
}
$first = Account
$second = Account
$payload = @{ title='Task test'; description='Isolated test'; categoryId=1; deadlineUtc=[DateTime]::UtcNow.AddDays(7).ToString('o') }
$task = Request POST '/api/tasks' $payload $first 201
$id = $task.id
if ($task.status -ne 'Created' -or $task.progress -ne 0) { throw 'Unexpected initial task state.' }
$null = Request GET "/api/tasks/$id" $null $null 401
$null = Request GET "/api/tasks/$id" $null $second 404
$null = Request PUT "/api/tasks/$id" $payload $second 404
$null = Request PUT "/api/tasks/$id/status" @{status='Completed'} $second 404
$null = Request DELETE "/api/tasks/$id" $null $second 404
$null = Request PUT "/api/tasks/$id/status" @{status='invalid'} $first 400
$null = Request GET '/api/tasks?page=0' $null $first 400
$null = Request GET '/api/tasks?categoryId=2147483647' $null $first 400
$payload.title = 'Updated task'
$updated = Request PUT "/api/tasks/$id" $payload $first 200
if ($updated.title -ne 'Updated task') { throw 'Title was not updated.' }
$null = Request PUT "/api/tasks/$id/status" @{status='Completed'} $first 204
$done = Request GET "/api/tasks/$id" $null $first 200
if ($done.status -ne 'Completed' -or $done.progress -ne 100 -or !$done.completedAtUtc) { throw 'Completion invariant failed.' }
$null = Request PUT "/api/tasks/$id/status" @{status='Completed'} $first 204
$repeat = Request GET "/api/tasks/$id" $null $first 200
if ($repeat.completedAtUtc -ne $done.completedAtUtc) { throw 'Repeated completion changed the timestamp.' }
$page = Request GET '/api/tasks?status=Completed&categoryId=1&page=1&pageSize=20' $null $first 200
if ($page.totalCount -ne 1 -or $page.items[0].id -ne $id) { throw 'Owner/status/category filter failed.' }
$foreignPage = Request GET '/api/tasks' $null $second 200
if ($foreignPage.totalCount -ne 0) { throw 'Tasks leaked to another account.' }
$null = Request PUT "/api/tasks/$id/status" @{status='Active'} $first 204
$active = Request GET "/api/tasks/$id" $null $first 200
if ($active.completedAtUtc -or $active.progress -ne 0) { throw 'Reopening did not clear completion.' }
$null = Request PUT "/api/tasks/$id/status" @{status='Scheduled'} $first 204
$null = Request PUT "/api/tasks/$id/status" @{status='Created'} $first 204
$payload.deadlineUtc = [DateTime]::UtcNow.AddDays(-1).ToString('o')
$null = Request POST '/api/tasks' $payload $first 400
$null = Request DELETE "/api/tasks/$id" $null $first 204
$null = Request GET "/api/tasks/$id" $null $first 404
Write-Host 'All task CRUD smoke checks passed. Test accounts remain in the isolated database.'
