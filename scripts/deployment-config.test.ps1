$ErrorActionPreference = 'Stop'

$projectRoot = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$wrapperArtifact = Get-ChildItem -LiteralPath $projectRoot -File -Filter '*.cmd' |
  Where-Object {
    $source = [System.IO.File]::ReadAllText($_.FullName, [System.Text.Encoding]::UTF8)
    $source -match 'scripts\\start-production\.ps1'
  } |
  Select-Object -First 1
if ($null -eq $wrapperArtifact) {
  throw 'Missing deployment wrapper containing scripts\\start-production.ps1.'
}

$expectations = @(
  @{
    Path = 'scripts/check-mysql.ps1'
    Patterns = @(
      'DJANGO_DB_ENGINE',
      'DJANGO_DB_PORT',
      'connection.ensure_connection',
      'ENGINE=mysql',
      'NAME=',
      'HOST=',
      'PORT='
    )
  },
  @{
    Path = 'config/settings.py'
    Patterns = @(
      'DJANGO_CSRF_TRUSTED_ORIGINS',
      'DJANGO_SQLITE_MAINTENANCE',
      'utf8mb4_0900_ai_ci',
      "X_FRAME_OPTIONS = 'SAMEORIGIN'"
    )
  },
  @{
    Path = 'scripts/backup-sqlite.ps1'
    Patterns = @(
      'db.sqlite3',
      'Copy-Item',
      'MediaSource',
      'MediaOutputDirectory',
      '-Recurse',
      'Refusing to overwrite existing media destination'
    )
  },
  @{
    Path = 'scripts/export-sqlite-fixtures.ps1'
    Patterns = @(
      'dumpdata',
      'core',
      'auth.user',
      'DJANGO_DB_ENGINE',
      'release-fixture.py',
      'MediaSource',
      'MediaOutputDirectory',
      'Copy-Item',
      '-Recurse',
      'Refusing to overwrite existing media destination'
    )
  },
  @{
    Path = 'scripts/release-fixture.py'
    Patterns = @(
      'set_unusable_password',
      'deployment_history',
      'EXCLUDED_MODELS',
      'validate_unique_constraints',
      'validate_foreign_keys',
      'validate_media_files'
    )
  },
  @{
    Path = 'scripts/import-mysql-fixtures.ps1'
    Patterns = @(
      'loaddata',
      'MigrationsAlreadyApplied',
      'showmigrations',
      'pending_migrations=0',
      'DJANGO_DB_ENGINE',
      'MediaSource',
      'MediaDestination',
      'Copy-Item',
      '-Recurse',
      'Refusing to overwrite existing media destination'
    )
  },
  @{
    Path = 'deployment/.env.example'
    Patterns = @(
      'DJANGO_DB_ENGINE=mysql',
      'DJANGO_DB_NAME=huanghe_release',
      'DJANGO_DB_USER=huanghe_app',
      'DJANGO_DB_PASSWORD=<set-out-of-band-never-commit>',
      'DJANGO_CSRF_TRUSTED_ORIGINS'
    )
  },
  @{
    Path = 'deployment/nginx.conf.example'
    Patterns = @('server_name _;', 'proxy_pass http://127.0.0.1:8000', 'X-Forwarded-Proto')
  },
  @{
    Path = 'scripts/start-production.ps1'
    Patterns = @(
      'DJANGO_DEBUG',
      'DJANGO_SECRET_KEY',
      'waitress',
      'config.wsgi:application',
      '.Trim().Length -lt 50',
      'at least 50 characters',
      'DJANGO_SECURE_SSL_REDIRECT',
      'DJANGO_TRUST_X_FORWARDED_PROTO',
      'MySQL84'
    )
  },
  @{
    Path = 'scripts/stop-production.ps1'
    Patterns = @('waitress.pid', 'Stop-Process')
  },
  @{
    Path = 'web.config.example'
    Patterns = @(
      'static/',
      'cable-assets/',
      'staticfiles/cable-assets/{R:1}',
      'media/',
      '127.0.0.1:8000',
      'HTTP_X_FORWARDED_PROTO',
      'DJANGO_SECURE_SSL_REDIRECT',
      'pattern="^ON$"',
      'value="https"'
    )
  },
  @{
    Path = 'docs/deployment/mysql-windows-runbook.md'
    Patterns = @('DJANGO_TRUST_X_FORWARDED_PROTO')
  },
  @{
    Path = $wrapperArtifact.Name
    Patterns = @('DJANGO_TRUST_X_FORWARDED_PROTO')
  },
  @{
    Path = 'scripts/package-offline-release.ps1'
    Patterns = @(
      'Compress-Archive',
      'release-manifest.json',
      'site-fixtures.json',
      'node_modules'
    )
  },
  @{
    Path = 'scripts/local-smoke.test.ps1'
    Patterns = @(
      'runserver',
      'api/site-content/',
      'api/news/',
      'api/contact-inquiries/',
      '403'
    )
  }
)

