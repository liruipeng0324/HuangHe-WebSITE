[CmdletBinding()]
param(
  [Parameter(Mandatory)] [string]$FixturePath,
  [string]$ProjectRoot = '',
  [string]$MediaSource = '',
  [string]$MediaDestination = '',
  [switch]$AllowTargetReset
)

$ErrorActionPreference = 'Stop'
if ([string]::IsNullOrWhiteSpace($ProjectRoot)) {
  $ProjectRoot = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
}
$engine = [Environment]::GetEnvironmentVariable('DJANGO_DB_ENGINE', 'Process')
if ([string]::IsNullOrWhiteSpace($engine) -or $engine.Trim().ToLowerInvariant() -ne 'mysql') {
  throw 'Fixture import requires DJANGO_DB_ENGINE=mysql.'
}
if (-not $AllowTargetReset) {
  throw 'Fixture import requires -AllowTargetReset because it flushes the target database before loading a full snapshot.'
}
foreach ($name in @('DJANGO_DB_NAME', 'DJANGO_DB_USER', 'DJANGO_DB_PASSWORD', 'DJANGO_DB_HOST')) {
  if ([string]::IsNullOrWhiteSpace([Environment]::GetEnvironmentVariable($name, 'Process'))) {
    throw "$name must be set before importing MySQL fixtures."
  }
}

$fixture = (Resolve-Path -LiteralPath $FixturePath -ErrorAction Stop).Path
$fixtureDirectory = Split-Path -Parent $fixture
$mediaSourceWasExplicit = -not [string]::IsNullOrWhiteSpace($MediaSource)
$mediaSourcePath = if ($mediaSourceWasExplicit -and [IO.Path]::IsPathRooted($MediaSource)) {
  $MediaSource
} elseif ($mediaSourceWasExplicit) {
  Join-Path $ProjectRoot $MediaSource
} else {
  Join-Path $fixtureDirectory (([IO.Path]::GetFileNameWithoutExtension($fixture)) + '-media')
}
$mediaDestinationPath = if ([string]::IsNullOrWhiteSpace($MediaDestination)) {
  Join-Path $ProjectRoot 'media'
} elseif ([IO.Path]::IsPathRooted($MediaDestination)) {
  $MediaDestination
} else {
  Join-Path $ProjectRoot $MediaDestination
}
$mediaAvailable = $false
if (Test-Path -LiteralPath $mediaSourcePath) {
  $mediaItem = Get-Item -LiteralPath $mediaSourcePath
  if (-not $mediaItem.PSIsContainer) {
    throw "Media source must be a directory: $mediaSourcePath"
  }

  $mediaSourcePath = $mediaItem.FullName.TrimEnd('\')
  $mediaDestinationPath = [IO.Path]::GetFullPath($mediaDestinationPath).TrimEnd('\')
  if (Test-Path -LiteralPath $mediaDestinationPath) {
    throw "Refusing to overwrite existing media destination: $mediaDestinationPath"
  }

  $mediaSourcePrefix = $mediaSourcePath + '\'
  if (
    $mediaDestinationPath.Equals($mediaSourcePath, [StringComparison]::OrdinalIgnoreCase) -or
    $mediaDestinationPath.StartsWith($mediaSourcePrefix, [StringComparison]::OrdinalIgnoreCase)
  ) {
    throw "Media destination must not be the media source or one of its children: $mediaDestinationPath"
  }
  $mediaAvailable = $true
} elseif ($mediaSourceWasExplicit) {
  throw "Media source not found: $mediaSourcePath"
}

$python = Join-Path $ProjectRoot '.venv\Scripts\python.exe'
$manage = Join-Path $ProjectRoot 'manage.py'
if (-not (Test-Path -LiteralPath $python)) { throw "Python runtime not found: $python" }

& $python $manage migrate --noinput
if ($LASTEXITCODE -ne 0) { throw 'MySQL migrations failed; fixtures were not imported.' }

& $python $manage flush --noinput
if ($LASTEXITCODE -ne 0) { throw 'MySQL target reset failed; fixtures were not imported.' }

& $python $manage loaddata $fixture
if ($LASTEXITCODE -ne 0) { throw 'MySQL fixture import failed.' }
if ($mediaAvailable) {
  Copy-Item -LiteralPath $mediaSourcePath -Destination $mediaDestinationPath -Recurse
  Write-Output "Media imported: $mediaDestinationPath"
} else {
  Write-Output "Media import skipped; batch directory not found: $mediaSourcePath"
}
Write-Output "MySQL fixtures imported: $fixture"
