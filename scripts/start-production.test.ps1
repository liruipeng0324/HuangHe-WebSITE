$ErrorActionPreference = 'Stop'

$projectRoot = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$scriptPath = Join-Path $PSScriptRoot 'start-production.ps1'
$keys = @(
  'DJANGO_DEBUG',
  'DJANGO_SECRET_KEY',
  'DJANGO_ALLOWED_HOSTS',
  'DJANGO_DB_ENGINE',
  'DJANGO_DB_NAME',
  'DJANGO_DB_USER',
  'DJANGO_DB_PASSWORD',
  'DJANGO_DB_HOST',
  'DJANGO_DB_PORT',
  'DJANGO_SECURE_SSL_REDIRECT',
  'DJANGO_TRUST_X_FORWARDED_PROTO'
)
$saved = @{}
foreach ($key in $keys) {
  $saved[$key] = [Environment]::GetEnvironmentVariable($key, 'Process')
}

function Invoke-PowerShellProbe {
  param(
    [Parameter(Mandatory)] [string]$Path,
    [Parameter(Mandatory)] [string[]]$Arguments
  )

  $previousErrorAction = $ErrorActionPreference
  $ErrorActionPreference = 'Continue'
  try {
    $output = & powershell.exe -NoProfile -ExecutionPolicy Bypass -File $Path @Arguments 2>&1
    $exitCode = $LASTEXITCODE
  }
  finally {
    $ErrorActionPreference = $previousErrorAction
  }
  [pscustomobject]@{
    ExitCode = $exitCode
    Output = $output -join "`n"
  }
}

try {
  $env:DJANGO_DEBUG = '0'
  $env:DJANGO_SECRET_KEY = 'release-audit-secret-key-0123456789-abcdefghijklmnopqrstuvwxyz'
  $env:DJANGO_ALLOWED_HOSTS = 'release.example'
  $env:DJANGO_DB_ENGINE = 'mysql'
  $env:DJANGO_DB_NAME = 'release_audit'
  $env:DJANGO_DB_USER = 'release_audit'
  $env:DJANGO_DB_PASSWORD = 'not-a-real-password'
  $env:DJANGO_DB_HOST = '127.0.0.1'
  $env:DJANGO_DB_PORT = '3306'
  $env:DJANGO_SECURE_SSL_REDIRECT = '1'
  Remove-Item Env:DJANGO_TRUST_X_FORWARDED_PROTO -ErrorAction SilentlyContinue

  $probe = Invoke-PowerShellProbe -Path $scriptPath -Arguments @('-ProjectRoot', $projectRoot)
  $exitCode = $probe.ExitCode
  $outputText = $probe.Output

  if ($exitCode -eq 0) {
    throw 'Production startup accepted HTTPS redirect without an explicit trusted proxy setting.'
  }
  if ($outputText -notmatch 'DJANGO_TRUST_X_FORWARDED_PROTO') {
    throw "Production startup did not fail closed on missing proxy trust setting. Output: $outputText"
  }
}
finally {
  foreach ($key in $keys) {
    if ($null -eq $saved[$key]) {
      [Environment]::SetEnvironmentVariable($key, $null, 'Process')
    } else {
      [Environment]::SetEnvironmentVariable($key, $saved[$key], 'Process')
    }
  }
}

Write-Output 'start-production proxy trust contract passed'
exit 0
