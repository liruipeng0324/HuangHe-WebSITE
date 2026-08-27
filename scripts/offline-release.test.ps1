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
  $unsafeFixturePath = Get-ChildItem -LiteralPath (Join-Path $projectRoot 'backups') -File -Filter 'site-fixtures-*.json' |
    ForEach-Object {
      $records = @(Get-Content -LiteralPath $_.FullName -Raw -Encoding UTF8 | ConvertFrom-Json)
      $user = @($records | Where-Object { $_.model -eq 'auth.user' })
      if ($user.Count -eq 1 -and [string]$user[0].fields.username -ne 'deployment_history') {
        $_
      }
    } |
    Select-Object -First 1 -ExpandProperty FullName
  if ([string]::IsNullOrWhiteSpace($unsafeFixturePath)) {
    throw 'Offline release negative fixture probe is missing an unsafe historical fixture.'
  }
  $unsafeOutputDirectory = Join-Path $probeRoot 'unsafe-output'
  New-Item -ItemType Directory -Path $unsafeOutputDirectory -Force | Out-Null
  $previousErrorAction = $ErrorActionPreference
  $ErrorActionPreference = 'Continue'
  try {
    $unsafeOutput = & powershell.exe -NoProfile -ExecutionPolicy Bypass -File $scriptPath `
      -ProjectRoot $projectRoot `
      -OutputDirectory $unsafeOutputDirectory `
      -FixturePath $unsafeFixturePath 2>&1
    $unsafeExitCode = $LASTEXITCODE
  }
  finally {
    $ErrorActionPreference = $previousErrorAction
  }
  if ($unsafeExitCode -eq 0) {
    throw 'Offline release package accepted a historical fixture containing a local auth.user.'
  }
  if (($unsafeOutput -join "`n") -notmatch 'auth\.user|excluded models') {
    throw "Offline release package did not identify the unsafe fixture contract. Output: $($unsafeOutput -join "`n")"
  }
  if (@(Get-ChildItem -LiteralPath $unsafeOutputDirectory -File -Filter '*.zip').Count -ne 0) {
    throw 'Offline release package created an archive after unsafe fixture validation failed.'
  }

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
    'deployment\.env.example',
    'deployment\nginx.conf.example',
    'deployment\fixtures\site-fixtures.json',
    'release-manifest.json'
  )) {
    if (-not (Test-Path -LiteralPath (Join-Path $expanded $relativePath))) {
      throw "Offline release archive is missing '$relativePath'."
    }
  }

  $packagedFixturePath = Join-Path $expanded 'deployment\fixtures\site-fixtures.json'
  $packagedFixtureValidation = @(
    & (Join-Path $projectRoot '.venv\Scripts\python.exe') (Join-Path $projectRoot 'scripts\release-fixture.py') `
      validate $packagedFixturePath --project-root $projectRoot --media-root (Join-Path $projectRoot 'media') 2>&1
  )
  if ($LASTEXITCODE -ne 0) {
    throw "Packaged fixture failed the release contract: $($packagedFixtureValidation -join "`n")"
  }
  foreach ($requiredFixtureContract in @(
    'fixture_objects=208',
    'auth_user_count=1',
    'auth_user_pk=1',
    'auth_user_username=deployment_history',
    'auth_user_password_state=UNUSABLE',
    'auth_user_active=False',
    'auth_user_staff=False',
    'auth_user_superuser=False',
    'auth_user_groups=0',
    'auth_user_permissions=0',
    'cms_changelog_rows=16'
  )) {
    if (($packagedFixtureValidation -join "`n") -notmatch [regex]::Escape($requiredFixtureContract)) {
      throw "Packaged fixture validation did not report '$requiredFixtureContract'."
    }
  }
  $packagedFixture = @(
    Get-Content -LiteralPath $packagedFixturePath -Raw -Encoding UTF8 |
      ConvertFrom-Json
  )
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
    $_.FullName -match '\\.venv(\\|$)|node_modules(\\|$)|(^|\\)\.env$|(^|\\)\.env\.(?!example$)[^\\]+$|(?i)\.sqlite3?$|(?i)\.db$|backups(\\|$)|__pycache__(\\|$)|(?i)\.pyc$|\.vscode(\\|$)|\.idea(\\|$)'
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
