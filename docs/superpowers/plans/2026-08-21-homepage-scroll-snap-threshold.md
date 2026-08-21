# Homepage Scroll Snap Threshold Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a bounded desktop homepage snap trigger so distant screens no longer capture the user's scroll position.

**Architecture:** Keep the existing single debounced window scroll listener and Hero exclusion. Add a pure threshold helper in `homepage-scroll-snap.js`, pass the resulting distance budget from `App.vue`, and cover both helper math and App wiring with existing static/unit tests.

**Tech Stack:** Vue 3, plain JavaScript, Node test runner, Vite.

## Global Constraints

- Preserve Hero free scrolling.
- Preserve the existing `innerWidth > 900` desktop-only gate.
- Preserve the one `window` scroll listener and 180ms debounce.
- Do not change mobile CSS or backend/API behavior.
- Do not reset, checkout, clean, or commit unrelated existing worktree changes.

---

### Task 1: Add the bounded snap-distance contract

**Files:**
- Modify: `frontend/src/utils/homepage-scroll-snap.test.js`
- Modify: `frontend/src/utils/homepage-scroll-snap.js`
- Modify: `frontend/src/components/homepage-container-scroll-snap.test.js`
- Modify: `frontend/src/App.vue`

**Interfaces:**
- `getHomepageSnapDistance(innerHeight)` returns a finite pixel threshold clamped to 72–160px.
- `findNearestHomepageScreen(elements, { maxDistance })` returns the closest valid element within the optional limit, or `null` when no element qualifies.

- [x] **Step 1: Write failing tests**

Add tests for:

```js
assert.equal(getHomepageSnapDistance(320), 72)
assert.equal(getHomepageSnapDistance(900), 160)
assert.equal(getHomepageSnapDistance(1200), 160)

assert.equal(
  findNearestHomepageScreen([fakeElement(-320, 'about'), fakeElement(210, 'market')], { maxDistance: 160 }),
  null,
)
assert.equal(
  findNearestHomepageScreen([fakeElement(-120, 'about'), fakeElement(260, 'market')], { maxDistance: 160 }).dataset.key,
  'about',
)
```

Extend the App static contract to require `getHomepageSnapDistance(window.innerHeight)` and a `maxDistance` option passed to `findNearestHomepageScreen`.

- [x] **Step 2: Run the focused tests and observe the expected failure**

```powershell
node --test src/utils/homepage-scroll-snap.test.js src/components/homepage-container-scroll-snap.test.js
```

Expected: FAIL because the helper and App call currently have no distance limit.

- [x] **Step 3: Implement the smallest fix**

Add the clamped threshold helper and optional distance filter:

```js
export const HOMEPAGE_SNAP_DISTANCE_RATIO = 0.18
export const HOMEPAGE_SNAP_MIN_DISTANCE = 72
export const HOMEPAGE_SNAP_MAX_DISTANCE = 160

export function getHomepageSnapDistance(innerHeight) {
  const height = Number(innerHeight)
  if (!Number.isFinite(height) || height <= 0) return HOMEPAGE_SNAP_MAX_DISTANCE
  return Math.min(
    HOMEPAGE_SNAP_MAX_DISTANCE,
    Math.max(HOMEPAGE_SNAP_MIN_DISTANCE, height * HOMEPAGE_SNAP_DISTANCE_RATIO),
  )
}

export function findNearestHomepageScreen(elements, { maxDistance = Number.POSITIVE_INFINITY } = {}) {
  let nearest = null
  let nearestDistance = Number.POSITIVE_INFINITY
  for (const element of elements || []) {
    const top = Number(element?.getBoundingClientRect?.().top)
    if (!Number.isFinite(top)) continue
    const distance = Math.abs(top)
    if (distance > maxDistance || distance >= nearestDistance) continue
    nearest = element
    nearestDistance = distance
  }
  return nearest
}
```

Pass the threshold from `App.vue`:

```js
const target = findNearestHomepageScreen(
  document.querySelectorAll(HOMEPAGE_SNAP_SELECTOR),
  { maxDistance: getHomepageSnapDistance(window.innerHeight) },
)
```

- [x] **Step 4: Run focused tests and verify green**

```powershell
node --test src/utils/homepage-scroll-snap.test.js src/components/homepage-container-scroll-snap.test.js
```

Expected: all helper and App wiring tests pass.

### Task 2: Full verification

**Files:**
- Verify only; no additional source changes expected.

- [x] **Step 1: Run the complete frontend release check**

```powershell
cmd /c npm.cmd run check:release
```

Expected: all frontend tests pass and Vite build succeeds.

- [x] **Step 2: Verify served routes and current hashed assets**

Check `/`, all internal routes, `/api/site-content/`, and the current files in `frontend/dist/assets` through `http://localhost:8000`; every request must return 200.

- [ ] **Step 3: Record visual acceptance separately**

At 1440px, 1280px, 1100px, and 901px verify that a content screen only snaps when its top is within roughly 72–160px of the viewport top; a mid-screen stop remains in place; Hero never snaps.

Current status: source, unit, release-build, and HTTP checks are complete. Browser visual acceptance is pending because the in-app browser bridge currently rejects its browser-service runtime path as untrusted.