foreach ($expectation in $expectations) {
  $filePath = Join-Path $projectRoot $expectation.Path
  if (-not (Test-Path -LiteralPath $filePath)) {
    throw "Missing deployment artifact: $($expectation.Path)"
  }

  $source = [System.IO.File]::ReadAllText($filePath, [System.Text.Encoding]::UTF8)
  foreach ($pattern in $expectation.Patterns) {
    if ($source -notmatch [regex]::Escape($pattern)) {
      throw "Deployment artifact '$($expectation.Path)' is missing '$pattern'."
    }
  }
}

$importSource = [System.IO.File]::ReadAllText((Join-Path $projectRoot 'scripts/import-mysql-fixtures.ps1'), [System.Text.Encoding]::UTF8)
if ($importSource -match '(?i)AllowTargetReset|manage\s+flush|flush\s+--noinput|manage\s+migrate') {
  throw 'MySQL fixture import must not reset the target or run migrations implicitly.'
}

function Restore-ProcessEnvironment {
  param(
    [Parameter(Mandatory)] [hashtable]$SavedEnvironment,
    [Parameter(Mandatory)] [string[]]$Keys
  )

  foreach ($key in $Keys) {
    $value = $SavedEnvironment[$key]
    if ($null -eq $value) {
      [Environment]::SetEnvironmentVariable($key, $null, 'Process')
    } else {
      [Environment]::SetEnvironmentVariable($key, $value, 'Process')
    }
  }
}

function Invoke-PowerShellFile {
  param(
    [Parameter(Mandatory)] [string]$Path,
    [Parameter(Mandatory)] [string[]]$Arguments
  )

  $previousErrorAction = $ErrorActionPreference
  $ErrorActionPreference = 'Continue'
  try {
    $output = & powershell.exe -NoProfile -ExecutionPolicy Bypass -File $Path @Arguments 2>&1
  }
  finally {
    $ErrorActionPreference = $previousErrorAction
  }
  [pscustomobject]@{
    ExitCode = $LASTEXITCODE
    Output = $output -join "`n"
  }
}

$environmentKeys = @(
  'DJANGO_DEBUG',
  'DJANGO_SECRET_KEY',
  'DJANGO_ALLOWED_HOSTS',
  'DJANGO_DB_ENGINE',
  'DJANGO_DB_NAME',
  'DJANGO_DB_USER',
  'DJANGO_DB_PASSWORD',
  'DJANGO_DB_HOST',
  'DJANGO_DB_PORT',
  'DJANGO_SECURE_SSL_REDIRECT',
  'DJANGO_TRUST_X_FORWARDED_PROTO'
)
$savedEnvironment = @{}
foreach ($key in $environmentKeys) {
  $savedEnvironment[$key] = [Environment]::GetEnvironmentVariable($key, 'Process')
}
$probeRoot = Join-Path $projectRoot ('.deployment-config-probe-' + [guid]::NewGuid().ToString('N'))

