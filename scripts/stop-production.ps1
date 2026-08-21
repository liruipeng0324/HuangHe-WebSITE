[CmdletBinding()]
param(
  [string]$ProjectRoot = ''
)

$ErrorActionPreference = 'Stop'
if ([string]::IsNullOrWhiteSpace($ProjectRoot)) {
  $ProjectRoot = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
}
$pidPath = Join-Path $ProjectRoot '.runtime\waitress.pid'
if (-not (Test-Path -LiteralPath $pidPath)) {
  Write-Output 'Production Waitress is not running.'
  exit 0
}

$pid = [int](Get-Content -LiteralPath $pidPath -Raw).Trim()
$process = Get-CimInstance Win32_Process -Filter "ProcessId=$pid" -ErrorAction SilentlyContinue
if ($null -eq $process) {
  Remove-Item -LiteralPath $pidPath -Force
  Write-Output 'Removed stale Waitress PID file.'
  exit 0
}
if ($process.CommandLine -notmatch 'waitress') {
  throw "PID $pid is not a Waitress process; refusing to stop it."
}

Stop-Process -Id $pid
Remove-Item -LiteralPath $pidPath -Force
Write-Output "Production Waitress stopped: PID $pid"
