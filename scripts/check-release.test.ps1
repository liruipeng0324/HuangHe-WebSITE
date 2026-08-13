$ErrorActionPreference = 'Stop'

$scriptPath = Join-Path $PSScriptRoot 'check-release.ps1'

$productionKeys = @(
  'DJANGO_DEBUG',
  'DJANGO_SECRET_KEY',
  'DJANGO_ALLOWED_HOSTS'
)
$savedEnvironment = @{}
foreach ($key in $productionKeys) {
  $savedEnvironment[$key] = [Environment]::GetEnvironmentVariable($key, 'Process')
}

try {
  foreach ($key in $productionKeys) {
    Remove-Item "Env:$key" -ErrorAction SilentlyContinue
  }

  $previousErrorAction = $ErrorActionPreference
  $ErrorActionPreference = 'Continue'
  try {
    $missingOutput = & powershell.exe -NoProfile -ExecutionPolicy Bypass -File $scriptPath -ProbeProductionConfiguration 2>&1
  }
  finally {
    $ErrorActionPreference = $previousErrorAction
  }
  $missingExitCode = $LASTEXITCODE
  $missingOutputText = $missingOutput -join "`n"

  if ($missingExitCode -eq 0) {
    throw "The release runner accepted a missing production environment. Output: $missingOutputText"
  }

  if ($missingOutputText -notmatch 'DJANGO_DEBUG') {
    throw "The release runner did not identify the missing DJANGO_DEBUG setting. Output: $missingOutputText"
  }

  $env:DJANGO_DEBUG = '0'
  $env:DJANGO_SECRET_KEY = 'release-test-secret-key-0123456789-abcdefghijklmnopqrstuvwxyz'
  $env:DJANGO_ALLOWED_HOSTS = 'release.example'
  $validOutput = & powershell.exe -NoProfile -ExecutionPolicy Bypass -File $scriptPath -ProbeProductionConfiguration 2>&1
  $validExitCode = $LASTEXITCODE
  $validOutputText = $validOutput -join "`n"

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

$output = & powershell.exe -NoProfile -ExecutionPolicy Bypass -File $scriptPath -ProbeFailFast 2>&1
$exitCode = $LASTEXITCODE
$outputText = $output -join "`n"

if ($exitCode -eq 0) {
  throw "The release runner did not propagate the intentional child failure. Output: $outputText"
}

if ($outputText -notmatch "failed with exit code 17") {
  throw "The release runner did not report the child exit code. Output: $outputText"
}

Write-Output 'check-release fail-fast probe passed'
