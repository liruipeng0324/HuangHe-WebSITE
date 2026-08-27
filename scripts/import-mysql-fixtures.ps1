[CmdletBinding()]
param(
  [Parameter(Mandatory)] [string]$FixturePath,
  [string]$ProjectRoot = '',
  [string]$MediaSource = '',
  [string]$MediaDestination = '',
  [switch]$MigrationsAlreadyApplied
)

$ErrorActionPreference = 'Stop'
if ([string]::IsNullOrWhiteSpace($ProjectRoot)) {
  $ProjectRoot = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
}
$ProjectRoot = [IO.Path]::GetFullPath($ProjectRoot)
if (-not $MigrationsAlreadyApplied) {
  throw 'Fixture import requires -MigrationsAlreadyApplied; run migrate separately on the new target before this command.'
}

$engine = [Environment]::GetEnvironmentVariable('DJANGO_DB_ENGINE', 'Process')
if ([string]::IsNullOrWhiteSpace($engine) -or $engine.Trim().ToLowerInvariant() -ne 'mysql') {
  throw 'Fixture import requires DJANGO_DB_ENGINE=mysql.'
}
foreach ($name in @('DJANGO_DB_NAME', 'DJANGO_DB_USER', 'DJANGO_DB_PASSWORD', 'DJANGO_DB_HOST', 'DJANGO_DB_PORT')) {
  if ([string]::IsNullOrWhiteSpace([Environment]::GetEnvironmentVariable($name, 'Process'))) {
    throw "$name must be set before importing MySQL fixtures."
  }
}
if ([Environment]::GetEnvironmentVariable('DJANGO_DB_NAME', 'Process').Trim() -ne 'huanghe_release') {
  throw 'DJANGO_DB_NAME must be huanghe_release for this release.'
}
if ([Environment]::GetEnvironmentVariable('DJANGO_DB_USER', 'Process').Trim() -ne 'huanghe_app') {
  throw 'DJANGO_DB_USER must be huanghe_app for this release.'
}
if ([Environment]::GetEnvironmentVariable('DJANGO_DB_HOST', 'Process').Trim() -ne '127.0.0.1') {
  throw 'DJANGO_DB_HOST must be 127.0.0.1 for this release.'
}
if ([Environment]::GetEnvironmentVariable('DJANGO_DB_PORT', 'Process').Trim() -ne '3306') {
  throw 'DJANGO_DB_PORT must be 3306 for this release.'
}

$fixture = (Resolve-Path -LiteralPath $FixturePath -ErrorAction Stop).Path
$mediaSourceWasExplicit = -not [string]::IsNullOrWhiteSpace($MediaSource)
$mediaSourcePath = if ($mediaSourceWasExplicit -and [IO.Path]::IsPathRooted($MediaSource)) {
  $MediaSource
} elseif ($mediaSourceWasExplicit) {
  Join-Path $ProjectRoot $MediaSource
} else {
  Join-Path $ProjectRoot 'media'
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
  if ($mediaSourceWasExplicit -and (Test-Path -LiteralPath $mediaDestinationPath)) {
    throw "Refusing to overwrite existing media destination: $mediaDestinationPath"
  }
  if ($mediaSourceWasExplicit) {
    $mediaSourcePrefix = $mediaSourcePath + '\'
    if (
      $mediaDestinationPath.Equals($mediaSourcePath, [StringComparison]::OrdinalIgnoreCase) -or
      $mediaDestinationPath.StartsWith($mediaSourcePrefix, [StringComparison]::OrdinalIgnoreCase)
    ) {
      throw "Media destination must not be the media source or one of its children: $mediaDestinationPath"
    }
  }
  $mediaAvailable = $true
} elseif ($mediaSourceWasExplicit) {
  throw "Media source not found: $mediaSourcePath"
}

$python = Join-Path $ProjectRoot '.venv\Scripts\python.exe'
$manage = Join-Path $ProjectRoot 'manage.py'
$validator = Join-Path $ProjectRoot 'scripts\release-fixture.py'
if (-not (Test-Path -LiteralPath $python -PathType Leaf)) { throw "Python runtime not found: $python" }
if (-not (Test-Path -LiteralPath $validator -PathType Leaf)) { throw "Release fixture validator not found: $validator" }

$fixtureValidation = @(& $python $validator validate $fixture --project-root $ProjectRoot --media-root (Join-Path $ProjectRoot 'media') 2>&1)
if ($LASTEXITCODE -ne 0) {
  throw "Fixture failed the release safety contract: $($fixtureValidation -join [Environment]::NewLine)"
}
$fixtureValidation | Write-Output

& (Join-Path $PSScriptRoot 'check-mysql.ps1') -ProjectRoot $ProjectRoot
if ($LASTEXITCODE -ne 0) { throw 'MySQL preflight failed; fixture import stopped.' }

$migrationOutput = @(& $python $manage showmigrations --database default 2>&1)
if ($LASTEXITCODE -ne 0) {
  throw 'Could not inspect migration state; fixture import stopped.'
}
$pendingMigrations = @($migrationOutput | ForEach-Object { [string]$_ } | Where-Object { $_ -match '^\s*\[\s\]\s+' })
$appliedMigrations = @($migrationOutput | ForEach-Object { [string]$_ } | Where-Object { $_ -match '^\s*\[[Xx]\]\s+' })
if ($pendingMigrations.Count -gt 0) {
  throw ('Migrations are pending; run migrate separately and retry: ' + ($pendingMigrations -join '; '))
}
if ($appliedMigrations.Count -eq 0) {
  throw 'No applied migrations were reported; fixture import stopped.'
}
Write-Output ('pending_migrations=0; applied_migration_lines=' + $appliedMigrations.Count)

