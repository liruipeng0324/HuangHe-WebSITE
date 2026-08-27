$ErrorActionPreference = 'Stop'

$projectRoot = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$scriptPath = Join-Path $PSScriptRoot 'package-offline-release.ps1'
$fixturePath = Get-ChildItem -LiteralPath (Join-Path $projectRoot 'backups') -File -Filter 'site-fixtures-*.json' |
  Sort-Object LastWriteTime -Descending |
  Select-Object -First 1 -ExpandProperty FullName
if ([string]::IsNullOrWhiteSpace($fixturePath)) {
  throw 'Source release fixture is missing.'
}
$probeRoot = Join-Path $projectRoot ('.source-release-probe-' + [guid]::NewGuid().ToString('N'))
$outputDirectory = Join-Path $probeRoot 'output'

try {
  New-Item -ItemType Directory -Path $outputDirectory -Force | Out-Null
  $output = & powershell.exe -NoProfile -ExecutionPolicy Bypass -File $scriptPath `
    -ProjectRoot $projectRoot `
    -OutputDirectory $outputDirectory `
    -FixturePath $fixturePath `
    -IncludeSource 2>&1
  if ($LASTEXITCODE -ne 0) {
    throw "Source release package failed: $($output -join "`n")"
  }

  $archive = Get-ChildItem -LiteralPath $outputDirectory -File -Filter '*.zip'
  if ($archive.Count -ne 1) {
    throw "Expected exactly one source release archive, found $($archive.Count)."
  }

  $expanded = Join-Path $probeRoot 'expanded'
  Expand-Archive -LiteralPath $archive[0].FullName -DestinationPath $expanded -Force
  foreach ($relativePath in @(
    'frontend\src\main.js',
    'frontend\public\cable-assets\workshop-floor.jpg',
    'frontend\scripts\run-tests.mjs',
    'frontend\vite.config.js',
    'frontend\dist\index.html',
    'config\settings.py',
    'core\views.py',
    'docs\superpowers\specs\2026-08-24-local-prelaunch-hardening-design.md',
    'staticfiles\cable-assets',
    'deployment\fixtures\site-fixtures.json',
    'release-manifest.json'
  )) {
    if (-not (Test-Path -LiteralPath (Join-Path $expanded $relativePath))) {
      throw "Source release archive is missing '$relativePath'."
    }
  }

  $cmdFiles = @(Get-ChildItem -LiteralPath $expanded -File -Filter '*.cmd')
  if ($cmdFiles.Count -lt 2) {
    throw "Source release archive must preserve the project command wrappers, found $($cmdFiles.Count)."
  }

  $forbidden = @(Get-ChildItem -LiteralPath $expanded -Recurse -Force | Where-Object {
    $relative = $_.FullName.Substring($expanded.Length).TrimStart('\')
    $relative.StartsWith('.venv\') -or
      $relative.StartsWith('node_modules\') -or
      $relative -eq '.env' -or
      $relative -eq 'db.sqlite3' -or
      $relative.StartsWith('backups\') -or
      $relative.StartsWith('artifacts\')
  })
  if ($forbidden.Count -gt 0) {
    throw "Source release archive contains forbidden paths: $($forbidden.FullName -join ', ')"
  }
}
finally {
  if (Test-Path -LiteralPath $probeRoot) {
    Remove-Item -LiteralPath $probeRoot -Recurse -Force
  }
}

Write-Output 'source release package contract passed'
exit 0
