# Project Multi-Agent Dispatch

This file defines project-local Multi-Agent behavior for `E:\Codex-Space\Web-Building-D`.
These rules apply only inside this repository. Do not create, register, or modify
agents or configuration outside this project.

## Project context

- Frontend: Vue 3 + Vite, with GSAP and PrimeVue.
- Backend: Django + Python.
- Preserve the existing framework, directory structure, visual language, and API contracts.
- Do not modify business code for a configuration-only task.

## Agent routing

- `planner`: analyze requirements, split work, define boundaries and order, and consolidate results. It should not perform large-scale implementation.
- `frontend`: modify Vue, HTML, CSS, Tailwind, GSAP, components, interactions, and responsive behavior. It must preserve the current frontend stack.
- `backend`: modify Django, Python, APIs, database, and data-processing code. It must not change unrelated frontend files.
- `design`: produce UI/UX structure and visual guidance. It may modify only explicitly delegated style or page files.
- `automation`: modify project-scoped Python, PowerShell, Bash, OCR, batch-processing, build, Blender, or Acrobat automation. It must not change unrelated business code.
- `qa`: inspect the requested change, run tests/build/type/performance/security checks, and report exact findings. It should not perform broad rewrites by default.

The primary agent decides whether work should be split, delegates only bounded tasks,
and performs the final integration, verification, and user report. Independent tasks
may run concurrently only when their write scopes do not overlap.

## Delegation contract

Every delegated task must state:

1. The concrete goal.
2. The allowed modification scope.
3. The prohibited modification scope.
4. Relevant files, routes, or entry points.
5. Expected result.
6. Verification commands or evidence required.

Delegates must obey the current project technology stack and code style. The primary
agent must review all delegated results before reporting completion.

## Required boundaries

- Keep all project-specific agent definitions in `.codex/agents/` and project registration in `.codex/config.toml`.
- Never write to `~/.codex/`, `~/codex/`, `C:\Users\<user>\.codex\`, or another project for this setup.
- Do not register these roles globally or copy another project's agent configuration.
- Do not change global Codex configuration, global guidance, or unrelated project files.
