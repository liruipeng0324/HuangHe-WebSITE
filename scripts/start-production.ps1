[CmdletBinding()]
param(
  [string]$ProjectRoot = '',
  [string]$BindHost = $(if ($env:WAITRESS_HOST) { $env:WAITRESS_HOST } else { '127.0.0.1' }),
  [int]$Port = $(if ($env:WAITRESS_PORT) { [int]$env:WAITRESS_PORT } else { 8000 }),
  [switch]$LocalDevelopment
)

$ErrorActionPreference = 'Stop'
if ([string]::IsNullOrWhiteSpace($ProjectRoot)) {
  $ProjectRoot = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
}
$runtimeDirectory = Join-Path $ProjectRoot '.runtime'
$pidPath = Join-Path $runtimeDirectory 'waitress.pid'
$stdoutPath = Join-Path $runtimeDirectory 'waitress.out.log'
$stderrPath = Join-Path $runtimeDirectory 'waitress.err.log'
$python = Join-Path $ProjectRoot '.venv\Scripts\python.exe'

function Invoke-LocalDevelopment {
  param(
    [Parameter(Mandatory)] [string]$Root,
    [Parameter(Mandatory)] [string]$Python,
    [Parameter(Mandatory)] [string]$BindAddress,
    [Parameter(Mandatory)] [int]$ListenPort
  )

  $manage = Join-Path $Root 'manage.py'
  if (-not (Test-Path -LiteralPath $Python)) {
    throw "Python runtime not found: $Python"
  }
  if (-not (Test-Path -LiteralPath $manage)) {
    throw "manage.py not found: $manage"
  }

  $service = Get-Service -Name 'MySQL84' -ErrorAction SilentlyContinue
  if ($null -eq $service) {
    throw 'MySQL84 Windows service was not found. Start or install MySQL Server 8.4 before running the site.'
  }
  if ($service.Status -ne 'Running') {
    throw "MySQL84 Windows service is not running (status: $($service.Status)). Start it before running the site."
  }

  $passwordPointer = [IntPtr]::Zero
  $securePassword = $null
  $databaseEnvironmentNames = @(
    'DJANGO_DB_ENGINE',
    'DJANGO_DB_NAME',
    'DJANGO_DB_USER',
    'DJANGO_DB_PASSWORD',
    'DJANGO_DB_HOST',
    'DJANGO_DB_PORT'
  )

  try {
    $securePassword = Read-Host -Prompt 'MySQL password' -AsSecureString
    $passwordPointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($securePassword)

    $databaseEnvironment = [ordered]@{
      DJANGO_DB_ENGINE = 'mysql'
      DJANGO_DB_NAME = 'web_building_d'
      DJANGO_DB_USER = 'web_building_d'
      DJANGO_DB_HOST = '127.0.0.1'
      DJANGO_DB_PORT = '3306'
    }
    foreach ($name in $databaseEnvironment.Keys) {
      $value = [string]$databaseEnvironment[$name]
      if ([string]::IsNullOrWhiteSpace($value)) {
        throw "$name is missing from the local MySQL startup configuration."
      }
      [Environment]::SetEnvironmentVariable($name, $value, 'Process')
    }
    [Environment]::SetEnvironmentVariable(
      'DJANGO_DB_PASSWORD',
      [Runtime.InteropServices.Marshal]::PtrToStringBSTR($passwordPointer),
      'Process'
    )
    [Environment]::SetEnvironmentVariable('DJANGO_SETTINGS_MODULE', 'config.settings', 'Process')

    $identityProbe = @'
from django.db import connection
connection.ensure_connection()
print('ENGINE=' + connection.vendor)
print('NAME=' + str(connection.settings_dict.get('NAME', '')))
print('HOST=' + str(connection.settings_dict.get('HOST', '')))
print('PORT=' + str(connection.settings_dict.get('PORT', '')))
'@
    $probeOutput = @(& $Python $manage shell -c $identityProbe 2>&1)
    if ($LASTEXITCODE -ne 0) {
      throw 'Django MySQL identity check failed. The server was not started.'
    }

    $probeLines = @($probeOutput | ForEach-Object { $_.ToString().Trim() })
    $expectedIdentity = @(
      'ENGINE=mysql',
      'NAME=web_building_d',
      'HOST=127.0.0.1',
      'PORT=3306'
    )
    foreach ($line in $expectedIdentity) {
      if ($probeLines -notcontains $line) {
        throw "Django MySQL identity check did not return the expected value: $line"
      }
      Write-Output $line
    }

    $checkOutput = @(& $Python $manage check --database default 2>&1)
    if ($LASTEXITCODE -ne 0) {
      throw 'Django check --database default failed. The server was not started.'
    }
    $checkOutput | Write-Output

    Write-Output "Starting Django at http://${BindAddress}:$ListenPort ..."
    & $Python $manage runserver "$BindAddress`:$ListenPort" --noreload
    if ($LASTEXITCODE -ne 0) {
      throw "Django runserver exited with code $LASTEXITCODE."
    }
  }
  finally {
    if ($passwordPointer -ne [IntPtr]::Zero) {
      [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($passwordPointer)
    }
    $securePassword = $null
    Remove-Variable passwordPointer -ErrorAction SilentlyContinue
    Remove-Variable securePassword -ErrorAction SilentlyContinue
    foreach ($name in $databaseEnvironmentNames) {
      [Environment]::SetEnvironmentVariable($name, $null, 'Process')
    }
    [Environment]::SetEnvironmentVariable('DJANGO_SETTINGS_MODULE', $null, 'Process')
  }
}

if ($LocalDevelopment) {
  $localPython = if ([string]::IsNullOrWhiteSpace($env:LOCAL_PYTHON_EXE)) {
    $python
  } else {
    $env:LOCAL_PYTHON_EXE
  }
  Invoke-LocalDevelopment -Root $ProjectRoot -Python $localPython -BindAddress $BindHost -ListenPort $Port
  exit $LASTEXITCODE
}

$debug = [Environment]::GetEnvironmentVariable('DJANGO_DEBUG', 'Process')
$safeDebugValues = @('0', 'false', 'no', 'off')
if ([string]::IsNullOrWhiteSpace($debug) -or $safeDebugValues -notcontains $debug.Trim().ToLowerInvariant()) {
  throw 'DJANGO_DEBUG must be explicitly set to 0/false/no/off for production startup.'
}

$secretKey = [Environment]::GetEnvironmentVariable('DJANGO_SECRET_KEY', 'Process')
if ([string]::IsNullOrWhiteSpace($secretKey)) {
  throw 'DJANGO_SECRET_KEY must be set for production startup.'
}
if ($secretKey.Trim().Length -lt 50) {
  throw 'DJANGO_SECRET_KEY must contain at least 50 characters for production startup.'
}

$allowedHosts = [Environment]::GetEnvironmentVariable('DJANGO_ALLOWED_HOSTS', 'Process')
if ([string]::IsNullOrWhiteSpace($allowedHosts)) {
  throw 'DJANGO_ALLOWED_HOSTS must contain at least one host for production startup.'
}

$secureRedirect = [Environment]::GetEnvironmentVariable('DJANGO_SECURE_SSL_REDIRECT', 'Process')
$secureRedirectValues = @('1', 'true', 'yes', 'on')
if ([string]::IsNullOrWhiteSpace($secureRedirect) -or $secureRedirectValues -contains $secureRedirect.Trim().ToLowerInvariant()) {
  $trustedForwardedProto = [Environment]::GetEnvironmentVariable('DJANGO_TRUST_X_FORWARDED_PROTO', 'Process')
  if ([string]::IsNullOrWhiteSpace($trustedForwardedProto) -or $secureRedirectValues -notcontains $trustedForwardedProto.Trim().ToLowerInvariant()) {
    throw 'DJANGO_TRUST_X_FORWARDED_PROTO must be explicitly enabled when DJANGO_SECURE_SSL_REDIRECT=1 and IIS/ARR terminates HTTPS.'
  }
}

$databaseEngine = [Environment]::GetEnvironmentVariable('DJANGO_DB_ENGINE', 'Process')
if ([string]::IsNullOrWhiteSpace($databaseEngine)) {
  throw 'DJANGO_DB_ENGINE must be set for production startup.'
}
if ($databaseEngine.Trim().ToLowerInvariant() -ne 'mysql') {
  throw 'Production startup requires DJANGO_DB_ENGINE=mysql.'
}
if (-not (Test-Path -LiteralPath $python)) { throw "Python runtime not found: $python" }
if (-not (Test-Path -LiteralPath (Join-Path $ProjectRoot 'frontend\dist\index.html'))) {
  throw 'Frontend production build is missing. Run npm.cmd --prefix frontend run build first.'
}

$mysqlServiceName = [Environment]::GetEnvironmentVariable('MYSQL_SERVICE_NAME', 'Process')
if ([string]::IsNullOrWhiteSpace($mysqlServiceName)) {
  $mysqlServiceName = 'MySQL84'
}
$mysqlService = Get-Service -Name $mysqlServiceName -ErrorAction SilentlyContinue
if ($null -eq $mysqlService) {
  throw "MySQL Windows service '$mysqlServiceName' was not found."
}
if ($mysqlService.Status -ne 'Running') {
  throw "MySQL Windows service '$mysqlServiceName' is not running (status: $($mysqlService.Status))."
}

New-Item -ItemType Directory -Path $runtimeDirectory -Force | Out-Null
if (Test-Path -LiteralPath $pidPath) {
  $existingPid = [int](Get-Content -LiteralPath $pidPath -Raw).Trim()
  $existingProcess = Get-Process -Id $existingPid -ErrorAction SilentlyContinue
  if ($null -ne $existingProcess) { throw "Waitress is already running with PID $existingPid." }
  Remove-Item -LiteralPath $pidPath -Force
}

& (Join-Path $PSScriptRoot 'check-mysql.ps1') -ProjectRoot $ProjectRoot
if ($LASTEXITCODE -ne 0) { throw 'MySQL preflight failed.' }

$env:DJANGO_SETTINGS_MODULE = 'config.settings'
$arguments = @('-m', 'waitress', "--listen=$BindHost`:$Port", 'config.wsgi:application')
$process = Start-Process -FilePath $python -ArgumentList $arguments -WorkingDirectory $ProjectRoot -WindowStyle Hidden -RedirectStandardOutput $stdoutPath -RedirectStandardError $stderrPath -PassThru
Set-Content -LiteralPath $pidPath -Value $process.Id -NoNewline
Write-Output "Production Waitress started with PID $($process.Id) on $BindHost`:$Port"
