# Task 1 Brief — iPhone 15 Pro Mobile Redesign

## Goal

Implement the approved mobile-only redesign for the existing Vue site, centered on 393×852, while preserving all behavior and appearance at 901px and wider.

## Allowed modification scope

- `frontend/index.html`
- `frontend/src/style.css`
- `frontend/src/App.vue` only if necessary for mobile carousel semantics
- `frontend/src/components/SiteHeader.vue` only if necessary for menu scroll locking and cleanup
- `frontend/src/components/task1-responsive-shell.test.js` and one additional focused responsive test only if needed

## Prohibited scope

- No backend, data, content-copy, asset, dependency, desktop-rule, Git commit, or Git push changes.
- Do not modify `.superpowers/sdd/progress.md`.
- Do not revert or reformat unrelated user changes; other work already exists in the tree.

## Required behavior

1. Add `viewport-fit=cover` to the existing viewport meta.
2. Below 901px, account for `safe-area-inset-top`; target header visual height about 68px plus safe area.
3. Keep the mobile logo between 180px and 195px at 393px; menu button remains at least 44×44px; menu rows remain at least 48px.
4. Use a full-width mobile drawer. When open, prevent background scroll and restore it when closed/unmounted.
5. At phone width, use `100svh` for `.hero-stage` with compatible fallback; title uses `clamp(34px, 10vw, 40px)`; CTA height is about 52px.
6. `.hero-entries` must fit four equal columns without horizontal scrolling. Show primary labels and hide only secondary text at phone width. Preserve selection and progress behavior.
7. Below 901px, downstream home sections use natural content height, 20–24px horizontal padding, and roughly 64–72px vertical rhythm. Reduce over-tall media and footer composition without hiding contact or inquiry actions.
8. Mobile motion uses shorter 8–16px travel and 300–500ms duration where the existing implementation allows it; retain `prefers-reduced-motion`.
9. No page-level or nested horizontal overflow at 320×568, 375×812, 393×852, 430×932, or 852×393 landscape.
10. Desktop rules and computed layout at 1200px and 1440px remain untouched.

## TDD and verification

Read `C:\Users\Administrator\.codex\skills\test-driven-development\SKILL.md` before implementation. Add focused static tests first; run and record the expected RED. Implement minimally, then run:

```powershell
node --test frontend/src/components/task1-responsive-shell.test.js
node --test frontend/src/components/*.test.js frontend/src/data/*.test.js
```

From `frontend/`, run:

```powershell
npm.cmd run build
```

Inspect the diff to ensure every production change is mobile-scoped. If browser control is unavailable, report that honestly rather than claiming visual verification.

## Report

Write the complete report to `docs/superpowers/plans/2026-08-07-iphone15-pro-mobile-redesign-task-1-report.md`. Include changed files, RED evidence, GREEN totals, build result, desktop-isolation evidence, concerns, and one status: `DONE`, `DONE_WITH_CONCERNS`, `NEEDS_CONTEXT`, or `BLOCKED`.
