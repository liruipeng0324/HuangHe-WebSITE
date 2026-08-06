@echo off
setlocal EnableExtensions
cd /d "%~dp0"

set "PROJECT_ROOT=%~dp0"
set "SITE_URL=http://localhost:8000/"
set "SERVER_HOST=0.0.0.0"
set "SERVER_PORT=8000"
set "MANAGE_FILE=%PROJECT_ROOT%manage.py"
set "VENV_PYTHON=%PROJECT_ROOT%.venv\Scripts\python.exe"
set "VENV_SITE_PACKAGES=%PROJECT_ROOT%.venv\Lib\site-packages"
set "PYTHON_EXE=%VENV_PYTHON%"

rem The checked-in virtual environment may outlive the bundled Python runtime.
rem Validate it before use, then fall back to the local Codex Python runtime.
if exist "%VENV_PYTHON%" (
  "%VENV_PYTHON%" -c "import sys; sys.exit(0)" >nul 2>&1
  if not errorlevel 1 goto :python_ready
)

set "PYTHON_EXE=%USERPROFILE%\.cache\codex-runtimes\codex-primary-runtime\dependencies\python\python.exe"
if not exist "%PYTHON_EXE%" (
  echo [ERROR] No usable Python interpreter was found.
  echo Checked: "%VENV_PYTHON%"
  echo Checked: "%PYTHON_EXE%"
  pause
  exit /b 1
)

:python_ready
if not exist "%MANAGE_FILE%" (
  echo [ERROR] Missing manage.py: "%MANAGE_FILE%"
  pause
  exit /b 1
)

rem Reuse the project's installed Django packages when using the fallback runtime.
if exist "%VENV_SITE_PACKAGES%" set "PYTHONPATH=%VENV_SITE_PACKAGES%;%PYTHONPATH%"

"%PYTHON_EXE%" -c "import django" >nul 2>&1
if errorlevel 1 (
  echo [ERROR] Django is unavailable for the selected Python runtime.
  echo Python: "%PYTHON_EXE%"
  pause
  exit /b 1
)

rem If the site is already running, avoid starting a duplicate server.
powershell -NoProfile -ExecutionPolicy Bypass -Command "try { $r=Invoke-WebRequest -Uri '%SITE_URL%' -UseBasicParsing -TimeoutSec 2; if ($r.StatusCode -ge 200 -and $r.StatusCode -lt 500) { exit 0 } } catch {} ; exit 1"
if not errorlevel 1 goto :open_site

echo Starting HuangHe Django server...
start "HuangHe Django Server" cmd /k "cd /d "%PROJECT_ROOT%" && set "PYTHONPATH=%PYTHONPATH%" && "%PYTHON_EXE%" "%MANAGE_FILE%" runserver %SERVER_HOST%:%SERVER_PORT%"

set /a ATTEMPTS=0
:wait_for_server
timeout /t 1 /nobreak >nul
set /a ATTEMPTS+=1
powershell -NoProfile -ExecutionPolicy Bypass -Command "try { $r=Invoke-WebRequest -Uri '%SITE_URL%' -UseBasicParsing -TimeoutSec 2; if ($r.StatusCode -ge 200 -and $r.StatusCode -lt 500) { exit 0 } } catch {} ; exit 1"
if not errorlevel 1 goto :open_site
if %ATTEMPTS% GEQ 30 (
  echo [ERROR] Server did not respond within 30 seconds.
  pause
  exit /b 1
)
goto :wait_for_server

:open_site
echo Opening %SITE_URL%
start "" rundll32.exe url.dll,FileProtocolHandler "%SITE_URL%"
exit /b 0
