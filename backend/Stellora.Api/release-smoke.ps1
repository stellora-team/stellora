param([string]$BaseUrl = "http://localhost:5080")
$ErrorActionPreference = 'Stop'
if (([uri]$BaseUrl).Host -notin @('localhost','127.0.0.1','::1')) { throw 'Use an isolated local test database only.' }
function Assert($Condition, $Message) { if (-not $Condition) { throw $Message } }
function CallApi($Method, $Path, $Body = $null, $Headers = @{}) {
    $args = @{ Method = $Method; Uri = "$BaseUrl$Path"; Headers = $Headers; ContentType = 'application/json' }
    if ($null -ne $Body) { $args.Body = ($Body | ConvertTo-Json -Compress) }
    Invoke-RestMethod @args
}
$email = "smoke-$([guid]::NewGuid().ToString('N'))@example.com"
$password = "Smoke-$([guid]::NewGuid().ToString('N'))"
CallApi POST '/api/auth/register' @{ email = $email; displayName = 'Smoke Test'; password = $password } | Out-Null
$login = CallApi POST '/api/auth/login' @{ email = $email; password = $password }
$headers = @{ Authorization = "Bearer $($login.accessToken)" }
$cosmos = CallApi GET '/api/cosmos' $null $headers
Assert ($cosmos.categories.Count -eq 9) 'Expected nine categories'
Assert ($cosmos.totalConstellations -eq 9) 'Expected nine constellations'
foreach ($category in $cosmos.categories) {
    Assert ($category.constellations.Count -eq 1) 'Expected one constellation per category'
    $star = $category.constellations[0]
    Assert ($star.starCount -eq 30 -and $star.requiredPoints -eq 150) 'Incorrect star or point count'
    Assert ($star.starCoordinates.Count -eq 30) 'Incorrect coordinate count'
    foreach ($edge in $star.starLines) {
        Assert ($edge.Count -eq 2 -and $edge[0] -ge 0 -and $edge[1] -ge 0 -and $edge[0] -lt 30 -and $edge[1] -lt 30) 'Invalid edge'
    }
}
$task = CallApi POST '/api/tasks' @{ title = 'Smoke Test'; categoryId = 8 } $headers
try {
    CallApi PUT "/api/tasks/$($task.id)/status" @{ status = 'Completed' } $headers | Out-Null
    $cosmos = CallApi GET '/api/cosmos' $null $headers
    $home = $cosmos.categories | Where-Object categoryId -eq 8
    Assert ($home.points -eq 10 -and $home.constellations[0].unlockedStars -eq 2) 'Expected 10 points and 2 unlocked stars'
    CallApi PUT "/api/tasks/$($task.id)/status" @{ status = 'Completed' } $headers | Out-Null
    $cosmos = CallApi GET '/api/cosmos' $null $headers
    Assert (($cosmos.categories | Where-Object categoryId -eq 8).points -eq 10) 'Duplicate reward'
    CallApi PUT "/api/tasks/$($task.id)/status" @{ status = 'Active' } $headers | Out-Null
    $cosmos = CallApi GET '/api/cosmos' $null $headers
    Assert (($cosmos.categories | Where-Object categoryId -eq 8).points -eq 0) 'Reward was not revoked'
} finally { CallApi DELETE "/api/tasks/$($task.id)" $null $headers | Out-Null }
$rejected = $false
try {
    CallApi POST '/api/auth/reset-password' @{ email = $email; token = ('0' * 64); newPassword = $password } | Out-Null
} catch {
    if ([int]$_.Exception.Response.StatusCode -eq 400) { $rejected = $true } else { throw }
}
Assert $rejected 'Invalid recovery token was not rejected'
CallApi POST '/api/auth/logout' $null $headers | Out-Null
Write-Host 'PASS: categories, constellation geometry, task reward, duplicate prevention, revocation, invalid recovery token'
