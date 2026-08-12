# Home Mobile News Fix Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make the home page mobile news section robust for the backend's current two-record payload while preserving the existing API and desktop design.

**Architecture:** Keep `/api/news/` as the single content source with the existing local fallback. Normalize the frontend presentation into lead, latest-items, and explicit empty-state branches; keep all mobile-only touch-target changes inside the existing `max-width: 900px` layer.

**Tech Stack:** Vue 3, Vite, CSS, Node test runner, Django TestCase.

## Global Constraints

- Do not invent news records or change the News API contract.
- Preserve desktop behavior above 900px.
- Preserve existing user modifications and do not reset unrelated files.
- Validate 360px, 393px, and 430px mobile widths.

### Task 1: Frontend regression tests

**Files:**
- Modify: `frontend/src/components/screen5-news-static.test.js`
- Verify: `frontend/src/data/newsData.test.js`, `core/tests.py`

- [ ] Add assertions for lead image binding, explicit latest empty state, 44px mobile link target, and absence of the missing GSAP empty-selector animation.
- [ ] Run the focused frontend test and confirm it fails for the missing implementation.

### Task 2: News component and mobile styling

**Files:**
- Modify: `frontend/src/components/NewsHighlights.vue`
- Modify: `frontend/src/style.css`

- [ ] Add a computed `latestItems` branch, lead image fallback/error handling, and explicit copy for zero/one/two records.
- [ ] Remove the unconditional GSAP animation target for `.news-desk-empty`.
- [ ] Add mobile-only 44px touch sizing and image-card rules.
- [ ] Run focused tests and confirm they pass.

### Task 3: Backend contract and full verification

**Files:**
- Verify only: `core/views.py`, `core/tests.py`, `frontend/src/data/newsData.js`

- [ ] Confirm `/api/news/` returns only published records and all fields consumed by the homepage.
- [ ] Run focused frontend tests, backend tests, `manage.py check`, and Vite build.
- [ ] Recheck 360/393/430px overflow, empty-state rendering, console warnings, and desktop guard.
