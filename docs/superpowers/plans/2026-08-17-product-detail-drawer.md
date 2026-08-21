# Product Detail Drawer Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use subagent-driven development to implement this plan task-by-task.

**Goal:** Add a right-side product detail drawer to the PC product center, backed by the extracted DOCX product content, with an accessible overlay and mobile-safe fallback.

**Architecture:** `ProductSystem.vue` owns selected-product state and delegates presentation to a new `ProductDetailDrawer.vue`. Product records in `siteContent.js` receive structured detail fields. The drawer uses a fixed overlay and transform/opacity transitions so opening does not reflow the catalog.

**Tech Stack:** Vue 3 `<script setup>`, existing scoped CSS, native DOM events, existing Vite test/build scripts. No new dependency.

## Global Constraints

- Keep existing Vue 3 + Vite architecture and existing product scenario/pagination behavior.
- PC drawer width is approximately 50vw, capped at 760px and never narrower than 520px on desktop.
- Use the extracted DOCX content; do not invent missing technical parameters.
- Preserve existing mobile layout rules; below 901px use a near-full-width detail layer and prevent horizontal overflow.
- Do not modify backend/API contracts or unrelated homepage/product-grid components.
- Do not overwrite the original DOCX or the pre-change rollback snapshots.

---

### Task 1: Regression contract and product detail data

**Files:**
- Create: `frontend/src/components/product-detail-drawer.test.js`
- Modify: `frontend/src/data/siteContent.js`
- Modify: `frontend/src/components/ProductSystem.vue`

- [ ] Add failing static tests for the drawer component hook, dialog semantics, overlay, Escape/close handlers, and structured product detail fields.
- [ ] Add detail data for the eight product families from the extracted Markdown; preserve existing product keys and image paths.
- [ ] Add a focused product detail state contract in `ProductSystem.vue` without changing scenario selection or pagination.
- [ ] Run `npm run test:focused -- src/components/product-detail-drawer.test.js` and confirm the new contract fails before implementation.

### Task 2: Drawer component and PC interaction

**Files:**
- Create: `frontend/src/components/ProductDetailDrawer.vue`
- Modify: `frontend/src/components/ProductSystem.vue`

- [ ] Implement a `ProductDetailDrawer` with `product`, `open` props and `close` emit.
- [ ] Render a fixed overlay plus a fixed right drawer with `role="dialog"`, `aria-modal="true"`, a labelled heading, and a keyboard-accessible close button.
- [ ] Add `@click.self` overlay close and an Escape listener scoped to the component lifecycle.
- [ ] Open the drawer from the product card without changing the card’s existing technical-parameter toggle.
- [ ] Lock body scrolling only while open and restore it on close/unmount.

### Task 3: Responsive styling and focused verification

**Files:**
- Modify: `frontend/src/components/ProductDetailDrawer.vue`
- Modify: `frontend/src/components/product-detail-drawer.test.js`

- [ ] Add restrained transform/opacity transitions, desktop half-screen sizing, readable internal spacing, and mobile near-full-width sizing.
- [ ] Add tests for the desktop width hook, mobile breakpoint, and drawer content labels.
- [ ] Run focused tests and build; then inspect `/products/` at 1920×1080, 1366×768, and 393×852.
- [ ] Verify overlay close, Escape close, scenario switching, pagination reset, no horizontal overflow, and zero browser errors.

### Task 4: Final review and handoff

**Files:**
- Review: `frontend/src/components/ProductDetailDrawer.vue`
- Review: `frontend/src/components/ProductSystem.vue`
- Review: `frontend/src/data/siteContent.js`

- [ ] Compare the modified files against `docs/superpowers/rollbacks/2026-08-17-product-detail-drawer-prechange/`.
- [ ] Run `git diff --check`, the focused test, `npm run build`, and the existing full test suite.
- [ ] Report focused green evidence separately from unrelated existing full-suite failures.
