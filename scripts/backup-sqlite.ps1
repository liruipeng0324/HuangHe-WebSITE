[CmdletBinding()]
param(
  [string]$ProjectRoot = '',
  [string]$OutputDirectory = 'backups',
  [string]$MediaSource = '',
  [string]$MediaOutputDirectory = ''
)

$ErrorActionPreference = 'Stop'
if ([string]::IsNullOrWhiteSpace($ProjectRoot)) {
  $ProjectRoot = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
}
$source = Join-Path $ProjectRoot 'db.sqlite3'
if (-not (Test-Path -LiteralPath $source)) {
  throw "SQLite database not found: $source"
}

$destinationDirectory = if ([IO.Path]::IsPathRooted($OutputDirectory)) {
  $OutputDirectory
} else {
  Join-Path $ProjectRoot $OutputDirectory
}
New-Item -ItemType Directory -Path $destinationDirectory -Force | Out-Null

$stamp = Get-Date -Format 'yyyyMMdd-HHmmss'
$destination = Join-Path $destinationDirectory "db-$stamp.sqlite3"
if (Test-Path -LiteralPath $destination) {
  throw "Refusing to overwrite existing backup: $destination"
}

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
  $mediaDestination = if ([string]::IsNullOrWhiteSpace($MediaOutputDirectory)) {
    Join-Path $destinationDirectory "media-$stamp"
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

Copy-Item -LiteralPath $source -Destination $destination
Write-Output "SQLite backup created: $destination"
if ($null -ne $mediaDestination) {
  Copy-Item -LiteralPath $mediaSourcePath -Destination $mediaDestination -Recurse
  Write-Output "Media backup created: $mediaDestination"
} else {
  Write-Output "Media backup skipped; directory not found: $mediaSourcePath"
}
