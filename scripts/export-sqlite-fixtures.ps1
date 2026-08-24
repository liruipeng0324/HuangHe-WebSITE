[CmdletBinding()]
param(
  [string]$ProjectRoot = '',
  [string]$OutputPath = '',
  [string]$MediaSource = '',
  [string]$MediaOutputDirectory = ''
)

$ErrorActionPreference = 'Stop'
if ([string]::IsNullOrWhiteSpace($ProjectRoot)) {
  $ProjectRoot = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
}
$engine = [Environment]::GetEnvironmentVariable('DJANGO_DB_ENGINE', 'Process')
if (-not [string]::IsNullOrWhiteSpace($engine) -and $engine.Trim().ToLowerInvariant() -ne 'sqlite') {
  throw 'Fixture export must run with DJANGO_DB_ENGINE=sqlite.'
}

$python = Join-Path $ProjectRoot '.venv\Scripts\python.exe'
$manage = Join-Path $ProjectRoot 'manage.py'
if (-not (Test-Path -LiteralPath $python)) { throw "Python runtime not found: $python" }
if (-not (Test-Path -LiteralPath $manage)) { throw "manage.py not found: $manage" }

if ([string]::IsNullOrWhiteSpace($OutputPath)) {
  $OutputPath = Join-Path 'backups' ("site-fixtures-" + (Get-Date -Format 'yyyyMMdd-HHmmss') + '.json')
}
$fixturePath = if ([IO.Path]::IsPathRooted($OutputPath)) { $OutputPath } else { Join-Path $ProjectRoot $OutputPath }
$fixtureDirectory = Split-Path -Parent $fixturePath
New-Item -ItemType Directory -Path $fixtureDirectory -Force | Out-Null
if (Test-Path -LiteralPath $fixturePath) { throw "Refusing to overwrite fixture: $fixturePath" }

$mediaSourceWasExplicit = -not [string]::IsNullOrWhiteSpace($MediaSource)
$mediaSourcePath = if ($mediaSourceWasExplicit -and [IO.Path]::IsPathRooted($MediaSource)) {
  $MediaSource
} elseif ($mediaSourceWasExplicit) {
  Join-Path $ProjectRoot $MediaSource
} else {
  Join-Path $ProjectRoot 'media'
}
$mediaDestination = $null
if (Test-Path -LiteralPath $mediaSourcePath) {
  $mediaItem = Get-Item -LiteralPath $mediaSourcePath
  if (-not $mediaItem.PSIsContainer) {
    throw "Media source must be a directory: $mediaSourcePath"
  }

  $mediaSourcePath = $mediaItem.FullName.TrimEnd('\')
  $fixtureStem = [IO.Path]::GetFileNameWithoutExtension($fixturePath)
  $mediaDestination = if ([string]::IsNullOrWhiteSpace($MediaOutputDirectory)) {
    Join-Path $fixtureDirectory ($fixtureStem + '-media')
  } elseif ([IO.Path]::IsPathRooted($MediaOutputDirectory)) {
    $MediaOutputDirectory
  } else {
    Join-Path $ProjectRoot $MediaOutputDirectory
  }
  $mediaDestination = [IO.Path]::GetFullPath($mediaDestination).TrimEnd('\')
  if (Test-Path -LiteralPath $mediaDestination) {
    throw "Refusing to overwrite existing media destination: $mediaDestination"
  }

  $mediaSourcePrefix = $mediaSourcePath + '\'
  if (
    $mediaDestination.Equals($mediaSourcePath, [StringComparison]::OrdinalIgnoreCase) -or
    $mediaDestination.StartsWith($mediaSourcePrefix, [StringComparison]::OrdinalIgnoreCase)
  ) {
    throw "Media output directory must not be the media source or one of its children: $mediaDestination"
  }
} elseif ($mediaSourceWasExplicit) {
  throw "Media source not found: $mediaSourcePath"
}

try {
  $env:PYTHONIOENCODING = 'utf-8'
  $env:PYTHONUTF8 = '1'
  & $python $manage dumpdata --natural-foreign --natural-primary --exclude contenttypes --exclude auth.permission --exclude auth.user --exclude auth.group --exclude admin.logentry --exclude sessions --indent 2 --output $fixturePath
  if ($LASTEXITCODE -ne 0) { throw 'SQLite fixture export failed.' }
  if ($null -ne $mediaDestination) {
    Copy-Item -LiteralPath $mediaSourcePath -Destination $mediaDestination -Recurse
  }
} catch {
  if (Test-Path -LiteralPath $fixturePath) {
    Remove-Item -LiteralPath $fixturePath -Force
  }
  throw
}
Write-Output "SQLite fixtures exported: $fixturePath"
if ($null -ne $mediaDestination) {
  Write-Output "Media export created: $mediaDestination"
} else {
  Write-Output "Media export skipped; directory not found: $mediaSourcePath"
}
