# Single Local Server Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Prevent `启动网站.cmd` from starting a second Django listener when port 8000 is already occupied or unhealthy.

**Architecture:** A focused PowerShell probe returns stable exit codes for healthy, free, and occupied-unhealthy states. The CMD launcher consumes those states before startup and while waiting, so an HTTP timeout can never authorize another server on an occupied port.

**Tech Stack:** Windows CMD, PowerShell 5.1, Python unittest, Django development server

## Global Constraints

- Do not modify frontend or Django business code.
- Do not automatically kill an unknown process occupying port 8000.
- Preserve all unrelated uncommitted work.
- Use `--noreload` so one Django invocation has one listening process.

---

### Task 1: Testable local-server state probe

**Files:**
- Create: `scripts/check-local-server.ps1`
- Create: `core/tests_local_server_startup.py`

**Interfaces:**
- Consumes: `-Port`, `-Url`, and `-TimeoutSec` command-line parameters.
- Produces: exit code `0` for healthy, `2` for free, and `3` for occupied-unhealthy.

- [ ] **Step 1: Write failing tests** for a free ephemeral port, a healthy local HTTP server, and a listening socket that does not return HTTP.
- [ ] **Step 2: Run** `.venv\Scripts\python.exe -m unittest core.tests_local_server_startup -v` and confirm failure because the probe is missing.
- [ ] **Step 3: Implement the minimal PowerShell probe** using `Get-NetTCPConnection` with a `netstat` fallback and `Invoke-WebRequest` for health.
- [ ] **Step 4: Re-run the focused unittest** and require all three cases to pass.

### Task 2: Launcher state routing

**Files:**
- Modify: `启动网站.cmd`
- Modify: `core/tests_local_server_startup.py`

**Interfaces:**
- Consumes: the probe exit-code contract from Task 1.
- Produces: no duplicate startup when the port is occupied.

- [ ] **Step 1: Add a failing launcher-contract test** asserting that the probe runs before the `start` command and that occupied-unhealthy state exits without starting Django.
- [ ] **Step 2: Run the focused unittest** and confirm the new assertion fails.
- [ ] **Step 3: Replace the inline HTTP-only preflight** with explicit handling of probe exit codes `0`, `2`, and `3`; use the same probe in the readiness loop.
- [ ] **Step 4: Re-run the focused unittest** and require all tests to pass.

### Task 3: Runtime cleanup and acceptance

**Files:**
- No source files.

**Interfaces:**
- Consumes: the updated launcher.
- Produces: exactly one healthy listener on port 8000.

- [ ] **Step 1: Reconfirm PID `17160` and PID `2028` are the audited project Django listeners, then stop only those exact PIDs.**
- [ ] **Step 2: Run `启动网站.cmd` once and wait for HTTP 200.**
- [ ] **Step 3: Run `启动网站.cmd` a second time and verify `netstat` still reports one unique listening PID.**
- [ ] **Step 4: Run the focused unittest again and request `/` repeatedly to verify stable HTTP 200 responses.**

