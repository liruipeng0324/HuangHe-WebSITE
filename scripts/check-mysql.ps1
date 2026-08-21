[CmdletBinding()]
param(
  [string]$ProjectRoot = ''
)

$ErrorActionPreference = 'Stop'
if ([string]::IsNullOrWhiteSpace($ProjectRoot)) {
  $ProjectRoot = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
}

function Get-RequiredEnvironmentValue {
  param([Parameter(Mandatory)] [string]$Name)

  $value = [Environment]::GetEnvironmentVariable($Name, 'Process')
  if ([string]::IsNullOrWhiteSpace($value)) {
    throw "$Name must be set for a MySQL connection check."
  }
  return $value.Trim()
}

$debug = Get-RequiredEnvironmentValue 'DJANGO_DEBUG'
if (@('0', 'false', 'no', 'off') -notcontains $debug.ToLowerInvariant()) {
  throw 'DJANGO_DEBUG must be disabled for a production MySQL connection check.'
}

$engine = Get-RequiredEnvironmentValue 'DJANGO_DB_ENGINE'
if ($engine.ToLowerInvariant() -ne 'mysql') {
  throw 'DJANGO_DB_ENGINE must be mysql for this check.'
}

foreach ($name in @('DJANGO_DB_NAME', 'DJANGO_DB_USER', 'DJANGO_DB_PASSWORD', 'DJANGO_DB_HOST')) {
  [void](Get-RequiredEnvironmentValue $name)
}

$python = Join-Path $ProjectRoot '.venv\Scripts\python.exe'
if (-not (Test-Path -LiteralPath $python)) {
  throw "Python runtime not found: $python"
}

$env:DJANGO_SETTINGS_MODULE = 'config.settings'
$probe = 'import django; django.setup(); from django.db import connection; connection.ensure_connection(); print(connection.vendor)'
$output = & $python -c $probe
if ($LASTEXITCODE -ne 0 -or ($output -join "`n").Trim() -ne 'mysql') {
  throw "MySQL connection check failed. Driver output: $($output -join "`n")"
}

Write-Output 'MySQL connection check passed'
