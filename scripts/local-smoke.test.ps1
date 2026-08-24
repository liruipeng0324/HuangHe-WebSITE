[CmdletBinding()]
param(
  [int]$Port = 8765
)

$ErrorActionPreference = 'Stop'
$projectRoot = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$python = Join-Path $projectRoot '.venv\Scripts\python.exe'
if (-not (Test-Path -LiteralPath $python)) {
  throw "Python runtime not found: $python"
}

$probeRoot = Join-Path $projectRoot ('.local-smoke-probe-' + [guid]::NewGuid().ToString('N'))
$stdoutPath = Join-Path $probeRoot 'runserver.out.log'
$stderrPath = Join-Path $probeRoot 'runserver.err.log'
$process = $null

function Assert-HttpStatus {
  param(
    [Parameter(Mandatory)] [string]$Path,
    [Parameter(Mandatory)] [int]$ExpectedStatus
  )

  $uri = "http://127.0.0.1:$Port$Path"
  try {
    $response = Invoke-WebRequest -Uri $uri -UseBasicParsing -TimeoutSec 10
  } catch {
    throw "GET $Path failed: $($_.Exception.Message)"
  }
  if ($response.StatusCode -ne $ExpectedStatus) {
    throw "GET $Path returned $($response.StatusCode), expected $ExpectedStatus."
  }
  return $response
}

try {
  New-Item -ItemType Directory -Path $probeRoot -Force | Out-Null
  if (Test-NetConnection 127.0.0.1 -Port $Port -InformationLevel Quiet -WarningAction SilentlyContinue) {
    throw "Local smoke port is already in use: $Port"
  }

  $env:DJANGO_DEBUG = '1'
  $env:DJANGO_DB_ENGINE = 'sqlite'
  $env:DJANGO_SETTINGS_MODULE = 'config.settings'
  $arguments = @('manage.py', 'runserver', "127.0.0.1:$Port", '--noreload', '--skip-checks')
  $process = Start-Process -FilePath $python -ArgumentList $arguments -WorkingDirectory $projectRoot -WindowStyle Hidden -RedirectStandardOutput $stdoutPath -RedirectStandardError $stderrPath -PassThru

  $ready = $false
  for ($attempt = 0; $attempt -lt 30; $attempt++) {
    if ($process.HasExited) {
      throw "Local Django smoke server exited early. $([IO.File]::ReadAllText($stderrPath))"
    }
    try {
      $probe = Invoke-WebRequest -Uri "http://127.0.0.1:$Port/" -UseBasicParsing -TimeoutSec 2
      if ($probe.StatusCode -eq 200) {
        $ready = $true
        break
      }
    } catch {
      Start-Sleep -Milliseconds 500
    }
  }
  if (-not $ready) {
    throw "Local Django smoke server did not become ready. $([IO.File]::ReadAllText($stderrPath))"
  }

  $homeResponse = Assert-HttpStatus -Path '/' -ExpectedStatus 200
  if ($homeResponse.Headers['Content-Type'] -notmatch 'text/html') {
    throw "Home page content type is not HTML: $($homeResponse.Headers['Content-Type'])"
  }
  foreach ($path in @('/about/', '/products/', '/admin/login/', '/api/site-content/', '/api/news/')) {
    [void](Assert-HttpStatus -Path $path -ExpectedStatus 200)
  }

  $asset = Get-ChildItem -LiteralPath (Join-Path $projectRoot 'frontend\dist\assets') -File | Select-Object -First 1
  if ($null -eq $asset) {
    throw 'No frontend production asset exists for the local smoke request.'
  }
  [void](Assert-HttpStatus -Path ("/static/assets/" + $asset.Name) -ExpectedStatus 200)
  [void](Assert-HttpStatus -Path '/cable-assets/china-standard-map-gs2023-2762-optimized.jpg' -ExpectedStatus 200)

  try {
    Invoke-WebRequest -Uri "http://127.0.0.1:$Port/api/contact-inquiries/" -Method Post -ContentType 'application/json' -Body '{"name":"本地验收","phone":"13800000000","message":"csrf"}' -UseBasicParsing -TimeoutSec 10 | Out-Null
    throw 'Contact API accepted a POST without a CSRF token.'
  } catch {
    $statusCode = $_.Exception.Response.StatusCode.value__
    if ($statusCode -ne 403) {
      throw "Contact API returned $statusCode instead of CSRF-protected 403."
    }
  }
}
finally {
  if ($null -ne $process -and -not $process.HasExited) {
    Stop-Process -Id $process.Id -Force -ErrorAction SilentlyContinue
  }
  Remove-Item Env:DJANGO_DEBUG,Env:DJANGO_DB_ENGINE,Env:DJANGO_SETTINGS_MODULE -ErrorAction SilentlyContinue
  if (Test-Path -LiteralPath $probeRoot) {
    Remove-Item -LiteralPath $probeRoot -Recurse -Force
  }
}

Write-Output 'local Django smoke contract passed'
exit 0
