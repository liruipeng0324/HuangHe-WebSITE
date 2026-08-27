[CmdletBinding()]
param(
  [string]$ProjectRoot = ''
)

$ErrorActionPreference = 'Stop'
$TargetDatabase = 'web_building_d_release_test_20260827'
$FormalDatabase = 'web_building_d'
$CandidateSha256 = 'B6A9520E3516F082C9442820BEA5300905884CE207017ACEBB6772E46099BA94'
$currentStage = 'initialization'
$exitCode = 0
$workspaceRoot = $null
$passwordPointer = [IntPtr]::Zero
$securePassword = $null
$adminPassword = $null
$adminUser = $null
$summary = New-Object System.Collections.Generic.List[string]
$passwordEnvironmentNames = @('MYSQL_ADMIN_PASSWORD', 'DJANGO_DB_PASSWORD', 'MYSQL_PWD')
$databaseEnvironmentNames = @(
  'DJANGO_DB_ENGINE',
  'DJANGO_DB_NAME',
  'DJANGO_DB_USER',
  'DJANGO_DB_HOST',
  'DJANGO_DB_PORT',
  'DJANGO_DB_PASSWORD',
  'DJANGO_SETTINGS_MODULE',
  'MYSQL_ADMIN_USER',
  'MYSQL_ADMIN_PASSWORD',
  'MYSQL_PWD'
)

if ([string]::IsNullOrWhiteSpace($ProjectRoot)) {
  $ProjectRoot = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
} else {
  $ProjectRoot = [IO.Path]::GetFullPath($ProjectRoot)
}

function Invoke-CheckedPython {
  param(
    [Parameter(Mandatory)] [string]$Python,
    [Parameter(Mandatory)] [string[]]$Arguments,
    [Parameter(Mandatory)] [string]$Stage
  )

  & $Python @Arguments
  if ($LASTEXITCODE -ne 0) {
    throw "$Stage failed."
  }
}

