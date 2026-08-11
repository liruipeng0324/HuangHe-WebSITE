# Mobile Nav Hover Containment Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Prevent mobile navigation submenus from translating outside the viewport on hover or focus.

**Architecture:** Keep the desktop submenu animation unchanged. Add one mobile-only selector with equal-or-greater specificity that neutralizes the inherited desktop transform.

**Tech Stack:** Vue 3, CSS, Node test runner, Vite.

## Global Constraints

- Only behavior at viewport widths `<= 900px` may change.
- Preserve desktop behavior at `>= 901px`.
- Do not modify backend, data, routes, assets, or Codex configuration.
- Do not commit or push.

---

### Task 1: Contain mobile submenu hover state

**Files:**
- Modify: `frontend/src/style.css`
- Test: `frontend/src/components/mobile-site-redesign.test.js`

**Interfaces:**
- Consumes: `.nav-item--has-submenu:hover .nav-submenu` and `.nav-item--has-submenu:focus-within .nav-submenu` desktop rules.
- Produces: a `@media (max-width: 900px)` override that preserves `transform: none`.

- [ ] **Step 1: Add a failing regression assertion**

Assert that the mobile redesign block contains hover and focus-within submenu selectors whose declaration includes `transform: none !important`.

- [ ] **Step 2: Verify RED**

Run: `node --test src/components/mobile-site-redesign.test.js`

Expected: the new assertion fails because the dedicated hover/focus override does not exist.

- [ ] **Step 3: Implement the minimal mobile override**

Inside the final `@media (max-width: 900px)` block, add only the hover/focus selector needed to neutralize the desktop transform. Do not change desktop declarations.

- [ ] **Step 4: Verify GREEN and regressions**

Run:

```powershell
node --test src/components/mobile-site-redesign.test.js
node --test
npm.cmd run build
```

Expected: all commands exit with code 0.

- [ ] **Step 5: Report**

List exact files changed, RED failure evidence, GREEN/full-suite/build results, and any browser verification completed. Do not commit.