$targetPreflightCode = @'
import django
from django.apps import apps
from django.conf import settings
from django.contrib.auth import get_user_model
from django.db import connection

django.setup()
db = settings.DATABASES["default"]
if db["ENGINE"] != "django.db.backends.mysql":
    raise SystemExit("target database engine is not MySQL")
if db["NAME"] != "huanghe_release" or db["USER"] != "huanghe_app":
    raise SystemExit("target database identity does not match the release configuration")
if db["HOST"] != "127.0.0.1" or str(db.get("PORT", "")) != "3306":
    raise SystemExit("target database endpoint does not match the release configuration")
connection.ensure_connection()
with connection.cursor() as cursor:
    cursor.execute("SELECT DATABASE(), @@character_set_database, @@collation_database")
    actual_name, charset, collation = cursor.fetchone()
if actual_name != "huanghe_release":
    raise SystemExit("connected database is not huanghe_release")
if charset != "utf8mb4" or collation != "utf8mb4_0900_ai_ci":
    raise SystemExit("target database charset/collation is not utf8mb4/utf8mb4_0900_ai_ci")

expected_seed_counts = {
    "core.news": 1,
    "core.companyprofile": 1,
    "core.companyhighlight": 3,
    "core.applicationscenario": 6,
    "core.product": 10,
    "core.producttag": 30,
    "core.productfeature": 29,
    "core.productcategory": 6,
    "core.scenarioproduct": 13,
    "core.categoryproduct": 12,
    "core.honor": 19,
    "core.pagesection": 17,
    "core.homepagescreen": 4,
    "core.technicalachievement": 21,
    "core.partner": 14,
}
for model in apps.get_app_config("core").get_models():
    label = model._meta.label_lower
    expected = expected_seed_counts.get(label, 0)
    actual = model._default_manager.count()
    if actual != expected:
        raise SystemExit("target is not the reviewed post-migrate seed state for " + label)
    if expected and list(model._default_manager.order_by("pk").values_list("pk", flat=True)) != list(range(1, expected + 1)):
        raise SystemExit("target seed primary keys are not deterministic for " + label)
if get_user_model().objects.count() != 0:
    raise SystemExit("auth.user already contains data; loaddata has already run or target is not fresh")
print("target_preflight=ok")
print("target_database=" + actual_name)
print("target_charset=" + charset)
print("target_collation=" + collation)
print("target_auth_user_rows=0")
print("target_seed_rows=186")
'@
$targetPreflightOutput = @(& $python $manage shell -c $targetPreflightCode 2>&1)
if ($LASTEXITCODE -ne 0) {
  throw "Target post-migrate preflight failed: $($targetPreflightOutput -join [Environment]::NewLine)"
}
$targetPreflightOutput | Write-Output

& $python $manage loaddata $fixture
if ($LASTEXITCODE -ne 0) { throw 'MySQL fixture import failed; no cleanup or reset was attempted.' }

& $python $manage check --database default
if ($LASTEXITCODE -ne 0) { throw 'Django check failed after fixture import.' }

$postImportCode = @'
import django
from django.apps import apps
from django.contrib.auth import get_user_model
from django.db import connection
from django.db.models import Subquery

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
actual_counts = {model._meta.label_lower: model._default_manager.count() for model in apps.get_app_config("core").get_models()}
actual_counts["auth.user"] = get_user_model().objects.count()
for label, expected in sorted(expected_counts.items()):
    actual = actual_counts.get(label, 0)
    print(label + " expected=" + str(expected) + " actual=" + str(actual))
    if actual != expected:
        raise SystemExit("record count mismatch for " + label)

from core.models import CmsChangeLog
user_model = get_user_model()
orphan = CmsChangeLog.objects.filter(operator_id__isnull=False).exclude(operator_id__in=Subquery(user_model.objects.values("pk"))).count()
if CmsChangeLog.objects.count() != 16 or orphan:
    raise SystemExit("CmsChangeLog foreign-key validation failed")
print("cms_changelog_rows=16")
print("cms_changelog_orphan_operators=0")

auto_increment_checked = 0
with connection.cursor() as cursor:
    for model in list(apps.get_app_config("core").get_models()) + [user_model]:
        table = model._meta.db_table
        column = model._meta.pk.column
        quoted_table = connection.ops.quote_name(table)
        quoted_column = connection.ops.quote_name(column)
        cursor.execute("SELECT MAX(" + quoted_column + ") FROM " + quoted_table)
        max_pk = cursor.fetchone()[0]
        cursor.execute(
            "SELECT AUTO_INCREMENT FROM information_schema.tables "
            "WHERE table_schema = DATABASE() AND table_name = %s",
            [table],
        )
        next_value = cursor.fetchone()[0]
        if next_value is None or int(next_value) < int(max_pk or 0) + 1:
            raise SystemExit("AUTO_INCREMENT check failed for " + table)
        auto_increment_checked += 1
print("auto_increment_tables_checked=" + str(auto_increment_checked))
print("post_import_validation=ok")
'@
$postImportOutput = @(& $python $manage shell -c $postImportCode 2>&1)
if ($LASTEXITCODE -ne 0) {
  throw "Post-import validation failed: $($postImportOutput -join [Environment]::NewLine)"
}
$postImportOutput | Write-Output

if ($mediaAvailable -and $mediaSourceWasExplicit) {
  Copy-Item -LiteralPath $mediaSourcePath -Destination $mediaDestinationPath -Recurse
  Write-Output "Media imported: $mediaDestinationPath"
}
Write-Output "MySQL fixtures imported: $fixture"
