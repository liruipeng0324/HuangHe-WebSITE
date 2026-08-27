$ErrorActionPreference = 'Stop'

$scriptPath = Join-Path $PSScriptRoot 'check-release.ps1'

$productionKeys = @(
  'DJANGO_DEBUG',
  'DJANGO_SECRET_KEY',
  'DJANGO_ALLOWED_HOSTS',
  'DJANGO_CSRF_TRUSTED_ORIGINS',
  'DJANGO_SECURE_SSL_REDIRECT',
  'DJANGO_TRUST_X_FORWARDED_PROTO',
  'DJANGO_DB_ENGINE',
  'DJANGO_DB_NAME',
  'DJANGO_DB_USER',
  'DJANGO_DB_PASSWORD',
  'DJANGO_DB_HOST',
  'DJANGO_DB_PORT'
)
$savedEnvironment = @{}
foreach ($key in $productionKeys) {
  $savedEnvironment[$key] = [Environment]::GetEnvironmentVariable($key, 'Process')
}

function Invoke-PowerShellProbe {
  param(
    [Parameter(Mandatory)] [string[]]$Arguments
  )

  $previousErrorAction = $ErrorActionPreference
  $ErrorActionPreference = 'Continue'
  try {
    $output = & powershell.exe -NoProfile -ExecutionPolicy Bypass -File $scriptPath @Arguments 2>&1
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
  foreach ($key in $productionKeys) {
    Remove-Item "Env:$key" -ErrorAction SilentlyContinue
  }

  $missingProbe = Invoke-PowerShellProbe -Arguments @('-ProbeProductionConfiguration')
  $missingExitCode = $missingProbe.ExitCode
  $missingOutputText = $missingProbe.Output

  if ($missingExitCode -eq 0) {
    throw "The release runner accepted a missing production environment. Output: $missingOutputText"
  }

  if ($missingOutputText -notmatch 'DJANGO_DEBUG') {
    throw "The release runner did not identify the missing DJANGO_DEBUG setting. Output: $missingOutputText"
  }

  $env:DJANGO_DEBUG = '0'
  $env:DJANGO_SECRET_KEY = 'release-test-secret-key-0123456789-abcdefghijklmnopqrstuvwxyz'
  $env:DJANGO_ALLOWED_HOSTS = 'release.example'
  $env:DJANGO_CSRF_TRUSTED_ORIGINS = 'https://release.example'
  $env:DJANGO_SECURE_SSL_REDIRECT = '1'
  $env:DJANGO_DB_ENGINE = 'mysql'
  $env:DJANGO_DB_NAME = 'huanghe_release'
  $env:DJANGO_DB_USER = 'huanghe_app'
  $env:DJANGO_DB_PASSWORD = 'not-a-real-password'
  $env:DJANGO_DB_HOST = '127.0.0.1'
  $env:DJANGO_DB_PORT = '3306'
  Remove-Item Env:DJANGO_TRUST_X_FORWARDED_PROTO -ErrorAction SilentlyContinue
  $missingProxyProbe = Invoke-PowerShellProbe -Arguments @('-ProbeProductionConfiguration')
  $missingProxyExitCode = $missingProxyProbe.ExitCode
  $missingProxyOutputText = $missingProxyProbe.Output

  if ($missingProxyExitCode -eq 0) {
    throw "The release runner accepted HTTPS redirect without trusted proxy configuration. Output: $missingProxyOutputText"
  }
  if ($missingProxyOutputText -notmatch 'DJANGO_TRUST_X_FORWARDED_PROTO') {
    throw "The release runner did not identify the missing proxy trust setting. Output: $missingProxyOutputText"
  }

  $env:DJANGO_TRUST_X_FORWARDED_PROTO = '1'
  $validProbe = Invoke-PowerShellProbe -Arguments @('-ProbeProductionConfiguration')
  $validExitCode = $validProbe.ExitCode
  $validOutputText = $validProbe.Output

  if ($validExitCode -ne 0) {
    throw "The release runner rejected a valid production environment. Output: $validOutputText"
  }

  if ($validOutputText -notmatch 'production environment verified') {
    throw "The release runner did not report production environment verification. Output: $validOutputText"
  }
}
finally {
  foreach ($key in $productionKeys) {
    $value = $savedEnvironment[$key]
    if ($null -eq $value) {
      Remove-Item "Env:$key" -ErrorAction SilentlyContinue
    } else {
      Set-Item "Env:$key" $value
    }
  }
}

$failFastProbe = Invoke-PowerShellProbe -Arguments @('-ProbeFailFast')
$exitCode = $failFastProbe.ExitCode
$outputText = $failFastProbe.Output

if ($exitCode -eq 0) {
  throw "The release runner did not propagate the intentional child failure. Output: $outputText"
}

if ($outputText -notmatch "failed with exit code 17") {
  throw "The release runner did not report the child exit code. Output: $outputText"
}

Write-Output 'check-release fail-fast probe passed'
exit 0
