# Market Network Responsive Container Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task with verification checkpoints.

**Goal:** Make the homepage market-network shell adapt continuously across wide desktop, tablet, and phone widths without fixed-height map gaps or oversized intermediate layouts.

**Architecture:** Keep the existing homepage-only shell and API/data contract. Use a content-driven breakpoint at 1024px: wide and tablet-landscape layouts use balanced two-column geometry, while 1023px and below use a single-column flow with a capped, aspect-ratio map canvas. The existing `/market/` page keeps its current layout because all new rules are scoped to `.home-main > .market-network`.

**Tech Stack:** Vue 3 template structure, CSS Grid/media queries/`clamp()`, Node TAP tests, Vite, Django static asset serving.

## Global Constraints

- Preserve the existing Vue 3 + Vite + Django architecture and content/API contracts.
- Keep the generated background asset at `/cable-assets/market-network-background-v2.png` and the existing static asset pipeline.
- Preserve the homepage’s industrial blue visual language and the visible shell border/inner frame.
- Validate at actual browser widths 1329, 1100, 1024, 901, 768, and 390px with no horizontal overflow.
- Do not reset, checkout, clean, or overwrite unrelated existing worktree changes.

---

### Task 1: Add responsive regression assertions

**Files:**
- Modify: `frontend/src/components/market-network-background.test.js`

**Interfaces:**
- Consumes the existing `styleSource` and `marketNetworkSource` strings.
- Produces static guarantees for the 1024px tablet transition, fluid map canvas, and phone title scale.

- [ ] **Step 1: Write the failing test**

Add a test that requires these homepage-scoped rules:

```js
it('uses content-driven tablet and phone geometry inside the homepage shell', () => {
  assert.match(styleSource, /@media\s*\(min-width:\s*1024px\)\s*and\s*\(max-width:\s*1100px\)[\s\S]*?\.home-main\s*>\s*\.market-network\s+\.market-network-layout\s*\{[^}]*grid-template-columns:\s*minmax\(0,\s*[^}]*gap:/s)
  assert.match(styleSource, /@media\s*\(max-width:\s*1023px\)[\s\S]*?\.home-main\s*>\s*\.market-network\s+\.market-map-canvas\s*\{[^}]*height:\s*auto[^}]*aspect-ratio:\s*6849\s*\/\s*8073[^}]*max-width:/s)
  assert.match(styleSource, /@media\s*\(max-width:\s*1023px\)[\s\S]*?\.home-main\s*>\s*\.market-network\s+\.market-network-heading\s+h2\s*\{[^}]*font-size:\s*clamp\(/s)
})
```

- [ ] **Step 2: Run the focused test and confirm RED**

Run from `frontend`:

```powershell
node --test src/components/market-network-background.test.js
```

Expected: the existing tests pass and the new responsive-geometry test fails because the 1024px/1023px rules do not exist yet.

### Task 2: Implement the content-driven responsive geometry

**Files:**
- Modify: `frontend/src/style.css` near the homepage visual-refinement media rules at the end of the file.

**Interfaces:**
- Consumes the existing `.market-network-shell`, `.market-network-layout`, `.market-map-canvas`, and `.market-network-heading h2` selectors.
- Produces responsive CSS only for the homepage market component.

- [ ] **Step 1: Add the balanced tablet-landscape rule**

Add a `1024px–1100px` rule that keeps the map and copy side by side with `minmax(0, 0.98fr) minmax(0, 1fr)`, a fluid gap, no legacy translate, and an aspect-ratio map canvas.

- [ ] **Step 2: Add the tablet/phone single-column rule**

Add a `max-width:1023px` rule that caps the map canvas at `520px`, sets `height:auto`, preserves `aspect-ratio:6849 / 8073`, centers it, tightens shell padding with `clamp()`, and scales the heading with `clamp(30px, 4.7vw, 40px)`.

- [ ] **Step 3: Add the phone title refinement**

Add a `max-width:767px` rule that uses `font-size:clamp(28px, 8.2vw, 34px)` so the first Chinese title span does not orphan its final character at 390px.

### Task 3: Verify source, build, backend checks, and browser widths

**Files:**
- Test: `frontend/src/components/market-network-background.test.js`
- Verify: `frontend/src/style.css`, `frontend/dist`, Django static serving, homepage browser route.

- [ ] **Step 1: Run focused and full frontend tests**

```powershell
node --test src/components/market-network-background.test.js
npm test
```

Expected: focused test and all frontend tests pass with zero failures.

- [ ] **Step 2: Build and run Django checks**

```powershell
npm run build
.venv/Scripts/python.exe manage.py check
git diff --check
```

Expected: Vite exits 0, Django reports no issues, and `git diff --check` reports no whitespace errors.

- [ ] **Step 3: Verify actual browser geometry**

At 1329, 1100, 1024, 901, 768, and 390px, record the shell/map/content rectangles, computed map canvas height, and `document.documentElement.scrollWidth` vs `clientWidth`. Require the map to remain within the shell and horizontal overflow to be false. Read browser error logs and require an empty error list.

- [ ] **Step 4: Run the Impeccable detector once on changed UI targets**

```powershell
node C:\Users\Administrator\.codex\skills\impeccable\scripts\detect.mjs --json frontend/src/components/MarketNetwork.vue frontend/src/style.css
```

Record any findings separately from test/build/browser evidence.
