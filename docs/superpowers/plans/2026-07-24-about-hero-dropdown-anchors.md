# About Hero Dropdown Anchors Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the duplicated about-page anchor list with a two-column hero and move section navigation plus active-section feedback into the global header dropdown.

**Architecture:** `AboutPage.vue` owns only page content and section IDs. `SiteHeader.vue` consumes the shared `aboutNavigationItems`, observes the six about sections with `IntersectionObserver`, and renders the active state. `style.css` provides the desktop two-column composition and responsive stacking.

**Tech Stack:** Vue 3, native anchors, IntersectionObserver, CSS Grid, Node test runner, Vite.

## Global Constraints

- Preserve `/about/` and all six existing anchor IDs.
- Preserve the current logo, brand-blue palette, factory image and copy.
- Do not add a scroll listener or a new dependency.
- Respect existing reduced-motion behavior.

---

### Task 1: Lock the approved structure with tests

**Files:**
- Modify: `frontend/src/components/about-page-static.test.js`
- Modify: `frontend/src/components/site-header-submenu.test.js`

- [ ] Assert that `AboutPage.vue` no longer renders `.about-editorial-anchors`.
- [ ] Assert that `SiteHeader.vue` observes the about sections and renders an `is-current` class.
- [ ] Run the tests and confirm they fail before implementation.

### Task 2: Implement the two-column hero

**Files:**
- Modify: `frontend/src/components/AboutPage.vue`
- Modify: `frontend/src/style.css`

- [ ] Remove the duplicated page navigation markup.
- [ ] Change the desktop hero to a two-column grid.
- [ ] Expand the image column and stack title then image below 700px.
- [ ] Remove obsolete anchor-list styles and reduced-motion selectors.

### Task 3: Transfer navigation state to the dropdown

**Files:**
- Modify: `frontend/src/components/SiteHeader.vue`
- Modify: `frontend/src/style.css`

- [ ] Add an `activeAboutHash` ref.
- [ ] Observe `#intro`, `#history`, `#organization`, `#capacity`, `#equipment`, and `#testing`.
- [ ] Mark the matching dropdown link with `is-current`.
- [ ] Disconnect the observer and hash listener on unmount.
- [ ] Style the active item with brand-blue text, a short leading line and a subtle blue background.

### Task 4: Verify

**Files:**
- Test: `frontend/src/components/about-page-static.test.js`
- Test: `frontend/src/components/site-header-submenu.test.js`

- [ ] Run the focused test suite.
- [ ] Run `npm.cmd run build`.
- [ ] Verify the layout and anchor behavior at `http://localhost:8001/about/`.
