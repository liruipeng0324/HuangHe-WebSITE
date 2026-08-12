---
target: mobile products navigation / lower scenario nav and active product submenu
total_score: 24
max_score: 40
na_heuristics: 
p0_count: 0
p1_count: 3
timestamp: 2026-08-11T02-35-09Z
slug: localhost-products
---
# Mobile products navigation critique

## Design Health Score

| # | Heuristic | Score | Key Issue |
|---|---|---:|---|
| 1 | Visibility of System Status | 3 | Active scenario is clear through `aria-pressed`, blue tint, and underline, but the same state is repeated in several layers. |
| 2 | Match System / Real World | 3 | Chinese scenario labels are understandable; emoji and uppercase English labels add translation noise. |
| 3 | User Control and Freedom | 3 | Scenario buttons and menu disclosure can be changed or closed. |
| 4 | Consistency and Standards | 2 | Header submenu and product-section scenario navigation duplicate the same six choices with different layouts. |
| 5 | Error Prevention | 3 | Scenario selection is constrained to valid buttons; no destructive action is present. |
| 6 | Recognition Rather Than Recall | 3 | Labels are visible, but repeated headings force users to re-parse the current context. |
| 7 | Flexibility and Efficiency | 2 | Six direct choices are available, but there is no compact switcher or progressive disclosure path. |
| 8 | Aesthetic and Minimalist Design | 1 | The mobile scenario grid is 2 columns by 3 rows and repeats context in the heading and catalog header. |
| 9 | Error Recovery | 3 | Users can switch scenarios without leaving the page; no visible failure state was observed. |
| 10 | Help and Documentation | 1 | The interface does not explain whether the header submenu or the lower scenario nav is the primary selector. |
| **Total** |  | **24/40** | **Acceptable — significant information-architecture reduction is warranted.** |

## Design Specificity Verdict

The product language is specific to an industrial cable catalog, but the mobile navigation pattern is category-interchangeable: six emoji-labeled tiles, repeated English microcopy, and a second set of the same choices in the header drawer. The blue active treatment fits the product, while the emoji icons and duplicated labels weaken the authored industrial system.

The deterministic detector returned 0 findings for `ProductSystem.vue` and `SiteHeader.vue`; this is a clean markup/anti-pattern scan, not evidence that the information architecture is concise. Browser evidence found no horizontal page overflow and no console errors.

## Overall Impression

The active state is easy to find, but the page makes a simple decision feel like three decisions: choose a scenario in the header, choose it again in the lower grid, then read the same scenario in the heading and catalog header. On a 390px viewport the lower scenario nav consumes about 228px, while the active product submenu makes the mobile drawer about 776px tall. The single biggest opportunity is to establish one compact scenario switcher and remove repeated context.

## What's Working

- The lower scenario controls are native buttons with `aria-pressed`, so the active scenario is programmatically announced.
- The selected scenario uses a restrained blue background and bottom rule that matches the site's industrial blue system.
- Touch targets are generous at roughly 164×70px in the lower grid; the page has no horizontal overflow at 390px.

## Priority Issues

### [P1] Two navigation surfaces expose the same six scenarios

**Why it matters:** Users see the same decision in the header submenu and again immediately below the product hero. This increases scan time and makes the information architecture feel unfinished.

**Fix:** Choose one source of truth. On the products page, make the lower scenario switcher primary and reduce the header product submenu to direct section navigation, or keep the header switcher and remove the lower duplicate. Do not keep both fully expanded.

**Suggested command:** `$impeccable distill`

### [P1] The lower mobile nav is too tall for a single decision

**Why it matters:** At 390px it is 2 columns × 3 rows and approximately 228px tall, pushing the actual product cards below the fold before the user has seen the catalog.

**Fix:** Replace the 2×3 card grid with a 56–64px horizontal scenario rail showing the active item plus the next 2–3 items, or a single “切换应用场景” disclosure that opens a compact 2-column sheet. Remove the large tile backgrounds on mobile.

**Suggested command:** `$impeccable adapt`

### [P1] Current context is repeated four times

**Why it matters:** `架空输电` appears in the selected tile, “选择适合架空输电的产品”, `CURRENT SERIES / 架空导线`, and `10kV及1KV架空导线`. The repetition reads as visual padding rather than useful orientation.

**Fix:** Keep one strong Chinese heading and one compact product count. On mobile hide `PRODUCT CENTER` and `CURRENT SERIES / ...`, and let the scenario rail carry the switch affordance.

**Suggested command:** `$impeccable clarify`

### [P2] Header product submenu adds a second tall 6-link stack

**Why it matters:** Opening the menu auto-expands the active product submenu to about 436px; the drawer reaches about 776px and requires long thumb travel.

**Fix:** Remove the submenu intro image and English caption on mobile, keep six 44px links in a compact two-column list, or leave the submenu collapsed until the user explicitly requests it. Do not auto-open the active submenu if the lower scenario rail is already visible.

**Suggested command:** `$impeccable layout`

### [P2] Emoji + English microcopy compete with Chinese labels

**Why it matters:** Emoji icons have inconsistent visual weight and the uppercase labels (`PRODUCT CENTER`, `CURRENT SERIES`, product keys) create a second reading language on a narrow screen.

**Fix:** On mobile remove the emoji from the scenario rail or replace them with one consistent line icon style; hide English eyebrow/code labels except where they are needed for product identification.

**Suggested command:** `$impeccable quieter`

## Cognitive Load

Six of eight checklist items fail: single focus, chunking, visual hierarchy, one thing at a time, minimal choices, and progressive disclosure. Grouping and working-memory continuity pass. This is high cognitive load for a simple scenario-selection task.

## Persona Red Flags

### Casey — distracted mobile user

The 228px lower selector and 776px menu drawer consume most of the first viewport. Casey must scroll past navigation before seeing the product card and repeat the same choice if they opened the header menu first.

### Jordan — first-timer

Jordan sees six icon-plus-label choices, then the same scenario in a large heading and two catalog labels. The UI does not explain the relationship between “应用场景”, “当前系列”, and the product cards, so the first action is less obvious than it should be.

### Sam — accessibility-dependent user

The scenario buttons expose `aria-pressed` and remain keyboard reachable, which is good. However, six buttons plus the duplicate header submenu create a long linear focus path, and visual grouping does not communicate that the two surfaces are duplicates.

## Minor Observations

- No page-level horizontal overflow was observed at 390px; console errors were 0.
- Lower-nav buttons are larger than the minimum touch target, so the problem is density and hierarchy rather than tap accuracy.
- The active blue rule is useful and should be retained in the compact version.

## Questions to Consider

- Should the products page keep the lower scenario rail as the single primary switcher, with the header product submenu reduced to links only?
- Would you prefer a compact horizontal rail, or one “切换应用场景” button that opens a two-column sheet?
- On mobile, should the active product submenu start collapsed, or should it remain open without the image and English intro?
