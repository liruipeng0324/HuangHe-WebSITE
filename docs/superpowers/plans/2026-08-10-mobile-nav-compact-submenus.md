# Mobile Nav Compact Submenus Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make mobile navigation submenu height follow its content instead of inheriting the desktop 360px minimum.

**Architecture:** Add a mobile-only reset to the existing final navigation media block. Preserve link touch targets and all desktop declarations.

**Tech Stack:** Vue 3, CSS, Node test runner, Vite.

## Global Constraints

- Only `<= 900px` behavior may change.
- Preserve `>= 901px` desktop navigation.
- Do not modify components, backend, data, assets, routes, or Codex configuration.
- Do not create subagents, commit, or push.

---

### Task 1: Reset mobile submenu dimensions

**Files:**
- Modify: `frontend/src/style.css`
- Test: `frontend/src/components/mobile-site-redesign.test.js`

**Interfaces:**
- Consumes: desktop `.nav-submenu` dimensions and the final mobile navigation media block.
- Produces: content-sized, single-column mobile submenus.

- [ ] **Step 1: Add a failing assertion**

Require the final mobile submenu declaration block to contain `min-height: 0`, `grid-template-columns: 1fr`, `align-content: start`, and a compact `gap`.

- [ ] **Step 2: Verify RED**

Run `node --test src/components/mobile-site-redesign.test.js`; expect the new assertion to fail because the reset is absent.

- [ ] **Step 3: Implement the minimal CSS reset**

Add the four declarations only inside `@media (max-width: 900px)` for `.site-header > nav .nav-submenu`.

- [ ] **Step 4: Verify GREEN and regressions**

Run `node --test src/components/mobile-site-redesign.test.js`, `node --test`, and `npm.cmd run build`; all must exit 0.

- [ ] **Step 5: Verify runtime**

At 393px, open the menu and confirm computed submenu height follows its children, remains inside the viewport, and has no desktop 360px minimum.

