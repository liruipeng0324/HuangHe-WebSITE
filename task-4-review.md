# Task 4 Review

Date: 2026-07-17

## Overall verdict

Task 4 is substantially compliant with the brief. The homepage hero, local imagery usage, blue token system, low-contrast decoration, one-time stat animation, reduced-motion handling, and mobile stacked layout are all implemented and verified in the current codebase. The requested test command and production build both pass.

I did not find a blocker that would justify a Critical or Important failure for Task 4 as currently delivered.

## Evidence checked

- Brief: `.superpowers/sdd/task-4-brief.md`
- Report: `.superpowers/sdd/task-4-report.md`
- Code:
  - `frontend/src/App.vue`
  - `frontend/src/components/BrandStats.vue`
  - `frontend/src/components/task4-static.test.js`
  - `frontend/src/style.css`
  - `frontend/src/theme.css`
  - `frontend/public/cable-assets/`
- Verification commands:
  - `node --test frontend/src/components/task4-static.test.js`
  - `npm.cmd --prefix frontend run build`

## Spec compliance

### 1. White background + light-blue left/right hero

Pass.

`frontend/src/App.vue` now renders a split hero with text/CTA on the left and imagery on the right. `frontend/src/style.css` uses a white base with light-blue gradients:

- `var(--hh-blue-50)` in the hero background
- white/light-blue panels in the visual area
- mobile media queries collapse the layout to one column

### 2. Local assets only for the homepage visuals

Pass.

Homepage visuals reference only:

- `/cable-assets/hero-cable.jpg`
- `/cable-assets/workshop-floor.jpg`
- `/cable-assets/power-grid.jpg`

Those files exist under `frontend/public/cable-assets/`. The static test also checks that old external sources are absent from `App.vue`.

### 3. Six-level blue token system

Pass.

`frontend/src/theme.css` defines the six approved blue levels:

- `--hh-blue-50`
- `--hh-blue-100`
- `--hh-blue-200`
- `--hh-blue-300`
- `--hh-blue-400`
- `--hh-blue-500`

`frontend/src/style.css` uses those tokens across hero, panels, borders, accents, and decoration.

### 4. Low-contrast decorative treatment

Pass.

The hero and stats module use grid/orbit/overlay decoration with low-alpha blues and thin borders. The effect is visible in code and does not dominate the main imagery.

### 5. Remove unverified numeric claims

Pass for Task 4 scope.

`frontend/src/App.vue` no longer contains the previously called-out hardcoded claims. The stat module derives counts from existing frontend collections instead of inventing area/headcount/revenue/year numbers. The static test explicitly checks for removal of legacy homepage number strings.

### 6. IntersectionObserver one-time count animation

Pass.

`frontend/src/components/BrandStats.vue`:

- creates an `IntersectionObserver`
- triggers the animation once
- disconnects the observer after intersection
- guards re-entry with `hasAnimated`
- keeps durations within the briefed range

### 7. `prefers-reduced-motion`

Pass.

There are two layers of support:

- component logic bypasses counting animation when reduced motion is requested
- global CSS shortens animations/transitions under `@media (prefers-reduced-motion: reduce)`

### 8. Mobile stacked layout

Pass.

At `max-width: 900px`, the hero/stats/support sections switch to single-column layout. At `max-width: 700px`, card sizing and image heights are adjusted further for touch/mobile use.

### 9. Do not change `InternalPage` / backend / data

No violation found in the reviewed Task 4 implementation path.

The homepage work is isolated to `App.vue`, `BrandStats.vue`, CSS, test coverage, and local assets. I did inspect `frontend/src/InternalPage.vue` because you asked for review context, but I found no Task 4 dependency on modifying it.

## Code quality

Overall code quality is good for the scope:

- structure is clear and scoped to homepage-only work
- `BrandStats.vue` is cohesive and reusable
- animation logic is easy to follow
- token usage is consistent
- build remains green

The main gap is test depth rather than implementation correctness.

## Issues

### Critical

None.

### Important

None.

### Minor

1. `frontend/src/components/task4-static.test.js` is mostly presence-based.

It confirms file wiring, token references, local asset paths, and removal of several legacy strings, but it does not verify:

- the mobile stacked layout behavior
- actual one-time observer behavior
- reduced-motion runtime behavior
- that decoration remains visually low-contrast

This is acceptable for a lightweight static regression test, but it leaves some important UI behavior covered only by code inspection.

2. `frontend/src/components/BrandStats.vue` does not cancel in-flight `requestAnimationFrame` callbacks on unmount.

This is low risk because the animation is short and one-shot, but explicit RAF cleanup would make the component slightly more defensive.

3. The production build still emits a large-chunk warning.

This is not caused by Task 4 specifically and does not fail the build, but it remains a maintainability signal worth tracking separately.

## Verification results

### Static test

Command:

`node --test frontend/src/components/task4-static.test.js`

Result:

- 4 passed
- 0 failed

### Production build

Command:

`npm.cmd --prefix frontend run build`

Result:

- build succeeded
- Vite emitted a non-blocking chunk-size warning

## Final assessment

Task 4 meets the requested implementation and acceptance points. I would mark it as approved, with only minor follow-up suggestions around stronger UI-behavior tests and optional animation cleanup hardening.
