# Task 3 Brief: Shared mobile navigation accordion

## Objective

Replace the mobile drawer's always-expanded submenus with an accessible one-open-at-a-time accordion while preserving desktop mega menus and all shared navigation destinations.

## Allowed files

- `frontend/src/components/SiteHeader.vue`
- `frontend/src/style.css`
- `frontend/src/components/site-header-submenu.test.js`
- `frontend/src/components/mobile-site-redesign.test.js`

Preserve the current working tree and Tasks 1-2 output. Do not modify any other file.

## Requirements

1. Changes apply at `<=900px`; `>=901px` hover/focus mega-menu behavior and appearance remain unchanged.
2. Keep every shared navigation label, URL, image, active-path behavior, and same-page anchor destination.
3. In the mobile drawer, render the top-level destination link separately from an adjacent submenu toggle of at least 44 by 44px. Top-level rows are at least 52px and child links at least 44px.
4. Track one `openMobileMenuKey`; opening one submenu closes the previous one. On `/about/`, About is initially open when the drawer opens. Other routes default to their active group when applicable.
5. Each toggle owns the correct submenu with `aria-expanded` and `aria-controls`. Collapsed submenus are not displayed and cannot receive focus. Current about anchor keeps `aria-current="location"`.
6. The main trigger label dynamically switches between `打开主菜单` and `关闭主菜单` and exposes correct expanded state.
7. Escape closes the drawer, focus returns to the main trigger, the body's previous overflow/scroll position is restored, and Tab/Shift+Tab stay within the open drawer until it closes.
8. Menu transitions are 180ms to 220ms at most; reduced-motion removes displacement.
9. Follow TDD: add assertions, observe expected failure, implement, rerun focused tests and build.
10. Do not commit, reset, checkout, or revert. Do not modify navigation data, backend, API, or unrelated pages.

## Verification

```powershell
node --test frontend/src/components/site-header-submenu.test.js frontend/src/components/mobile-site-redesign.test.js
npm.cmd --prefix frontend run build
```

## Report

Write `.superpowers/sdd/about-mobile-b-task-3-report.md` with Changes made, Files changed, RED/GREEN evidence, self-review, and risks.

