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

foreach ($name in @('DJANGO_DB_NAME', 'DJANGO_DB_USER', 'DJANGO_DB_PASSWORD', 'DJANGO_DB_HOST', 'DJANGO_DB_PORT')) {
  [void](Get-RequiredEnvironmentValue $name)
}
if ((Get-RequiredEnvironmentValue 'DJANGO_DB_PORT') -ne '3306') {
  throw 'DJANGO_DB_PORT must be 3306 for the release database.'
}

$python = Join-Path $ProjectRoot '.venv\Scripts\python.exe'
if (-not (Test-Path -LiteralPath $python)) {
  throw "Python runtime not found: $python"
}

$env:DJANGO_SETTINGS_MODULE = 'config.settings'
$probe = @'
import django
django.setup()
from django.db import connection
connection.ensure_connection()
print('ENGINE=' + connection.vendor)
print('NAME=' + str(connection.settings_dict.get('NAME', '')))
print('HOST=' + str(connection.settings_dict.get('HOST', '')))
print('PORT=' + str(connection.settings_dict.get('PORT', '')))
'@
$output = @(& $python -c $probe 2>&1)
if ($LASTEXITCODE -ne 0) {
  throw "MySQL connection check failed. Driver output: $($output -join "`n")"
}

$lines = @($output | ForEach-Object { $_.ToString().Trim() })
$expected = @(
  'ENGINE=mysql',
  ('NAME=' + (Get-RequiredEnvironmentValue 'DJANGO_DB_NAME')),
  ('HOST=' + (Get-RequiredEnvironmentValue 'DJANGO_DB_HOST')),
  'PORT=3306'
)
foreach ($line in $expected) {
  if ($lines -notcontains $line) {
    throw "MySQL connection identity check failed for '$line'."
  }
  Write-Output $line
}

Write-Output 'MySQL connection check passed'
