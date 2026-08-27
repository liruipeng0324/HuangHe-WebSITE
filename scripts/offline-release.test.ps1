$ErrorActionPreference = 'Stop'

$projectRoot = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$scriptPath = Join-Path $PSScriptRoot 'package-offline-release.ps1'
if (-not (Test-Path -LiteralPath $scriptPath)) {
  throw "Offline release package script is missing: $scriptPath"
}

$probeRoot = Join-Path $projectRoot ('.offline-release-probe-' + [guid]::NewGuid().ToString('N'))
$outputDirectory = Join-Path $probeRoot 'output'
$fixturePath = Get-ChildItem -LiteralPath (Join-Path $projectRoot 'backups') -File -Filter 'site-fixtures-*.json' |
  Sort-Object LastWriteTime -Descending |
  Select-Object -First 1 -ExpandProperty FullName
if ([string]::IsNullOrWhiteSpace($fixturePath)) {
  throw 'Offline release fixture is missing.'
}

try {
  New-Item -ItemType Directory -Path $outputDirectory -Force | Out-Null
  $output = & powershell.exe -NoProfile -ExecutionPolicy Bypass -File $scriptPath `
    -ProjectRoot $projectRoot `
    -OutputDirectory $outputDirectory `
    -FixturePath $fixturePath 2>&1
  if ($LASTEXITCODE -ne 0) {
    throw "Offline release package failed: $($output -join "`n")"
  }

  $archive = Get-ChildItem -LiteralPath $outputDirectory -File -Filter '*.zip'
  if ($archive.Count -ne 1) {
    throw "Expected exactly one offline release archive, found $($archive.Count)."
  }

  $expanded = Join-Path $probeRoot 'expanded'
  Expand-Archive -LiteralPath $archive[0].FullName -DestinationPath $expanded -Force
  foreach ($relativePath in @(
    'manage.py',
    'requirements.txt',
    'web.config.example',
    'frontend\dist\index.html',
    'staticfiles\cable-assets',
    'deployment\fixtures\site-fixtures.json',
    'release-manifest.json'
  )) {
    if (-not (Test-Path -LiteralPath (Join-Path $expanded $relativePath))) {
      throw "Offline release archive is missing '$relativePath'."
    }
  }

  $packagedFixture = @(
    Get-Content -LiteralPath (Join-Path $expanded 'deployment\fixtures\site-fixtures.json') -Raw -Encoding UTF8 |
      ConvertFrom-Json
  )
  if (-not ($packagedFixture | Where-Object { $_.model -eq 'auth.user' })) {
    throw 'Offline release archive must preserve auth.user records for CmsChangeLog foreign keys.'
  }
  $forbiddenFixtureModels = @(
    $packagedFixture |
      Where-Object { $_.model -in @('contenttypes.contenttype', 'auth.permission', 'auth.group', 'admin.logentry', 'sessions.session') }
  )
  if ($forbiddenFixtureModels.Count -gt 0) {
    throw 'Offline release archive contains excluded system records.'
  }

  $wrapperArtifacts = @(Get-ChildItem -LiteralPath $expanded -File -Filter '*.cmd' | Where-Object {
    $source = [System.IO.File]::ReadAllText($_.FullName, [System.Text.Encoding]::UTF8)
    $source -match 'scripts\\start-production\.ps1'
  })
  if ($wrapperArtifacts.Count -ne 2) {
    throw "Offline release archive must preserve both existing command wrappers, found $($wrapperArtifacts.Count)."
  }
  $localWrapperArtifacts = @($wrapperArtifacts | Where-Object {
    [System.IO.File]::ReadAllText($_.FullName, [System.Text.Encoding]::UTF8) -match '-LocalDevelopment'
  })
  if ($localWrapperArtifacts.Count -ne 1) {
    throw 'Offline release archive must preserve exactly one local-development command wrapper.'
  }
  $productionWrapperArtifacts = @($wrapperArtifacts | Where-Object {
    [System.IO.File]::ReadAllText($_.FullName, [System.Text.Encoding]::UTF8) -notmatch '-LocalDevelopment'
  })
  if ($productionWrapperArtifacts.Count -ne 1) {
    throw 'Offline release archive must preserve exactly one production command wrapper.'
  }

  $forbidden = @(Get-ChildItem -LiteralPath $expanded -Recurse -Force -ErrorAction Stop | Where-Object {
    $_.FullName -match '\\.venv(\\|$)|node_modules(\\|$)|(^|\\)\.env([^\\]|$)|(^|\\)db\.sqlite3$|(^|\\)backups(\\|$)'
  })
  if ($forbidden.Count -gt 0) {
    throw "Offline release archive contains forbidden paths: $($forbidden.FullName -join ', ')"
  }
}
finally {
  if (Test-Path -LiteralPath $probeRoot) {
    Remove-Item -LiteralPath $probeRoot -Recurse -Force
  }
}

Write-Output 'offline release package contract passed'
exit 0
