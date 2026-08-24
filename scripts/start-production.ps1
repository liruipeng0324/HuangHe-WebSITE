[CmdletBinding()]
param(
  [string]$ProjectRoot = '',
  [string]$BindHost = $(if ($env:WAITRESS_HOST) { $env:WAITRESS_HOST } else { '127.0.0.1' }),
  [int]$Port = $(if ($env:WAITRESS_PORT) { [int]$env:WAITRESS_PORT } else { 8000 })
)

$ErrorActionPreference = 'Stop'
if ([string]::IsNullOrWhiteSpace($ProjectRoot)) {
  $ProjectRoot = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
}
$runtimeDirectory = Join-Path $ProjectRoot '.runtime'
$pidPath = Join-Path $runtimeDirectory 'waitress.pid'
$stdoutPath = Join-Path $runtimeDirectory 'waitress.out.log'
$stderrPath = Join-Path $runtimeDirectory 'waitress.err.log'
$python = Join-Path $ProjectRoot '.venv\Scripts\python.exe'

$debug = [Environment]::GetEnvironmentVariable('DJANGO_DEBUG', 'Process')
$safeDebugValues = @('0', 'false', 'no', 'off')
if ([string]::IsNullOrWhiteSpace($debug) -or $safeDebugValues -notcontains $debug.Trim().ToLowerInvariant()) {
  throw 'DJANGO_DEBUG must be explicitly set to 0/false/no/off for production startup.'
}

$secretKey = [Environment]::GetEnvironmentVariable('DJANGO_SECRET_KEY', 'Process')
if ([string]::IsNullOrWhiteSpace($secretKey)) {
  throw 'DJANGO_SECRET_KEY must be set for production startup.'
}
if ($secretKey.Trim().Length -lt 50) {
  throw 'DJANGO_SECRET_KEY must contain at least 50 characters for production startup.'
}

$allowedHosts = [Environment]::GetEnvironmentVariable('DJANGO_ALLOWED_HOSTS', 'Process')
if ([string]::IsNullOrWhiteSpace($allowedHosts)) {
  throw 'DJANGO_ALLOWED_HOSTS must contain at least one host for production startup.'
}

$secureRedirect = [Environment]::GetEnvironmentVariable('DJANGO_SECURE_SSL_REDIRECT', 'Process')
$secureRedirectValues = @('1', 'true', 'yes', 'on')
if ([string]::IsNullOrWhiteSpace($secureRedirect) -or $secureRedirectValues -contains $secureRedirect.Trim().ToLowerInvariant()) {
  $trustedForwardedProto = [Environment]::GetEnvironmentVariable('DJANGO_TRUST_X_FORWARDED_PROTO', 'Process')
  if ([string]::IsNullOrWhiteSpace($trustedForwardedProto) -or $secureRedirectValues -notcontains $trustedForwardedProto.Trim().ToLowerInvariant()) {
    throw 'DJANGO_TRUST_X_FORWARDED_PROTO must be explicitly enabled when DJANGO_SECURE_SSL_REDIRECT=1 and IIS/ARR terminates HTTPS.'
  }
}

$databaseEngine = [Environment]::GetEnvironmentVariable('DJANGO_DB_ENGINE', 'Process')
if ([string]::IsNullOrWhiteSpace($databaseEngine)) {
  throw 'DJANGO_DB_ENGINE must be set for production startup.'
}
if ($databaseEngine.Trim().ToLowerInvariant() -ne 'mysql') {
  throw 'Production startup requires DJANGO_DB_ENGINE=mysql.'
}
if (-not (Test-Path -LiteralPath $python)) { throw "Python runtime not found: $python" }
if (-not (Test-Path -LiteralPath (Join-Path $ProjectRoot 'frontend\dist\index.html'))) {
  throw 'Frontend production build is missing. Run npm.cmd --prefix frontend run build first.'
}

New-Item -ItemType Directory -Path $runtimeDirectory -Force | Out-Null
if (Test-Path -LiteralPath $pidPath) {
  $existingPid = [int](Get-Content -LiteralPath $pidPath -Raw).Trim()
  $existingProcess = Get-Process -Id $existingPid -ErrorAction SilentlyContinue
  if ($null -ne $existingProcess) { throw "Waitress is already running with PID $existingPid." }
  Remove-Item -LiteralPath $pidPath -Force
}

& (Join-Path $PSScriptRoot 'check-mysql.ps1') -ProjectRoot $ProjectRoot
if ($LASTEXITCODE -ne 0) { throw 'MySQL preflight failed.' }

$env:DJANGO_SETTINGS_MODULE = 'config.settings'
$arguments = @('-m', 'waitress', "--listen=$BindHost`:$Port", 'config.wsgi:application')
$process = Start-Process -FilePath $python -ArgumentList $arguments -WorkingDirectory $ProjectRoot -WindowStyle Hidden -RedirectStandardOutput $stdoutPath -RedirectStandardError $stderrPath -PassThru
Set-Content -LiteralPath $pidPath -Value $process.Id -NoNewline
Write-Output "Production Waitress started with PID $($process.Id) on $BindHost`:$Port"