try {
  New-Item -ItemType Directory -Path $probeRoot -Force | Out-Null

  $databasePath = Join-Path $probeRoot 'db.sqlite3'
  Set-Content -LiteralPath $databasePath -Value 'sqlite release probe' -NoNewline
  $mediaSource = Join-Path $probeRoot 'media'
  New-Item -ItemType Directory -Path $mediaSource -Force | Out-Null
  Set-Content -LiteralPath (Join-Path $mediaSource 'proof.txt') -Value 'media release probe' -NoNewline

  $backupScript = Join-Path $projectRoot 'scripts/backup-sqlite.ps1'
  $backupResult = Invoke-PowerShellFile -Path $backupScript -Arguments @(
    '-ProjectRoot', $probeRoot,
    '-OutputDirectory', 'backup-output'
  )
  if ($backupResult.ExitCode -ne 0) {
    throw "SQLite backup media probe failed unexpectedly: $($backupResult.Output)"
  }

  $backupDirectory = Join-Path $probeRoot 'backup-output'
  $mediaBackups = @(Get-ChildItem -LiteralPath $backupDirectory -Directory -Filter 'media-*')
  if ($mediaBackups.Count -ne 1) {
    throw "SQLite backup did not create exactly one media batch. Output: $($backupResult.Output)"
  }
  if (-not (Test-Path -LiteralPath (Join-Path $mediaBackups[0].FullName 'proof.txt'))) {
    throw "SQLite backup media batch did not contain the source file. Output: $($backupResult.Output)"
  }

  $existingMediaDestination = Join-Path $probeRoot 'existing-media-destination'
  New-Item -ItemType Directory -Path $existingMediaDestination -Force | Out-Null
  $sentinelPath = Join-Path $existingMediaDestination 'do-not-delete.txt'
  Set-Content -LiteralPath $sentinelPath -Value 'sentinel' -NoNewline
  $collisionResult = Invoke-PowerShellFile -Path $backupScript -Arguments @(
    '-ProjectRoot', $probeRoot,
    '-OutputDirectory', 'collision-output',
    '-MediaOutputDirectory', $existingMediaDestination
  )
  if ($collisionResult.ExitCode -eq 0) {
    throw 'SQLite backup accepted an existing media destination.'
  }
  if ($collisionResult.Output -notmatch 'Refusing to overwrite existing media destination') {
    throw "SQLite backup did not report the media collision. Output: $($collisionResult.Output)"
  }
  if (-not (Test-Path -LiteralPath $sentinelPath)) {
    throw 'SQLite backup removed an existing media destination sentinel.'
  }

  $env:DJANGO_DEBUG = '0'
  $env:DJANGO_SECRET_KEY = 'too-short'
  $env:DJANGO_ALLOWED_HOSTS = 'release.example'
  $env:DJANGO_DB_ENGINE = 'mysql'
  $startScript = Join-Path $projectRoot 'scripts/start-production.ps1'
  $startResult = Invoke-PowerShellFile -Path $startScript -Arguments @('-ProjectRoot', $probeRoot)
  if ($startResult.ExitCode -eq 0) {
    throw 'Production startup accepted a secret key shorter than the release minimum.'
  }
  if ($startResult.Output -notmatch 'DJANGO_SECRET_KEY.*50') {
    throw "Production startup did not fail closed on secret length. Output: $($startResult.Output)"
  }

  $webConfigPath = Join-Path $projectRoot 'web.config.example'
  $webConfigSource = [System.IO.File]::ReadAllText($webConfigPath, [System.Text.Encoding]::UTF8)
  $webConfig = [xml]$webConfigSource
  $cableRule = $webConfig.SelectSingleNode("//rule[@name='Cable assets']")
  if ($null -eq $cableRule) {
    throw 'IIS configuration is missing the Cable assets rule.'
  }
  $cableMatch = $cableRule.SelectSingleNode('./match')
  if ($null -eq $cableMatch -or $cableMatch.GetAttribute('url') -ne '^cable-assets/(.*)') {
    throw 'IIS Cable assets rule must match the /cable-assets/ URL prefix.'
  }
  $cableAction = $cableRule.SelectSingleNode('./action')
  if ($null -eq $cableAction -or $cableAction.GetAttribute('url') -ne 'staticfiles/cable-assets/{R:1}') {
    throw 'IIS Cable assets rule must target collected staticfiles/cable-assets.'
  }
  $representativeCableAsset = Join-Path $projectRoot 'frontend/dist/cable-assets/china-standard-map-gs2023-2762-optimized.jpg'
  if (-not (Test-Path -LiteralPath $representativeCableAsset)) {
    throw 'The representative cable asset source is missing from frontend/dist.'
  }
  $proxyRule = $webConfig.SelectSingleNode("//rule[@name='Django via Waitress']")
  if ($null -eq $proxyRule) {
    throw 'IIS configuration is missing the Django proxy rule.'
  }
  $forwardedProto = $proxyRule.SelectSingleNode("./serverVariables/set[@name='HTTP_X_FORWARDED_PROTO']")
  if ($null -eq $forwardedProto -or $forwardedProto.GetAttribute('value') -ne 'https') {
    throw 'IIS configuration must forward HTTPS as HTTP_X_FORWARDED_PROTO=https.'
  }
  $httpsCondition = $proxyRule.SelectSingleNode("./conditions/add[@input='{HTTPS}']")
  if ($null -eq $httpsCondition -or $httpsCondition.GetAttribute('pattern') -ne '^ON$') {
    throw 'IIS configuration must only mark the forwarded protocol as HTTPS when IIS HTTPS is ON.'
  }
  $httpProxyRule = $webConfig.SelectSingleNode("//rule[@name='Django via Waitress (HTTP fallback)']")
  if ($null -eq $httpProxyRule) {
    throw 'IIS configuration is missing the HTTP fallback proxy rule.'
  }
  if ($webConfigSource -notmatch 'DJANGO_SECURE_SSL_REDIRECT\s*=\s*1') {
    throw 'IIS configuration must document DJANGO_SECURE_SSL_REDIRECT=1 for the HTTPS edge contract.'
  }
}
finally {
  Restore-ProcessEnvironment -SavedEnvironment $savedEnvironment -Keys $environmentKeys
  if (Test-Path -LiteralPath $probeRoot) {
    Remove-Item -LiteralPath $probeRoot -Recurse -Force
  }
}

Write-Output 'deployment configuration contract passed'
exit 0
