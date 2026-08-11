# Equipment Lightbox Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use subagent-driven-development. Steps use checkbox syntax.

**Goal:** Add an accessible shared lightbox to both production and testing equipment galleries.

**Architecture:** Implement the behavior inside `ProductionEquipment.vue`, which both galleries already reuse. Keep the existing six-item pagination and use Vue state plus a transition; add no dependency.

**Tech Stack:** Vue 3, CSS, Node test runner, Vite.

## Global Constraints

- Modify only the shared component and its focused test.
- Preserve existing pagination, image paths, lazy loading, responsive styles, and unrelated worktree changes.
- Do not commit or push.

---

### Task 1: Accessible equipment lightbox

**Files:**
- Modify: `frontend/src/components/ProductionEquipment.vue`
- Create: `frontend/src/components/equipment-lightbox.test.js`

- [ ] Write a failing static contract test for button semantics, dialog markup, close/previous/next controls, keyboard handling, scroll lock cleanup, focus restoration, touch swipe, image alt text, and reduced-motion CSS.
- [ ] Run the focused test and confirm RED for missing lightbox behavior.
- [ ] Implement the minimal shared lightbox, preserving the current gallery pagination.
- [ ] Run the focused test, full Node suite, Vite build, and `git diff --check` and confirm GREEN.
