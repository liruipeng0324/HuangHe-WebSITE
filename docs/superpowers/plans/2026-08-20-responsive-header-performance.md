# Responsive Header and Motion Performance Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make the desktop shell fit the 901–1400px viewport range reliably and remove the remaining CSS transitions that animate layout properties, without changing the mobile navigation mode or approved visual direction.

**Architecture:** Keep the existing Vue shell and CSS architecture. Add a flex width budget to the shared header, then give narrow desktop widths one canonical set of compact dimensions. Replace the three identified layout-property transitions with immediate layout state changes plus opacity/transform motion, so the browser animates only composited properties.

**Tech Stack:** Vue 3, Vite, plain CSS, Node test runner (`node --test`), PowerShell release checks.

## Global Constraints

- Preserve all existing user changes and do not reset, checkout, clean, or commit unrelated work.
- Preserve the 900px mobile breakpoint and existing mobile menu behavior.
- Keep navigation labels, CTA touch target, colors, imagery, and API contracts unchanged.
- Do not use `overflow-x: hidden` as a substitute for solving the header width budget.
- Production code changes must follow a failing test first, then minimal implementation, then green verification.

---

### Task 1: Encode the narrow desktop width contract

**Files:**
- Modify: `frontend/src/components/task1-responsive-shell.test.js:171-205`
- Modify: `frontend/src/style.css:569-690`

**Interfaces:**
- Consumes: the existing `.site-header`, `.header-brand-mark`, `.site-header nav`, nav-link, and `.nav-cta` selectors.
- Produces: a shared flex contract and a single compact width budget for 901–1200px that later build and release checks can validate.

- [x] **Step 1: Write the failing test**

Update the existing narrow-desktop assertions to require these declarations in the first `(min-width: 901px) and (max-width: 1200px)` block:

```js
assert.equal(declarationValue(headerRule, 'padding'), '0 24px')
assert.equal(declarationValue(logoRule, 'width'), 'clamp(250px, 26vw, 290px)')
assert.equal(declarationValue(navRule, 'gap'), 'clamp(2px, 0.45vw, 6px)')
assert.equal(declarationValue(navRule, 'font-size'), 'clamp(13px, 1.2vw, 14px)')
assert.equal(declarationValue(navRule, 'flex'), '1 1 auto')
assert.equal(declarationValue(navRule, 'justify-content'), 'flex-end')
assert.equal(declarationValue(navLinkRule, 'padding'), '10px clamp(3px, 0.45vw, 6px)')
assert.equal(declarationValue(navCtaRule, 'padding'), '10px 10px')
assert.doesNotMatch(narrowDesktop, /transform\s*:\s*scale/)

const shellRule = getRule(styleSource, '.site-header')
const logoFlexRule = getRule(styleSource, '.logo')
assert.equal(declarationValue(shellRule, 'min-width'), '0')
assert.equal(declarationValue(logoFlexRule, 'min-width'), '0')
assert.equal(declarationValue(logoFlexRule, 'flex'), '0 1 auto')
```

- [x] **Step 2: Run the focused test to verify it fails**

Run from `E:\Codex-Space\Web-Building-D\frontend`:

```powershell
node --test src/components/task1-responsive-shell.test.js
```

Expected: FAIL because the current CSS still exposes the old `32px/290px/14px` width budget and does not declare the shared shrink contract.

- [x] **Step 3: Write the minimal CSS implementation**

Add the shared flex constraints:

```css
.site-header {
  min-width: 0;
}

.logo {
  min-width: 0;
  flex: 0 1 auto;
}

.site-header nav {
  min-width: 0;
  flex: 1 1 auto;
  justify-content: flex-end;
}
```

Replace the narrow desktop values with:

```css
@media (min-width: 901px) and (max-width: 1200px) {
  .site-header {
    padding: 0 24px;
  }

  .site-header .header-brand-mark {
    width: clamp(250px, 26vw, 290px);
  }

  .site-header nav {
    gap: clamp(2px, 0.45vw, 6px);
    font-size: clamp(13px, 1.2vw, 14px);
  }

  .site-header nav > a,
  .site-header nav .nav-item > a {
    padding: 10px clamp(3px, 0.45vw, 6px);
  }

  .site-header .nav-cta {
    min-height: 44px;
    max-height: 44px;
    padding: 10px 10px;
  }
}
```

Keep the later narrow-desktop left padding override within the same budget by changing it to `padding-left: clamp(24px, 2.7vw, 32px)`; do not add another nav rule.

- [x] **Step 4: Run the focused test to verify it passes**

```powershell
node --test src/components/task1-responsive-shell.test.js
```

Expected: PASS with the existing mobile shell assertions unchanged.

