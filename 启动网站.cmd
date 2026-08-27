@echo off
setlocal EnableExtensions
cd /d "%~dp0"

set "PROJECT_ROOT=%~dp0"
set "SITE_URL=http://127.0.0.1:8000/"
set "SERVER_HOST=127.0.0.1"
set "SERVER_PORT=8000"
set "MANAGE_FILE=%PROJECT_ROOT%manage.py"
set "SERVER_PROBE=%PROJECT_ROOT%scripts\check-local-server.ps1"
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

if not exist "%SERVER_PROBE%" (
  echo [ERROR] Missing server probe: "%SERVER_PROBE%"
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

rem Distinguish a healthy server, a free port, and an unhealthy occupied port.
powershell -NoProfile -ExecutionPolicy Bypass -File "%SERVER_PROBE%" -Port %SERVER_PORT% -Url "%SITE_URL%" -TimeoutSec 5
set "SERVER_STATE=%ERRORLEVEL%"
if "%SERVER_STATE%"=="0" goto :existing_server
if "%SERVER_STATE%"=="2" goto :start_server
if "%SERVER_STATE%"=="3" goto :port_occupied
echo [ERROR] Server preflight failed with exit code %SERVER_STATE%.
pause
exit /b 1

:start_server
echo Starting HuangHe Django server...
set "LOCAL_PYTHON_EXE=%PYTHON_EXE%"
start "HuangHe Django Server" cmd /k "cd /d "%PROJECT_ROOT%" && set "PYTHONPATH=%PYTHONPATH%" && powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%PROJECT_ROOT%scripts\start-production.ps1" -LocalDevelopment -BindHost "%SERVER_HOST%" -Port %SERVER_PORT%"

set /a ATTEMPTS=0
:wait_for_server
timeout /t 1 /nobreak >nul
set /a ATTEMPTS+=1
powershell -NoProfile -ExecutionPolicy Bypass -File "%SERVER_PROBE%" -Port %SERVER_PORT% -Url "%SITE_URL%" -TimeoutSec 5 >nul 2>&1
set "SERVER_STATE=%ERRORLEVEL%"
if "%SERVER_STATE%"=="0" goto :open_site
if %ATTEMPTS% GEQ 30 (
  echo [ERROR] Server did not respond within 30 seconds.
  pause
  exit /b 1
)
goto :wait_for_server

:port_occupied
echo [ERROR] Port %SERVER_PORT% is occupied, but the website is not healthy.
echo Stop or repair the process reported above, then run this script again.
pause
exit /b 1

:existing_server
echo [ERROR] A server is already healthy on port %SERVER_PORT%.
echo Its database identity cannot be verified from this launcher, so it will not be opened.
echo Stop the existing Django server, then run this script again to enforce MySQL.
pause
exit /b 1

:open_site
echo Opening %SITE_URL%
start "" rundll32.exe url.dll,FileProtocolHandler "%SITE_URL%"
exit /b 0
