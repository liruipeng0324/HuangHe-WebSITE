[CmdletBinding()]
param(
  [switch]$ProbeFailFast
)

$ErrorActionPreference = 'Stop'

function Invoke-ReleaseStep {
  param(
    [Parameter(Mandatory)] [string]$Name,
    [Parameter(Mandatory)] [scriptblock]$Command
  )

  Write-Host "[release] $Name"
  & $Command
  if ($LASTEXITCODE -ne 0) {
    $exitCode = $LASTEXITCODE
    Write-Host "Release step '$Name' failed with exit code $exitCode."
    exit $exitCode
  }
}

if ($ProbeFailFast) {
  Invoke-ReleaseStep -Name 'fail-fast probe' -Command { & powershell.exe -NoProfile -Command 'exit 17' }
  exit 0
}

$projectRoot = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$python = (Resolve-Path (Join-Path $projectRoot '.venv\Scripts\python.exe')).Path
$manage = Join-Path $projectRoot 'manage.py'
$frontend = Join-Path $projectRoot 'frontend'

Invoke-ReleaseStep -Name 'frontend tests' -Command { & npm.cmd --prefix $frontend run test }
Invoke-ReleaseStep -Name 'frontend production build' -Command { & npm.cmd --prefix $frontend run build }
Invoke-ReleaseStep -Name 'Django system check' -Command { & $python $manage check }
Invoke-ReleaseStep -Name 'Django deployment check' -Command { & $python $manage check --deploy }
Invoke-ReleaseStep -Name 'Django test suite' -Command { & $python $manage test }
Invoke-ReleaseStep -Name 'migration drift check' -Command { & $python $manage makemigrations --check --dry-run }
Invoke-ReleaseStep -Name 'static collection dry run' -Command { & $python $manage collectstatic --noinput --dry-run }

Write-Host '[release] all release checks passed'
