# One-Click Local Server Launcher Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Add a Windows launcher that starts the project’s Django server only when needed and opens `http://localhost:8000/` after the site responds.

**Architecture:** A root-level `.cmd` file uses PowerShell for HTTP health checks and `Start-Process` for the server window. It resolves paths relative to the script location, validates `.venv\Scripts\python.exe` and `manage.py`, waits up to 30 seconds, and leaves the server console visible.

**Tech Stack:** Windows CMD, PowerShell, Django development server.

## Global Constraints

- Target platform is Windows.
- Do not install dependencies, build frontend assets, or terminate existing processes.
- Use `.venv\Scripts\python.exe manage.py runserver 0.0.0.0:8000`.
- Open the default browser only after the endpoint responds successfully.

---

### Task 1: Create launcher script

**Files:**
- Create: `启动网站.cmd`

**Interfaces:**
- Input: double-click or run from any current working directory.
- Output: a visible Django server window when needed and the default browser at `http://localhost:8000/`.

- [ ] **Step 1: Add path resolution and existing-server check**

```bat
@echo off
setlocal EnableExtensions
cd /d "%~dp0"
set "SITE_URL=http://localhost:8000/"
set "PYTHON_EXE=%~dp0.venv\Scripts\python.exe"
set "MANAGE_FILE=%~dp0manage.py"

powershell -NoProfile -ExecutionPolicy Bypass -Command "try { $r=Invoke-WebRequest -Uri '%SITE_URL%' -UseBasicParsing -TimeoutSec 2; if ($r.StatusCode -ge 200 -and $r.StatusCode -lt 500) { exit 0 } } catch {} ; exit 1"
if not errorlevel 1 goto :open_site
```

- [ ] **Step 2: Validate project dependencies and start Django**

```bat
if not exist "%PYTHON_EXE%" (
  echo [ERROR] Missing virtual environment: "%PYTHON_EXE%"
  pause
  exit /b 1
)
if not exist "%MANAGE_FILE%" (
  echo [ERROR] Missing manage.py: "%MANAGE_FILE%"
  pause
  exit /b 1
)

echo Starting Django server...
start "HuangHe Django Server" cmd /k "cd /d "%~dp0" && "%PYTHON_EXE%" "%MANAGE_FILE%" runserver 0.0.0.0:8000"
```

- [ ] **Step 3: Wait for readiness and open the site**

```bat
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
start "" "%SITE_URL%"
exit /b 0
```

- [ ] **Step 4: Run syntax and behavior checks**

Run from the project root:

```powershell
cmd /c .\启动网站.cmd
```

Expected: when port 8000 is stopped, a Django console opens, then the default browser opens the homepage; when port 8000 is already serving, only the browser opens.

- [ ] **Step 5: Commit**

```bash
git add 启动网站.cmd docs/superpowers/plans/2026-07-20-one-click-local-server.md
git commit -m "feat: add one-click local server launcher"
```
