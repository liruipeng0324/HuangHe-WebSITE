# Task 4 Report

Date: 2026-07-17

## Scope completed

- Created `frontend/src/components/BrandStats.vue`.
- Rebuilt the homepage hero in `frontend/src/App.vue` and wired in `BrandStats`.
- Replaced homepage external hero/data imagery with local cable/workshop assets from the workspace.
- Shifted homepage visual language to the approved blue token system.
- Removed the old homepage's dark hero treatment and hardcoded unverified numeric claims.
- Kept backend, data files, dependency set, and `frontend/src/InternalPage.vue` unchanged.

## Implementation details

### Homepage hero

- Replaced the previous dark split-screen hero with a light blue / white split layout.
- Used `/cable-assets/hero-cable.jpg` as the main visual.
- Added low-contrast grid/orbit decoration to preserve an industrial feel without obscuring the subject.
- Kept CTA behavior focused on product browsing and a scroll jump into the stats module.

### BrandStats module

- Added a dedicated `BrandStats.vue` component.
- Implemented one-time counter animation with `IntersectionObserver`.
- Supported reduced motion via `prefers-reduced-motion`.
- Limited displayed values to counts verifiable from current frontend content:
  - product catalog count
  - application scenario count
  - root navigation count
  - service highlight count

### Styling

- Reworked `frontend/src/style.css` around the approved blue palette and light surfaces.
- Extended `frontend/src/theme.css` with homepage-specific semantic tokens while preserving shared UI token mapping.
- Preserved shared shell, inquiry drawer, footer, and internal page styling compatibility.

### Local assets used

- `frontend/public/cable-assets/hero-cable.jpg`
- `frontend/public/cable-assets/workshop-floor.jpg`
- `frontend/public/cable-assets/power-grid.jpg`

These were copied from the local `电缆素材照片` directory so the homepage no longer depends on external image URLs.

## Files changed

- `frontend/src/App.vue`
- `frontend/src/components/BrandStats.vue`
- `frontend/src/components/task4-static.test.js`
- `frontend/src/style.css`
- `frontend/src/theme.css`
- `frontend/public/cable-assets/hero-cable.jpg`
- `frontend/public/cable-assets/workshop-floor.jpg`
- `frontend/public/cable-assets/power-grid.jpg`
- `.superpowers/sdd/task-4-report.md`

## Verification

### Static regression check

Command:

`node --test frontend/src/components/task4-static.test.js`

Result:

- 4 tests passed
- 0 failed

Validated:

- homepage wires `BrandStats`
- local cable assets are used
- legacy unverified homepage numbers are absent from `App.vue`
- blue token usage remains present

### Production build

Command:

`npm.cmd --prefix frontend run build`

Result:

- build succeeded
- Vite production bundle emitted successfully

## Notes / concerns

- Build produced a non-blocking Vite chunk-size warning because the main JS bundle remains large. This predates the requested homepage-only scope and does not stop the production build.
- I did not modify `InternalPage.vue`, backend code, or data source files, per instruction.
- No commit was created.