try {
  $currentStage = 'validate candidate package'
  $candidate = Join-Path $ProjectRoot 'artifacts\web-building-d-release-20260827-105344.zip'
  if (-not (Test-Path -LiteralPath $candidate -PathType Leaf)) {
    throw "Candidate package not found: $candidate"
  }
  $candidateHash = (Get-FileHash -LiteralPath $candidate -Algorithm SHA256).Hash.ToUpperInvariant()
  if ($candidateHash -ne $CandidateSha256) {
    throw 'Candidate package SHA-256 does not match the reviewed release.'
  }

  $workspaceRoot = Join-Path ([IO.Path]::GetTempPath()) ('web-building-d-release-test-' + [guid]::NewGuid().ToString('N'))
  $releaseRoot = Join-Path $workspaceRoot 'release'
  $freshVenv = Join-Path $releaseRoot '.venv'
  New-Item -ItemType Directory -Path $workspaceRoot -Force | Out-Null
  Expand-Archive -LiteralPath $candidate -DestinationPath $releaseRoot

  foreach ($relativePath in @(
    'manage.py',
    'requirements.txt',
    'deployment\fixtures\site-fixtures.json',
    'media',
    'scripts\release-fixture.py'
  )) {
    if (-not (Test-Path -LiteralPath (Join-Path $releaseRoot $relativePath))) {
      throw "Candidate package is missing: $relativePath"
    }
  }

  $currentStage = 'locate Python bootstrap'
  $bootstrapPath = Join-Path $ProjectRoot '.venv\Scripts\python.exe'
  $bootstrapArguments = @()
  if (-not (Test-Path -LiteralPath $bootstrapPath -PathType Leaf)) {
    $pythonLauncher = Get-Command py.exe -ErrorAction SilentlyContinue
    if ($null -ne $pythonLauncher) {
      $bootstrapPath = $pythonLauncher.Source
      $bootstrapArguments = @('-3')
    } else {
      $pythonCommand = Get-Command python.exe -ErrorAction SilentlyContinue
      if ($null -eq $pythonCommand) {
        throw 'No Python bootstrap executable was found.'
      }
      $bootstrapPath = $pythonCommand.Source
    }
  }

  $currentStage = 'create fresh virtual environment'
  # Equivalent command: python -m venv <fresh-directory>.
  & $bootstrapPath @bootstrapArguments -m venv $freshVenv
  if ($LASTEXITCODE -ne 0) {
    throw 'Fresh virtual environment creation failed.'
  }
  $python = Join-Path $freshVenv 'Scripts\python.exe'
  if (-not (Test-Path -LiteralPath $python -PathType Leaf)) {
    throw 'Fresh virtual environment Python executable was not created.'
  }

  $currentStage = 'install candidate dependencies'
  Invoke-CheckedPython -Python $python -Arguments @(
    '-m', 'pip', 'install', '-r', (Join-Path $releaseRoot 'requirements.txt')
  ) -Stage $currentStage
  Invoke-CheckedPython -Python $python -Arguments @('-m', 'pip', 'check') -Stage 'pip check'

  $fixture = Join-Path $releaseRoot 'deployment\fixtures\site-fixtures.json'
  $validator = Join-Path $releaseRoot 'scripts\release-fixture.py'
  $mediaRoot = Join-Path $releaseRoot 'media'
  $currentStage = 'validate extracted fixture'
  Invoke-CheckedPython -Python $python -Arguments @(
    $validator, 'validate', $fixture, '--project-root', $releaseRoot, '--media-root', $mediaRoot
  ) -Stage $currentStage

  $currentStage = 'read MySQL administrator credential'
  $adminUser = Read-Host -Prompt 'MySQL administrator username [root]'
  if ([string]::IsNullOrWhiteSpace($adminUser)) {
    $adminUser = 'root'
  }
  $securePassword = Read-Host -Prompt 'MySQL administrator password' -AsSecureString
  if ($null -eq $securePassword) {
    throw 'A MySQL administrator password is required.'
  }
  $passwordPointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($securePassword)
  $adminPassword = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($passwordPointer)
  if ([string]::IsNullOrWhiteSpace($adminPassword)) {
    throw 'A non-empty MySQL administrator password is required.'
  }
  [Environment]::SetEnvironmentVariable('MYSQL_ADMIN_USER', $adminUser, 'Process')
  [Environment]::SetEnvironmentVariable('MYSQL_ADMIN_PASSWORD', $adminPassword, 'Process')
  [Environment]::SetEnvironmentVariable('DJANGO_DB_PASSWORD', $adminPassword, 'Process')
  $adminPassword = $null

  $adminCreateCode = @'
import os
import MySQLdb

target = "web_building_d_release_test_20260827"
formal = "web_building_d"
if target == formal:
    raise SystemExit("refusing to use the formal local database")

connection = MySQLdb.connect(
    host="127.0.0.1",
    port=3306,
    user=os.environ["MYSQL_ADMIN_USER"],
    passwd=os.environ["MYSQL_ADMIN_PASSWORD"],
    charset="utf8mb4",
)
try:
    with connection.cursor() as cursor:
        cursor.execute(
            "SELECT SCHEMA_NAME FROM information_schema.SCHEMATA WHERE SCHEMA_NAME = %s",
            [target],
        )
        if cursor.fetchone() is not None:
            raise SystemExit("isolated test database already exists; refusing to modify it")
        cursor.execute(
            "CREATE DATABASE `web_building_d_release_test_20260827` "
            "CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci"
        )
        cursor.execute(
            "SELECT DEFAULT_CHARACTER_SET_NAME, DEFAULT_COLLATION_NAME "
            "FROM information_schema.SCHEMATA WHERE SCHEMA_NAME = %s",
            [target],
        )
        charset, collation = cursor.fetchone()
        if charset != "utf8mb4" or collation != "utf8mb4_unicode_ci":
            raise SystemExit("isolated test database charset/collation verification failed")
        cursor.execute(
            "SELECT COUNT(*) FROM information_schema.TABLES WHERE TABLE_SCHEMA = %s",
            [target],
        )
        table_count = int(cursor.fetchone()[0])
        if table_count != 0:
            raise SystemExit("isolated test database was not empty")
        print("target_database_created=PASS")
        print("target_database=web_building_d_release_test_20260827")
        print("target_charset=utf8mb4")
        print("target_collation=utf8mb4_unicode_ci")
        print("target_tables=0")
finally:
    connection.close()
'@
  $currentStage = 'create isolated empty database'
  Invoke-CheckedPython -Python $python -Arguments @('-c', $adminCreateCode) -Stage $currentStage
  $summary.Add('target_tables_before_migrate=0')

  foreach ($pair in @{
    DJANGO_DB_ENGINE = 'mysql'
    DJANGO_DB_NAME = $TargetDatabase
    DJANGO_DB_USER = $adminUser
    DJANGO_DB_HOST = '127.0.0.1'
    DJANGO_DB_PORT = '3306'
    DJANGO_SETTINGS_MODULE = 'config.settings'
    DJANGO_DEBUG = '1'
  }.GetEnumerator()) {
    [Environment]::SetEnvironmentVariable($pair.Key, [string]$pair.Value, 'Process')
  }

  $manage = Join-Path $releaseRoot 'manage.py'
  Push-Location $releaseRoot
  try {
    $currentStage = 'migrate isolated database'
    Invoke-CheckedPython -Python $python -Arguments @($manage, 'migrate', '--noinput') -Stage $currentStage
    $summary.Add('migrate=PASS')

    $migrationOutput = @(& $python $manage showmigrations --database default 2>&1)
    if ($LASTEXITCODE -ne 0) {
      throw 'showmigrations failed.'
    }
    $pendingMigrations = @($migrationOutput | ForEach-Object { [string]$_ } | Where-Object { $_ -match '^\s*\[\s\]\s+' })
    $appliedMigrations = @($migrationOutput | ForEach-Object { [string]$_ } | Where-Object { $_ -match '^\s*\[[Xx]\]\s+' })
    if ($pendingMigrations.Count -gt 0 -or $appliedMigrations.Count -eq 0) {
      throw 'Migration status is not fully applied.'
    }
    $summary.Add(('migrations=PASS; applied_lines=' + $appliedMigrations.Count))

    $seedVerificationCode = @'
import django
from django.apps import apps
from django.conf import settings
from django.contrib.auth import get_user_model
from django.db import connection

django.setup()
database = settings.DATABASES["default"]
if connection.vendor != "mysql":
    raise SystemExit("Django vendor is not mysql")
if database["NAME"] != "web_building_d_release_test_20260827":
    raise SystemExit("Django database name is not the isolated rehearsal database")
if database["HOST"] != "127.0.0.1" or str(database["PORT"]) != "3306":
    raise SystemExit("Django database endpoint is not the isolated rehearsal endpoint")
connection.ensure_connection()
with connection.cursor() as cursor:
    cursor.execute("SELECT DATABASE(), @@character_set_database, @@collation_database")
    actual_name, charset, collation = cursor.fetchone()
    cursor.execute(
        "SELECT COUNT(*) FROM information_schema.TABLES WHERE TABLE_SCHEMA = %s",
        [actual_name],
    )
    table_count = int(cursor.fetchone()[0])
if actual_name != "web_building_d_release_test_20260827":
    raise SystemExit("connected database is not the isolated rehearsal database")
if charset != "utf8mb4" or collation != "utf8mb4_unicode_ci":
    raise SystemExit("isolated database charset/collation changed unexpectedly")
if table_count == 0:
    raise SystemExit("migrate created no tables")

expected_seed_counts = {
    "core.applicationscenario": 6,
    "core.categoryproduct": 12,
    "core.cmschangelog": 0,
    "core.companyhighlight": 3,
    "core.companyprofile": 1,
    "core.homepagescreen": 4,
    "core.honor": 19,
    "core.news": 1,
    "core.pagesection": 17,
    "core.partner": 14,
    "core.product": 10,
    "core.productcategory": 6,
    "core.productfeature": 29,
    "core.producttag": 30,
    "core.scenarioproduct": 13,
    "core.technicalachievement": 21,
}
for model in apps.get_app_config("core").get_models():
    label = model._meta.label_lower
    expected = expected_seed_counts.get(label, 0)
    actual = model._default_manager.count()
    if actual != expected:
        raise SystemExit("migration seed count mismatch for " + label)
    primary_keys = list(model._default_manager.order_by("pk").values_list("pk", flat=True))
    if primary_keys != list(range(1, expected + 1)):
        raise SystemExit("migration seed primary keys mismatch for " + label)
if get_user_model().objects.count() != 0:
    raise SystemExit("auth.user is not empty after migrate")
print("migration_seed_rows=186")
print("migration_seed_state=PASS")
print("vendor=mysql")
print("database=web_building_d_release_test_20260827")
print("database_charset=utf8mb4")
print("database_collation=utf8mb4_unicode_ci")
print("database_tables_after_migrate=" + str(table_count))
'@
    $currentStage = 'verify migration seed state'
    Invoke-CheckedPython -Python $python -Arguments @($manage, 'shell', '-c', $seedVerificationCode) -Stage $currentStage
    $summary.Add('migration_seed_state=PASS; rows=186')

    $currentStage = 'load release fixture'
    Invoke-CheckedPython -Python $python -Arguments @($manage, 'loaddata', $fixture) -Stage $currentStage
    $summary.Add('loaddata=PASS')

    $currentStage = 'run Django database check'
    Invoke-CheckedPython -Python $python -Arguments @($manage, 'check', '--database', 'default') -Stage $currentStage
    $summary.Add('django_check=PASS')

    $postImportCode = @'
import django
from django.apps import apps
from django.contrib.auth import get_user_model
from django.contrib.auth.hashers import is_password_usable
from django.db import connection
from django.db.models import Count, Subquery

django.setup()
expected_counts = {
    "auth.user": 1,
    "core.applicationscenario": 6,
    "core.categoryproduct": 12,
    "core.cmschangelog": 16,
    "core.companyhighlight": 3,
    "core.companyprofile": 1,
    "core.homepagescreen": 4,
    "core.honor": 23,
    "core.news": 2,
    "core.pagesection": 17,
    "core.partner": 14,
    "core.product": 10,
    "core.productcategory": 6,
    "core.productfeature": 29,
    "core.producttag": 30,
    "core.scenarioproduct": 13,
    "core.technicalachievement": 21,
}
user_model = get_user_model()
actual_counts = {model._meta.label_lower: model._default_manager.count() for model in apps.get_app_config("core").get_models()}
actual_counts["auth.user"] = user_model.objects.count()
total = sum(actual_counts.values())
if total != 208:
    raise SystemExit("fixture total record count mismatch")
for label, expected in sorted(expected_counts.items()):
    actual = actual_counts.get(label, 0)
    print(label + " expected=" + str(expected) + " actual=" + str(actual))
    if actual != expected:
        raise SystemExit("fixture record count mismatch for " + label)
print("fixture_records=208")

placeholder = user_model.objects.get(pk=1)
if placeholder.username != "deployment_history":
    raise SystemExit("placeholder username mismatch")
if is_password_usable(placeholder.password) or placeholder.has_usable_password():
    raise SystemExit("placeholder password is usable")
if placeholder.email or placeholder.first_name or placeholder.last_name:
    raise SystemExit("placeholder contains personal identity fields")
if placeholder.is_active or placeholder.is_staff or placeholder.is_superuser:
    raise SystemExit("placeholder has a login or staff capability")
if placeholder.groups.exists() or placeholder.user_permissions.exists():
    raise SystemExit("placeholder has group or permission relations")
print("placeholder_user=PASS; pk=1; unusable=True; active=False; staff=False; superuser=False")

from core.models import CmsChangeLog
orphan_operators = CmsChangeLog.objects.filter(operator_id__isnull=False).exclude(
    operator_id__in=Subquery(user_model.objects.values("pk"))
).count()
if CmsChangeLog.objects.count() != 16 or orphan_operators != 0:
    raise SystemExit("CmsChangeLog foreign-key verification failed")
print("cms_changelog_rows=16")
print("cms_changelog_orphan_operators=0")

unique_checks = 0
for model in list(apps.get_app_config("core").get_models()) + [user_model]:
    specs = []
    specs.extend(tuple([field.name]) for field in model._meta.fields if field.unique and not field.primary_key)
    specs.extend(tuple(constraint.fields) for constraint in model._meta.total_unique_constraints)
    specs.extend(tuple(fields) for fields in model._meta.unique_together)
    seen_specs = set()
    for spec in specs:
        if spec in seen_specs:
            continue
        seen_specs.add(spec)
        filters = {}
        for name in spec:
            if model._meta.get_field(name).null:
                filters[name + "__isnull"] = False
        duplicate = model._default_manager.filter(**filters).values(*spec).annotate(_duplicate=Count("pk")).filter(_duplicate__gt=1).first()
        if duplicate is not None:
            raise SystemExit("unique constraint verification failed for " + model._meta.label_lower)
        unique_checks += 1
print("unique_constraints=PASS; checks=" + str(unique_checks))

auto_increment_checks = 0
with connection.cursor() as cursor:
    for model in list(apps.get_app_config("core").get_models()) + [user_model]:
        table = model._meta.db_table
        quoted_table = connection.ops.quote_name(table)
        quoted_column = connection.ops.quote_name(model._meta.pk.column)
        cursor.execute("SELECT MAX(" + quoted_column + ") FROM " + quoted_table)
        max_pk = cursor.fetchone()[0]
        cursor.execute(
            "SELECT AUTO_INCREMENT FROM information_schema.tables "
            "WHERE table_schema = DATABASE() AND table_name = %s",
            [table],
        )
        row = cursor.fetchone()
        next_value = row[0] if row else None
        if next_value is None or int(next_value) < int(max_pk or 0) + 1:
            raise SystemExit("AUTO_INCREMENT verification failed for " + table)
        auto_increment_checks += 1
print("auto_increment=PASS; tables_checked=" + str(auto_increment_checks))
print("vendor=" + connection.vendor)
print("database_identity=web_building_d_release_test_20260827@127.0.0.1:3306")
'@
    $currentStage = 'verify imported fixture, constraints and auto increment'
    Invoke-CheckedPython -Python $python -Arguments @($manage, 'shell', '-c', $postImportCode) -Stage $currentStage
    $summary.Add('fixture_records=208')
    $summary.Add('foreign_keys=PASS; CmsChangeLog=16; orphan_operators=0')
    $summary.Add('placeholder_user=PASS; unusable=True; active=False; staff=False; superuser=False')
    $summary.Add('unique_constraints=PASS')
    $summary.Add('auto_increment=PASS')
    $summary.Add('vendor=mysql; database=web_building_d_release_test_20260827; host=127.0.0.1; port=3306')
    $summary.Add('candidate_package_sha256=PASS; sha256=' + $candidateHash)
  } finally {
    Pop-Location
  }
} catch {
  $exitCode = 1
  $summary = New-Object System.Collections.Generic.List[string]
  $summary.Add('CLEAN_MYSQL_REHEARSAL=FAIL')
  $summary.Add('test_database=' + $TargetDatabase)
  $summary.Add('failed_stage=' + $currentStage)
  $summary.Add('database_preserved=TRUE')
  $summary.Add('automatic_database_cleanup=NONE')
  $summary.Add('candidate_package_sha256=checked_without_reporting_password')
} finally {
  if ($passwordPointer -ne [IntPtr]::Zero) {
    [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($passwordPointer)
  }
  $passwordPointer = [IntPtr]::Zero
  $securePassword = $null
  $adminPassword = $null
  foreach ($name in $passwordEnvironmentNames) {
    [Environment]::SetEnvironmentVariable($name, $null, 'Process')
  }
  foreach ($name in $databaseEnvironmentNames) {
    if ($name -notin $passwordEnvironmentNames) {
      [Environment]::SetEnvironmentVariable($name, $null, 'Process')
    }
  }
  if ($null -ne $workspaceRoot -and (Test-Path -LiteralPath $workspaceRoot)) {
    Remove-Item -LiteralPath $workspaceRoot -Recurse -Force
  }
}

if ($exitCode -eq 0) {
  $finalSummary = New-Object System.Collections.Generic.List[string]
  $finalSummary.Add('CLEAN_MYSQL_REHEARSAL=PASS')
  $finalSummary.Add('test_database=' + $TargetDatabase)
  $finalSummary.AddRange($summary)
  $finalSummary.Add('database_preserved=TRUE')
  $finalSummary.Add('automatic_database_cleanup=NONE')
  $finalSummary | Write-Output
} else {
  $summary | Write-Output
}
exit $exitCode