### Task 2: Remove layout-property transitions from the audited interactions

**Files:**
- Modify: `frontend/src/components/task3-theme-performance.test.js`
- Modify: `frontend/src/style.css:1820-1843`
- Modify: `frontend/src/style.css:3323-3330`
- Modify: `frontend/src/style.css:8969-8985`
- Modify: `frontend/src/style.css:9073-9076`

**Interfaces:**
- Consumes: existing footer QR hover/focus state, homepage news timeline links, and news archive timeline links.
- Produces: unchanged interaction states whose transitions contain only `opacity`, `transform`, `color`, or `background-color`.

- [x] **Step 1: Write the failing test**

Add assertions to the theme/performance contract:

```js
it('keeps audited shell and news interactions off layout properties', () => {
  const styleSource = read(path.join(srcRoot, 'style.css'))
  const auditedTransitions = [
    ...styleSource.matchAll(/\.footer-social-desktop[\s\S]*?transition:\s*([^;]+)/g),
    ...styleSource.matchAll(/\.news-desk-timeline a[\s\S]*?transition:\s*([^;]+)/g),
    ...styleSource.matchAll(/\.internal-page--news \.news-archive-timeline-item[\s\S]*?transition:\s*([^;]+)/g),
  ].map((match) => match[1])

  assert.ok(auditedTransitions.length >= 3)
  assert.doesNotMatch(auditedTransitions.join(';'), /\b(?:max-height|height|padding|margin|width|top|left|grid-template)\b/i)
  assert.match(styleSource, /\.news-desk-timeline a:hover\s*\{[^}]*transform:\s*translateX\(4px\)/s)
  assert.match(styleSource, /\.internal-page--news \.news-archive-timeline-item:hover\s*\{[^}]*transform:\s*translateX\(6px\)/s)
})
```

- [x] **Step 2: Run the focused test to verify it fails**

```powershell
node --test src/components/task3-theme-performance.test.js
```

Expected: FAIL because the audited CSS transitions currently include `max-height`, `margin-top`, `padding-left`, or `padding`.

- [x] **Step 3: Write the minimal CSS implementation**

For the footer QR panel, keep the collapsed/expanded height change instantaneous and animate only the reveal:

```css
.footer-social-desktop {
  height: 0;
  margin-top: 0;
  transition: opacity 180ms ease, transform 180ms ease, visibility 0s linear 180ms;
}

.footer-social:hover .footer-social-desktop,
.footer-social:focus-within .footer-social-desktop {
  height: 122px;
  margin-top: 10px;
}
```

For both news timelines, keep row padding stable and translate the row on hover:

```css
.news-desk-timeline a {
  transform: translateX(0);
  transition: transform 180ms ease, color 180ms ease;
}

.news-desk-timeline a:hover {
  transform: translateX(4px);
}

.internal-page--news .news-archive-timeline-item {
  transform: translateX(0);
  transition: background-color 180ms ease, transform 180ms ease;
}

.internal-page--news .news-archive-timeline-item:hover {
  transform: translateX(6px);
}
```

In the narrow news media rule, use `transform: translateX(4px)` instead of changing left/right padding. Preserve the existing visual background and color states.

- [x] **Step 4: Run the focused tests to verify they pass**

```powershell
node --test src/components/task3-theme-performance.test.js src/components/task1-responsive-shell.test.js
```

Expected: PASS with no layout-property violations in the audited selectors.

### Task 3: Full verification and runtime contract checks

**Files:**
- Verify only; no additional source changes expected.

- [x] **Step 1: Run the complete frontend release check**

From `E:\Codex-Space\Web-Building-D\frontend`:

```powershell
cmd /c npm.cmd run check:release
```

Expected: all frontend tests pass and Vite build completes.

- [x] **Step 2: Verify the served pages and static assets**

From the repository root:

```powershell
@('/', '/about/', '/products/', '/market/', '/news/', '/honors/', '/contact/', '/api/site-content/', '/static/assets/index-Dto4vT8h.css', '/static/assets/index-jKGYnVE2.js') | ForEach-Object {
  $response = Invoke-WebRequest -Uri ("http://localhost:8000" + $_) -UseBasicParsing
  "{0} {1}" -f $_, $response.StatusCode
}
```

Expected: each route and asset returns HTTP 200. If the build changes hashed filenames, read the current `frontend/dist/assets` names before checking them.

- [x] **Step 3: Report browser evidence separately**

Record that source/build/HTTP checks do not replace visual acceptance. Recheck the real homepage at 1440px, 1280px, 1100px, and 901px when the in-app browser bridge is available, confirming `document.documentElement.scrollWidth <= document.documentElement.clientWidth` and that the CTA remains visible.
