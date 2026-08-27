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
$ProjectRoot = [IO.Path]::GetFullPath($ProjectRoot)
$engine = [Environment]::GetEnvironmentVariable('DJANGO_DB_ENGINE', 'Process')
if (-not [string]::IsNullOrWhiteSpace($engine) -and $engine.Trim().ToLowerInvariant() -ne 'sqlite') {
  throw 'Fixture export must run with DJANGO_DB_ENGINE=sqlite.'
}

$python = Join-Path $ProjectRoot '.venv\Scripts\python.exe'
$manage = Join-Path $ProjectRoot 'manage.py'
if (-not (Test-Path -LiteralPath $python)) { throw "Python runtime not found: $python" }
if (-not (Test-Path -LiteralPath $manage)) { throw "manage.py not found: $manage" }
$validator = Join-Path $PSScriptRoot 'release-fixture.py'
if (-not (Test-Path -LiteralPath $validator -PathType Leaf)) { throw "Release fixture validator not found: $validator" }

if ([string]::IsNullOrWhiteSpace($OutputPath)) {
  $OutputPath = Join-Path (Join-Path $ProjectRoot 'backups') ("site-fixtures-" + (Get-Date -Format 'yyyyMMdd-HHmmss') + '.json')
}
$fixturePath = if ([IO.Path]::IsPathRooted($OutputPath)) { $OutputPath } else { Join-Path $ProjectRoot $OutputPath }
$fixturePath = [IO.Path]::GetFullPath($fixturePath)
$fixtureDirectory = Split-Path -Parent $fixturePath
New-Item -ItemType Directory -Path $fixtureDirectory -Force | Out-Null
if (Test-Path -LiteralPath $fixturePath) { throw "Refusing to overwrite fixture: $fixturePath" }
$rawFixturePath = Join-Path $fixtureDirectory ('.' + [IO.Path]::GetFileName($fixturePath) + '.raw-' + [guid]::NewGuid().ToString('N') + '.json')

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
  $savedEnvironment = @{}
  foreach ($name in @('DJANGO_DB_ENGINE', 'DJANGO_SETTINGS_MODULE', 'PYTHONIOENCODING', 'PYTHONUTF8')) {
    $savedEnvironment[$name] = [Environment]::GetEnvironmentVariable($name, 'Process')
  }
  [Environment]::SetEnvironmentVariable('DJANGO_DB_ENGINE', 'sqlite', 'Process')
  [Environment]::SetEnvironmentVariable('DJANGO_SETTINGS_MODULE', 'config.settings', 'Process')
  $env:PYTHONIOENCODING = 'utf-8'
  $env:PYTHONUTF8 = '1'
  & $python $manage dumpdata core auth.user --indent 2 --output $rawFixturePath
  if ($LASTEXITCODE -ne 0) { throw 'SQLite fixture export failed.' }
  $validatorArguments = @(
    $validator,
    'sanitize',
    $rawFixturePath,
    '--output',
    $fixturePath,
    '--project-root',
    $ProjectRoot
  )
  if (Test-Path -LiteralPath $mediaSourcePath -PathType Container) {
    $validatorArguments += @('--media-root', $mediaSourcePath)
  }
  & $python @validatorArguments
  if ($LASTEXITCODE -ne 0) { throw 'Release fixture sanitization or validation failed.' }
  if ($null -ne $mediaDestination) {
    Copy-Item -LiteralPath $mediaSourcePath -Destination $mediaDestination -Recurse
  }
} catch {
  if (Test-Path -LiteralPath $fixturePath) {
    Remove-Item -LiteralPath $fixturePath -Force
  }
  if (Test-Path -LiteralPath $rawFixturePath) {
    Remove-Item -LiteralPath $rawFixturePath -Force
  }
  throw
} finally {
  if ($null -ne $savedEnvironment) {
    foreach ($name in $savedEnvironment.Keys) {
      $value = $savedEnvironment[$name]
      if ($null -eq $value) {
        [Environment]::SetEnvironmentVariable($name, $null, 'Process')
      } else {
        [Environment]::SetEnvironmentVariable($name, $value, 'Process')
      }
    }
  }
}
Write-Output "SQLite fixtures exported: $fixturePath"
if ($null -ne $mediaDestination) {
  Write-Output "Media export created: $mediaDestination"
} else {
  Write-Output "Media export skipped; directory not found: $mediaSourcePath"
}
