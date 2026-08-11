# Fluid Narrow Desktop Navigation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use executing-plans or subagent-driven-development. Steps use checkbox syntax.

**Goal:** Keep the full horizontal navigation visible between 901px and 1200px without changing wide desktop or mobile navigation.

**Architecture:** Add one content-driven media query to the shared stylesheet. The rule adjusts only sizing variables and spacing; existing Vue structure, dropdown behavior, and mobile drawer remain unchanged.

**Tech Stack:** Vue 3, CSS, Node test runner, Vite.

## Global Constraints

- Do not modify navigation content or Vue behavior.
- Do not change styles above 1200px.
- Do not change the existing max-width 900px iPhone menu.
- Do not commit or push.

---

### Task 1: Fluid narrow-desktop header

**Files:**
- Modify: `frontend/src/style.css`
- Modify: `frontend/src/components/task1-responsive-shell.test.js`

- [ ] Add a failing static test requiring exactly one `901px–1200px` header media block with fluid page padding, Logo width, navigation gap, 14px text, compact link padding, and a 44px consultation CTA.
- [ ] Run `node --test src/components/task1-responsive-shell.test.js` and confirm RED because the media block is absent.
- [ ] Add the minimal CSS media block without changing the mobile or wide-desktop rules.
- [ ] Run the focused test, full Node suite, Vite build, `git diff --check`, and browser checks at 901/1037/1200/1366/390px.
