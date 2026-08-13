$ErrorActionPreference = 'Stop'

$scriptPath = Join-Path $PSScriptRoot 'check-release.ps1'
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
