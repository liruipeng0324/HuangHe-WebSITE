---
target: homepage MarketNetwork mobile section
total_score: 22
max_score: 36
na_heuristics: 10
p0_count: 0
p1_count: 3
timestamp: 2026-08-12T03-10-44Z
slug: frontend-src-components-marketnetwork-vue
---
## Design Health Score

| Heuristic | Score | Finding |
|---|---:|---|
| Visibility of system status | 3/4 | Map decode and route activation are handled; no user-facing map loading/error state. |
| Match system / real world | 3/4 | Wuhan-to-national-to-Southeast Asia story is clear, but map labels are mostly decorative on mobile. |
| User control and freedom | 2/4 | CTAs exist, but the map has no user-controlled focus or alternate text view. |
| Consistency and standards | 3/4 | Typography, blue/red route language, and button patterns match the site. |
| Error prevention | 2/4 | Hard-coded map coordinates can drift if the source asset changes; no data validation path. |
| Recognition rather than recall | 3/4 | Route console and four facts explain the section without requiring map interpretation. |
| Flexibility and efficiency | 2/4 | Mobile users get a long linear read with no shortcut to contact or coverage detail. |
| Aesthetic and minimalist design | 2/4 | The section is visually clean, but repeated route console + facts + map creates long vertical repetition. |
| Error recovery | 2/4 | No visible fallback if map asset/decode fails. |
| Help and documentation | n/a | Not required for this marketing surface. |

Total: 22/36 (61%, Acceptable).

## Design Specificity

The Wuhan-centered network narrative and red/blue route system are product-specific. The mobile result currently feels like a desktop map story stacked vertically: the map is visually important but low in semantic utility because domestic labels are hidden below 700px, while the route console and four facts repeat the same message.

## Priority Issues

### [P1] Mobile map is a low-information visual block

Location: `frontend/src/components/MarketNetwork.vue:136-161`, `frontend/src/style.css:4530-4551`, `4761`.

Domestic node labels are hidden on mobile, leaving users with dots, lines, and a large map image. Keep the map as a visual proof point, but add a compact accessible coverage list or legend that exposes domestic and overseas destinations in text.

### [P1] The section asks users to parse three versions of the same story

Location: `MarketNetwork.vue:168-189`.

The headline, route console, four fact rows, and map each restate “湖北 → 全国 → 海外”. On a 393px viewport this produces a 1,359px section before the map is even considered. Make the route console the single narrative spine, compress facts into a two-column evidence strip, and move the map behind a “查看网络节点” disclosure or after the CTA.

### [P1] Primary conversion is too late in the mobile reading path

Location: `MarketNetwork.vue:189`, `style.css:4580`, `4757-4760`.

The two 56px actions appear after 4 facts. Put “项目咨询” immediately after the intro or make it sticky in the section footer; keep “招商合作” as the secondary action.

### [P2] Map trust and resilience are under-specified

Location: `MarketNetwork.vue:136`, `81-87`.

The map has a precise approval number and asset dependency but no visible loading/failure fallback. Add a text fallback coverage panel when the image fails, preserve the approval note, and keep the map fact source auditable.

### [P2] Copy and route labels need one plain-language pass

Location: `MarketNetwork.vue:173-186`.

“国内网络 / 东南亚市场” is understandable but the four fact labels are dense on small screens. Use a short label plus supporting line, e.g. “全国覆盖 / 产品销售网络” and “东南亚出口 / 马来西亚、新加坡、越南”.

## Positive Findings

- 360/393/430px browser checks showed no document horizontal overflow.
- CTA targets measured 56px high at all three widths.
- `prefers-reduced-motion` disables route drawing and panel transition.
- The map approval number is present and the detector reported no findings for the component.

## Personas

- Jordan: understands the headline quickly, but must infer what the map dots mean because mobile domestic labels are hidden.
- Casey: has to traverse a long section before reaching the consultation action; the route console and facts are repeated context.
- Riley: can encounter a blank/failed map without a visible alternative coverage representation.

## Questions

- Should the mobile primary goal be “证明覆盖范围” or “进入项目咨询”？
- Is the map required to be interactive, or can it become a visual proof point with a concise text coverage list?
- Should “30+ 驻外办事处” remain a homepage claim, or be maintained as CMS-backed data?
