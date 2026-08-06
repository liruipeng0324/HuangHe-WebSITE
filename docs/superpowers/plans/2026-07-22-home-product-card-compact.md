# Home Product Card Compact Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make the homepage third-screen product grid smaller and rebuild its normal-to-hover text transition without product numbering.

**Architecture:** Keep the existing `HomeProductGrid` data and four-column structure. Express the copy change in the Vue template, then constrain layout and state transitions in the existing shared stylesheet so hover and keyboard focus remain equivalent.

**Tech Stack:** Vue 3 single-file components, CSS, Node built-in test runner, Vite

## Global Constraints

- Keep the desktop four-column and mobile two-column structure.
- Remove every `01 ·` style product number.
- Normal state uses black text and left alignment.
- Hover and focus use a red background with centered white text.
- Product image hover scale must not exceed `1.03`.
- Preserve reduced-motion behavior and full-screen homepage scrolling.

---

### Task 1: Compact Product Cards and Rebuild Copy Transition

**Files:**
- Modify: `frontend/src/components/task7-static.test.js`
- Modify: `frontend/src/components/HomeProductGrid.vue`
- Modify: `frontend/src/style.css`

**Interfaces:**
- Consumes: the existing local `products` tuples shaped as `[title, image, use]`.
- Produces: product cards whose visible metadata is `use` without an ordinal prefix, plus compact grid and hover/focus styling.

- [ ] **Step 1: Write the failing static tests**

Add assertions that `HomeProductGrid.vue` renders `{{ use }}` without `String(index + 1)`, and that `style.css` contains a centered maximum-width grid, black normal copy, red hover fill, centered white hover copy, and image scale no greater than `1.03`.

```js
assert.doesNotMatch(productGridSource, /String\(index \+ 1\)|padStart/)
assert.match(productGridSource, /<small>\{\{ use \}\}<\/small>/)
assert.match(styleSource, /\.home-product-grid\s*\{[^}]*max-width:\s*1520px;[^}]*margin:\s*0 auto;/s)
assert.match(styleSource, /\.home-product-card-copy small\s*\{[^}]*color:\s*var\(--hh-text-secondary\)/s)
assert.match(styleSource, /\.home-product-card-copy span\s*\{[^}]*color:\s*var\(--hh-text-primary\)/s)
assert.match(styleSource, /\.home-product-card:hover \.home-product-card-copy::after[\s\S]*transform:\s*scaleY\(1\)/)
assert.match(styleSource, /\.home-product-card:hover \.home-product-card-copy-content[\s\S]*text-align:\s*center/)
assert.doesNotMatch(styleSource, /\.home-product-card:hover img\s*\{[^}]*scale\(1\.0[4-9]\)/s)
```

- [ ] **Step 2: Run the focused test and verify RED**

Run: `node --test src/components/task7-static.test.js`

Expected: FAIL because the template still emits an ordinal prefix and the grid has no compact maximum width.

- [ ] **Step 3: Implement the minimal template and style changes**

Change the metadata template to:

```vue
<small>{{ use }}</small>
```

Update the existing product CSS rules to center a maximum-width grid, shorten the image and copy areas, keep normal copy dark, cap image hover at `1.03`, and preserve the existing red fill with centered white hover/focus copy.

- [ ] **Step 4: Run focused and complete verification**

Run:

```powershell
node --test src/components/task7-static.test.js
node --test src/data/siteContent.test.js src/components/task3-static.test.js src/components/task4-static.test.js src/components/task5-static.test.js src/components/task6-static.test.js src/components/task7-static.test.js
npm.cmd run build
```

Expected: all static tests pass and Vite exits with code 0. The existing large-chunk advisory may remain because bundle splitting is outside this change.

- [ ] **Step 5: Inspect the diff and commit**

```powershell
git diff -- frontend/src/components/task7-static.test.js frontend/src/components/HomeProductGrid.vue frontend/src/style.css
git add frontend/src/components/task7-static.test.js frontend/src/components/HomeProductGrid.vue frontend/src/style.css
git commit -m "style: compact homepage product cards"
```
