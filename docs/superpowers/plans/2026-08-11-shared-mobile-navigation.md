# Shared Mobile Navigation Distillation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development. Follow TDD: add the contract test, run it and observe the expected failure, then change implementation.

**Goal:** Reduce the height and information density of the shared mobile navigation drawer used across every page.

**Architecture:** Keep the existing `SiteHeader.vue` structure, one-open accordion, focus trap, Escape behavior, body scroll lock, routes, and desktop Mega Menu. On mobile, start with every submenu collapsed, remove decorative submenu introductions/images/icons, and present expanded submenu links as a compact two-column grid.

**Tech Stack:** Vue 3, CSS, Node built-in test runner, Vite.

## Global Constraints

- Modify only `frontend/src/components/SiteHeader.vue`, `frontend/src/style.css`, and `frontend/src/components/site-header-submenu.test.js`.
- The change is shared across all routes; do not add route-specific variants.
- Do not modify page-internal navigation, page headings, product scenario navigation, product cards, content data, routes, or backend files.
- Do not modify desktop behavior at `min-width: 901px`.
- Mobile drawer submenus start collapsed whenever the main menu opens.
- Preserve one-open accordion behavior, `aria-expanded`, `aria-controls`, Escape close, focus return, focus trap, and body scroll locking.
- Mobile top-level rows remain at least 48px high; submenu links remain at least 44px high.
- Hide `.nav-submenu-intro`, `.nav-submenu-image`, and `.nav-submenu-scenario-icon` only on mobile.
- Expanded mobile submenu links use a compact two-column grid; long labels wrap without page-level overflow.
- Do not commit, reset, revert, or overwrite unrelated worktree changes.

---

### Task 1: Distill the shared mobile navigation drawer

**Files:**
- Modify: `frontend/src/components/site-header-submenu.test.js`
- Modify: `frontend/src/components/SiteHeader.vue`
- Modify: `frontend/src/style.css`

**Interfaces:**
- Consumes: `menuOpen`, `openMobileMenuKey`, `toggleMenu`, `toggleMobileSubmenu`, existing submenu markup.
- Produces: compact, initially collapsed shared mobile navigation; no route or data-interface changes.

- [ ] **Step 1: Write failing contract tests**

Add focused assertions proving that:

1. `toggleMenu()` clears `openMobileMenuKey` when opening instead of calling `defaultMobileMenuKey()`.
2. The authoritative `@media (max-width: 900px)` layer hides mobile submenu intros, images, and scenario icons.
3. Mobile `.nav-submenu-links` uses `grid-template-columns: repeat(2, minmax(0, 1fr))`.
4. Mobile submenu links remain at least `44px` high and can wrap.

- [ ] **Step 2: Run RED**

```powershell
node --test frontend/src/components/site-header-submenu.test.js
```

Expected: the new compact-navigation contract fails against the current auto-open and single-column presentation.

- [ ] **Step 3: Implement the minimal Vue behavior change**

In `SiteHeader.vue`, when the main menu transitions from closed to open, set:

```js
openMobileMenuKey.value = ''
```

Remove `defaultMobileMenuKey()` if it has no remaining caller. Do not change accordion, close, focus, keyboard, or scroll-lock functions.

- [ ] **Step 4: Implement the mobile-only CSS distillation**

Inside the existing authoritative `@media (max-width: 900px)` layer:

```css
.site-header > nav .nav-submenu-intro,
.site-header > nav .nav-submenu-image,
.site-header > nav .nav-submenu-scenario-icon {
  display: none;
}

.site-header > nav .nav-submenu-links {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0 12px;
  padding: 4px 0 8px;
}

.site-header > nav .nav-submenu-links a {
  min-width: 0;
  min-height: 44px;
  padding: 10px 0;
  white-space: normal;
  line-height: 1.4;
}
```

Keep top-level rows at least 48px and preserve the existing active state and disclosure chevron.

- [ ] **Step 5: Run GREEN and focused regression tests**

```powershell
node --test frontend/src/components/site-header-submenu.test.js frontend/src/components/mobile-site-redesign.test.js
```

Expected: all focused tests pass.

- [ ] **Step 6: Build and browser verification**

```powershell
npm.cmd --prefix frontend run build
```

Verify at 390px and 430px on `/`, `/about/`, and `/products/`:

- Opening the shared drawer shows only the seven top-level rows and the inquiry action.
- Every submenu begins collapsed.
- Expanding one submenu closes the previous submenu.
- Expanded links use two columns; intro/image/icons are hidden.
- Escape closes the drawer, focus returns to the menu button, and body scrolling restores.
- No page-level horizontal overflow or console errors.

Verify at 901px:

- Desktop Mega Menu, images, intros, hover/focus behavior, and layout remain unchanged.

- [ ] **Step 7: Report without committing**

Return exact files changed, RED evidence, GREEN test counts, build result, mobile/desktop browser evidence, and unresolved risks.
