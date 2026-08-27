[CmdletBinding()]
param(
  [string]$ProjectRoot = '',
  [string]$OutputDirectory = '',
  [string]$FixturePath = '',
  [switch]$IncludeSource
)

$ErrorActionPreference = 'Stop'

if ([string]::IsNullOrWhiteSpace($ProjectRoot)) {
  $ProjectRoot = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
} else {
  $ProjectRoot = [IO.Path]::GetFullPath($ProjectRoot)
}

if ([string]::IsNullOrWhiteSpace($OutputDirectory)) {
  $OutputDirectory = Join-Path $ProjectRoot 'artifacts'
} elseif (-not [IO.Path]::IsPathRooted($OutputDirectory)) {
  $OutputDirectory = Join-Path $ProjectRoot $OutputDirectory
}
$OutputDirectory = [IO.Path]::GetFullPath($OutputDirectory)

function Require-Path {
  param(
    [Parameter(Mandatory)] [string]$Path,
    [Parameter(Mandatory)] [string]$Description
  )

  if (-not (Test-Path -LiteralPath $Path)) {
    throw "$Description not found: $Path"
  }
}

function Copy-DirectoryTree {
  param(
    [Parameter(Mandatory)] [string]$Source,
    [Parameter(Mandatory)] [string]$Destination
  )

  Require-Path -Path $Source -Description 'Release directory'
  New-Item -ItemType Directory -Path $Destination -Force | Out-Null
  $sourceRoot = (Get-Item -LiteralPath $Source).FullName.TrimEnd('\')
  $files = Get-ChildItem -LiteralPath $Source -Recurse -File -Force | Where-Object {
    $_.FullName -notmatch '\\(__pycache__|node_modules|\.git|\.venv|backups|artifacts)(\\|$)' -and
    $_.Name -notin @('.env', 'db.sqlite3', 'db.sqlite3-journal') -and
    $_.Extension -notin @('.pyc', '.pyo')
  }
  foreach ($file in $files) {
    $relativePath = $file.FullName.Substring($sourceRoot.Length).TrimStart('\')
    $destinationPath = Join-Path $Destination $relativePath
    $destinationParent = Split-Path -Parent $destinationPath
    New-Item -ItemType Directory -Path $destinationParent -Force | Out-Null
    Copy-Item -LiteralPath $file.FullName -Destination $destinationPath -Force
  }
}

Require-Path -Path (Join-Path $ProjectRoot 'manage.py') -Description 'manage.py'
Require-Path -Path (Join-Path $ProjectRoot 'requirements.txt') -Description 'requirements.txt'
Require-Path -Path (Join-Path $ProjectRoot 'frontend\dist\index.html') -Description 'Frontend production build'
Require-Path -Path (Join-Path $ProjectRoot 'staticfiles') -Description 'Collected staticfiles'

if ([string]::IsNullOrWhiteSpace($FixturePath)) {
  $fixtureCandidate = Get-ChildItem -LiteralPath (Join-Path $ProjectRoot 'backups') -File -Filter 'site-fixtures-*.json' -ErrorAction SilentlyContinue |
    Sort-Object LastWriteTime -Descending |
    Select-Object -First 1
  if ($null -eq $fixtureCandidate) {
    throw 'No site fixture found. Export one with scripts/export-sqlite-fixtures.ps1 before packaging.'
  }
  $FixturePath = $fixtureCandidate.FullName
} elseif (-not [IO.Path]::IsPathRooted($FixturePath)) {
  $FixturePath = Join-Path $ProjectRoot $FixturePath
}
Require-Path -Path $FixturePath -Description 'Site fixture'

$fixtureText = [System.IO.File]::ReadAllText($FixturePath, [System.Text.Encoding]::UTF8)
$fixtureRecords = @($fixtureText | ConvertFrom-Json)
if ($fixtureRecords.Count -eq 0) {
  throw "Site fixture is empty: $FixturePath"
}
$excludedModels = @(
  'contenttypes.contenttype',
  'auth.permission',
  'auth.group',
  'admin.logentry',
  'sessions.session'
)
$unsafeModels = @($fixtureRecords | Where-Object { $_.model -in $excludedModels })
if ($unsafeModels.Count -gt 0) {
  throw 'Site fixture contains excluded system records. Re-export it with the safe fixture script before packaging.'
}

New-Item -ItemType Directory -Path $OutputDirectory -Force | Out-Null
$timestamp = Get-Date -Format 'yyyyMMdd-HHmmss'
$archivePrefix = if ($IncludeSource) { 'web-building-d-source-release' } else { 'web-building-d-release' }
$archivePath = Join-Path $OutputDirectory "$archivePrefix-$timestamp.zip"
if (Test-Path -LiteralPath $archivePath) {
  throw "Refusing to overwrite release archive: $archivePath"
}
$stagingPath = Join-Path $OutputDirectory ('.staging-' + [guid]::NewGuid().ToString('N'))

try {
  New-Item -ItemType Directory -Path $stagingPath -Force | Out-Null

  foreach ($file in @(
    'manage.py',
    'requirements.txt',
    'web.config.example',
    'frontend\package.json',
    'frontend\package-lock.json'
  )) {
    $source = Join-Path $ProjectRoot $file
    Require-Path -Path $source -Description "Release file '$file'"
    $destination = Join-Path $stagingPath $file
    New-Item -ItemType Directory -Path (Split-Path -Parent $destination) -Force | Out-Null
    Copy-Item -LiteralPath $source -Destination $destination -Force
  }

  $wrapperFiles = @(Get-ChildItem -LiteralPath $ProjectRoot -File -Filter '*.cmd' | Where-Object {
    (Get-Content -LiteralPath $_.FullName -Raw) -match 'scripts\\start-production\.ps1'
  })
  if ($wrapperFiles.Count -lt 1) {
    throw 'Expected at least one production command wrapper in the project root.'
  }
  foreach ($wrapper in $wrapperFiles) {
    Copy-Item -LiteralPath $wrapper.FullName -Destination (Join-Path $stagingPath $wrapper.Name) -Force
  }

  $releaseDirectories = @(
    'config',
    'core',
    'scripts',
    'frontend\dist',
    'staticfiles'
  )
  if ($IncludeSource) {
    $releaseDirectories += @(
      'frontend\src',
      'frontend\public',
      'frontend\scripts',
      'docs'
    )
  } else {
    $releaseDirectories += 'docs\deployment'
  }
  foreach ($directory in $releaseDirectories) {
    Copy-DirectoryTree -Source (Join-Path $ProjectRoot $directory) -Destination (Join-Path $stagingPath $directory)
  }

  if ($IncludeSource) {
    foreach ($sourceFile in @('frontend\index.html', 'frontend\vite.config.js', '.gitignore')) {
      $source = Join-Path $ProjectRoot $sourceFile
      Require-Path -Path $source -Description "Source file '$sourceFile'"
      $destination = Join-Path $stagingPath $sourceFile
      New-Item -ItemType Directory -Path (Split-Path -Parent $destination) -Force | Out-Null
      Copy-Item -LiteralPath $source -Destination $destination -Force
    }

    foreach ($rootFile in @(Get-ChildItem -LiteralPath $ProjectRoot -File -Filter '*.md')) {
      Copy-Item -LiteralPath $rootFile.FullName -Destination (Join-Path $stagingPath $rootFile.Name) -Force
    }
    foreach ($rootFile in @(Get-ChildItem -LiteralPath $ProjectRoot -File -Filter '*.cmd')) {
      Copy-Item -LiteralPath $rootFile.FullName -Destination (Join-Path $stagingPath $rootFile.Name) -Force
    }
  }

  $mediaSource = Join-Path $ProjectRoot 'media'
  $mediaDestination = Join-Path $stagingPath 'media'
  if (Test-Path -LiteralPath $mediaSource) {
    Copy-DirectoryTree -Source $mediaSource -Destination $mediaDestination
  } else {
    New-Item -ItemType Directory -Path $mediaDestination -Force | Out-Null
    Set-Content -LiteralPath (Join-Path $mediaDestination '.keep') -Value '' -NoNewline
  }

  $fixtureDestination = Join-Path $stagingPath 'deployment\fixtures\site-fixtures.json'
  New-Item -ItemType Directory -Path (Split-Path -Parent $fixtureDestination) -Force | Out-Null
  Copy-Item -LiteralPath $FixturePath -Destination $fixtureDestination -Force

  $manifestEntries = @(
    Get-ChildItem -LiteralPath $stagingPath -Recurse -File -Force |
      Sort-Object FullName |
      ForEach-Object {
        $relativePath = $_.FullName.Substring($stagingPath.Length).TrimStart('\')
        [ordered]@{
          path = $relativePath.Replace('\', '/')
          bytes = $_.Length
          sha256 = (Get-FileHash -LiteralPath $_.FullName -Algorithm SHA256).Hash.ToLowerInvariant()
        }
      }
  )
  $manifest = [ordered]@{
    generatedAtUtc = (Get-Date).ToUniversalTime().ToString('o')
    releaseType = if ($IncludeSource) { 'source-and-runtime' } else { 'runtime' }
    fixtureSource = [IO.Path]::GetFileName($FixturePath)
    files = $manifestEntries
  }
  $manifestPath = Join-Path $stagingPath 'release-manifest.json'
  $manifest | ConvertTo-Json -Depth 6 | Set-Content -LiteralPath $manifestPath -Encoding utf8

  Compress-Archive -Path (Join-Path $stagingPath '*') -DestinationPath $archivePath -CompressionLevel Optimal
  Write-Output "Offline release archive created: $archivePath"
  Write-Output "Offline release files: $($manifestEntries.Count)"
}
finally {
  if (Test-Path -LiteralPath $stagingPath) {
    Remove-Item -LiteralPath $stagingPath -Recurse -Force
  }
}
