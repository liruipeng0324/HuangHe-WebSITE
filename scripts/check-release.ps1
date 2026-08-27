[CmdletBinding()]
param(
  [switch]$ProbeFailFast,
  [switch]$ProbeProductionConfiguration
)

$ErrorActionPreference = 'Stop'

function Invoke-ReleaseStep {
  param(
    [Parameter(Mandatory)] [string]$Name,
    [Parameter(Mandatory)] [scriptblock]$Command,
    [hashtable]$EnvironmentOverrides = @{}
  )

  Write-Host "[release] $Name"
  $previousEnvironment = @{}
  foreach ($key in $EnvironmentOverrides.Keys) {
    $previousEnvironment[$key] = [Environment]::GetEnvironmentVariable($key, 'Process')
    [Environment]::SetEnvironmentVariable($key, [string]$EnvironmentOverrides[$key], 'Process')
  }

  try {
    & $Command
    $stepExitCode = $LASTEXITCODE
  }
  finally {
    foreach ($key in $EnvironmentOverrides.Keys) {
      $previousValue = $previousEnvironment[$key]
      if ($null -eq $previousValue) {
        [Environment]::SetEnvironmentVariable($key, $null, 'Process')
      } else {
        [Environment]::SetEnvironmentVariable($key, $previousValue, 'Process')
      }
    }
  }

  if ($stepExitCode -ne 0) {
    $exitCode = $stepExitCode
    Write-Host "Release step '$Name' failed with exit code $exitCode."
    exit $exitCode
  }
}

function Assert-ProductionEnvironment {
  $debug = [Environment]::GetEnvironmentVariable('DJANGO_DEBUG', 'Process')
  $safeDebugValues = @('0', 'false', 'no', 'off')
  if ([string]::IsNullOrWhiteSpace($debug) -or $safeDebugValues -notcontains $debug.Trim().ToLowerInvariant()) {
    throw "DJANGO_DEBUG must be explicitly set to 0/false/no/off for a release."
  }

  $secretKey = [Environment]::GetEnvironmentVariable('DJANGO_SECRET_KEY', 'Process')
  if ([string]::IsNullOrWhiteSpace($secretKey)) {
    throw 'DJANGO_SECRET_KEY must be set for a release.'
  }
  if ($secretKey.Trim().Length -lt 50) {
    throw 'DJANGO_SECRET_KEY must contain at least 50 characters for a release.'
  }

  $allowedHosts = [Environment]::GetEnvironmentVariable('DJANGO_ALLOWED_HOSTS', 'Process')
  if ([string]::IsNullOrWhiteSpace($allowedHosts)) {
    throw 'DJANGO_ALLOWED_HOSTS must contain at least one host for a release.'
  }

  $csrfTrustedOrigins = [Environment]::GetEnvironmentVariable('DJANGO_CSRF_TRUSTED_ORIGINS', 'Process')
  if ([string]::IsNullOrWhiteSpace($csrfTrustedOrigins)) {
    throw 'DJANGO_CSRF_TRUSTED_ORIGINS must contain at least one HTTP/HTTPS origin for a release.'
  }

  $databaseEngine = [Environment]::GetEnvironmentVariable('DJANGO_DB_ENGINE', 'Process')
  if ([string]::IsNullOrWhiteSpace($databaseEngine) -or $databaseEngine.Trim().ToLowerInvariant() -ne 'mysql') {
    throw 'DJANGO_DB_ENGINE must be mysql for a release.'
  }
  foreach ($name in @('DJANGO_DB_NAME', 'DJANGO_DB_USER', 'DJANGO_DB_PASSWORD', 'DJANGO_DB_HOST', 'DJANGO_DB_PORT')) {
    $value = [Environment]::GetEnvironmentVariable($name, 'Process')
    if ([string]::IsNullOrWhiteSpace($value)) {
      throw "$name must be set for a release."
    }
  }
  if ([Environment]::GetEnvironmentVariable('DJANGO_DB_PORT', 'Process').Trim() -ne '3306') {
    throw 'DJANGO_DB_PORT must be 3306 for a release.'
  }

  $secureRedirect = [Environment]::GetEnvironmentVariable('DJANGO_SECURE_SSL_REDIRECT', 'Process')
  $secureRedirectValues = @('1', 'true', 'yes', 'on')
  if ([string]::IsNullOrWhiteSpace($secureRedirect) -or $secureRedirectValues -contains $secureRedirect.Trim().ToLowerInvariant()) {
    $trustedForwardedProto = [Environment]::GetEnvironmentVariable('DJANGO_TRUST_X_FORWARDED_PROTO', 'Process')
    if ([string]::IsNullOrWhiteSpace($trustedForwardedProto) -or $secureRedirectValues -notcontains $trustedForwardedProto.Trim().ToLowerInvariant()) {
      throw 'DJANGO_TRUST_X_FORWARDED_PROTO must be explicitly enabled when DJANGO_SECURE_SSL_REDIRECT=1 and IIS/ARR terminates HTTPS.'
    }
  }
}

if ($ProbeFailFast) {
  Invoke-ReleaseStep -Name 'fail-fast probe' -Command { & powershell.exe -NoProfile -Command 'exit 17' }
  exit 0
}

if ($ProbeProductionConfiguration) {
  Assert-ProductionEnvironment
  Write-Host '[release] production environment verified'
  exit 0
}

Assert-ProductionEnvironment

$projectRoot = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$python = (Resolve-Path (Join-Path $projectRoot '.venv\Scripts\python.exe')).Path
$manage = Join-Path $projectRoot 'manage.py'
$frontend = Join-Path $projectRoot 'frontend'

Invoke-ReleaseStep -Name 'frontend tests' -Command { & npm.cmd --prefix $frontend run test }
Invoke-ReleaseStep -Name 'frontend production build' -Command { & npm.cmd --prefix $frontend run build }
Invoke-ReleaseStep -Name 'Django system check' -Command { & $python $manage check }
Invoke-ReleaseStep -Name 'Django deployment check' -Command { & $python $manage check --deploy }
$releaseDatabaseEngine = $env:DJANGO_DB_ENGINE
if ([string]::IsNullOrWhiteSpace($releaseDatabaseEngine)) {
  $releaseDatabaseEngine = 'sqlite'
}
if ($releaseDatabaseEngine.Trim().ToLowerInvariant() -eq 'mysql') {
  Invoke-ReleaseStep -Name 'MySQL connectivity' -Command { & (Join-Path $PSScriptRoot 'check-mysql.ps1') -ProjectRoot $projectRoot }
}
Invoke-ReleaseStep -Name 'Django test suite' -EnvironmentOverrides @{ DJANGO_SECURE_SSL_REDIRECT = '0' } -Command { & $python $manage test }
Invoke-ReleaseStep -Name 'migration drift check' -Command { & $python $manage makemigrations --check --dry-run }
Invoke-ReleaseStep -Name 'static collection dry run' -Command { & $python $manage collectstatic --noinput --dry-run }

Write-Host '[release] all release checks passed'
