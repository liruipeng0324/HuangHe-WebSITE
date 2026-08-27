$ErrorActionPreference = 'Stop'

$projectRoot = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$scriptPath = Join-Path $PSScriptRoot 'mysql-release-rehearsal.ps1'
if (-not (Test-Path -LiteralPath $scriptPath -PathType Leaf)) {
  throw "Expected rehearsal script is missing: $scriptPath"
}

$source = Get-Content -LiteralPath $scriptPath -Raw
foreach ($requiredText in @(
  'web_building_d_release_test_20260827',
  'web_building_d',
  'Read-Host',
  'AsSecureString',
  'Expand-Archive',
  'python.exe',
  'python -m venv',
  "'-m', 'pip', 'install', '-r'",
  "'migrate', '--noinput'",
  'loaddata',
  'showmigrations',
  'auto_increment',
  'CLEAN_MYSQL_REHEARSAL=PASS',
  'CLEAN_MYSQL_REHEARSAL=FAIL',
  'ZeroFreeBSTR',
  'DJANGO_DB_PASSWORD'
)) {
  if ($source -notmatch [regex]::Escape($requiredText)) {
    throw "Rehearsal script is missing contract text: $requiredText"
  }
}

foreach ($forbiddenText in @('DROP DATABASE', 'DROP TABLE', 'DELETE FROM', 'TRUNCATE', 'flush', 'makemigrations')) {
  if ($source -match [regex]::Escape($forbiddenText)) {
    throw "Rehearsal script contains a forbidden operation: $forbiddenText"
  }
}

$tokens = $null
$errors = $null
[System.Management.Automation.Language.Parser]::ParseFile($scriptPath, [ref]$tokens, [ref]$errors) | Out-Null
if ($errors.Count -gt 0) {
  throw "PowerShell parser reported errors: $($errors.Count)"
}

Write-Output 'mysql release rehearsal contract test passed'
exit 0
