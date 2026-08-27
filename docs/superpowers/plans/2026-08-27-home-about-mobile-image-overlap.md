# 首页关于我们移动端图片遮挡修复实施计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use `subagent-driven-development` or `executing-plans` to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 修复首页移动端“关于我们”区块因固定视口高度导致的图片被“应用场景”区块覆盖问题，同时保持 PC 端布局、图片资源和后端内容不变。

**Architecture:** 仅在移动端为 `.home-main > .about-section` 恢复内容驱动高度，覆盖当前对所有 `home-screen` 统一设置的 `100svh`。图片继续作为关于区块的正常网格行参与文档流，不新增 JS、不调整 CMS 数据；通过静态回归测试和 393/430px 浏览器几何检查验证区块边界。

**Tech Stack:** Vue 3、Vite、CSS、Node.js `node:test`、Django CMS 内容接口、浏览器运行时几何检查。

## Global Constraints

- 只修改移动端 CSS 和移动端回归测试，不改变 PC 端规则。
- 不修改 `BrandStats.vue` 的内容、图片地址、后端模型、API 或 CMS 数据。
- 不删除公司简介、指标、CTA 或关于图片。
- 430×932 和 393×852 下图片必须完整显示，应用场景区必须排在图片之后。
- 保持现有工业蓝视觉系统、圆角、图片比例和滚动行为。

---

### Task 1: 为移动端关于区块增加失败回归测试

**Files:**
- Create: `frontend/src/components/homepage-about-layout.test.js`
- Test target: `frontend/src/style.css`

**Interfaces:**
- Consumes: `frontend/src/style.css` 中移动端关于区块规则。
- Produces: 一个可独立运行的 CSS 合同测试，确保后续改动不会再次将关于区块锁定为视口高度。

- [ ] **Step 1: Write the failing test**

```js
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, it } from 'node:test'

const stylePath = path.resolve(import.meta.dirname, '..', 'style.css')
const styleSource = readFileSync(stylePath, 'utf8').replaceAll('\r\n', '\n')

describe('homepage about mobile layout', () => {
  it('lets the About section grow with its image instead of clipping into the next screen', () => {
    const marker = '/* Mobile about flow guard */'
    const markerIndex = styleSource.lastIndexOf(marker)
    assert.notEqual(markerIndex, -1, 'missing the authoritative mobile about flow guard')

    const mobileRule = styleSource.slice(markerIndex)
    assert.match(mobileRule, /@media \(max-width:\s*900px\)/)
    assert.match(mobileRule, /\.home-main\s*>\s*\.about-section\s*\{[\s\S]*height:\s*auto;/)
    assert.match(mobileRule, /\.home-main\s*>\s*\.about-section\s*\{[\s\S]*min-height:\s*0;/)
    assert.match(mobileRule, /\.home-main\s*>\s*\.about-section\s*\{[\s\S]*overflow:\s*visible;/)
  })
})
```

- [ ] **Step 2: Run the test to verify it fails**

Run from `E:\Codex-Space\Web-Building-D`:

```powershell
Set-Location frontend
npm run test:focused -- src/components/homepage-about-layout.test.js
```

Expected: FAIL because the new `Mobile about flow guard` marker does not exist yet.

### Task 2: 只在移动端解除关于区块的固定高度

**Files:**
- Modify: `frontend/src/style.css` immediately after the authoritative mobile `.home-main > .home-screen` rule near lines 10281–10286.

**Interfaces:**
- Consumes: 当前 `.home-main > .home-screen` 的移动端 `height: var(--home-screen-mobile-height)` 规则。
- Produces: 内容驱动的移动端关于区块高度；后续应用场景区从关于图片之后开始布局。

- [ ] **Step 1: Add the narrow mobile override**

```css
/* Mobile about flow guard */
@media (max-width: 900px) {
  .home-main > .about-section {
    height: auto;
    min-height: 0;
    overflow: visible;
  }
}
```

规则必须放在统一 `home-screen` 高度规则之后，使同等选择器优先级下的后置规则覆盖 `height: 100svh`。不调整 `.about-media` 当前 260px 高度，避免把布局问题误改成图片比例问题。

- [ ] **Step 2: Run the focused test**

```powershell
Set-Location frontend
npm run test:focused -- src/components/homepage-about-layout.test.js
```

Expected: PASS。

### Task 3: 构建并做移动端几何验收

**Files:**
- Read-only verification: `frontend/src/components/BrandStats.vue`, `frontend/src/style.css`, `/` 页面。

- [ ] **Step 1: Build the frontend**

```powershell
Set-Location frontend
npm run build
```

Expected: Vite build succeeds and emits `frontend/dist` without CSS parse errors。

- [ ] **Step 2: Verify real browser geometry at 393×852 and 430×932**

在本地首页分别设置两个移动视口，等待图片加载后执行以下只读检查：

```js
(() => {
  const about = document.querySelector('section.about-section')
  const media = about?.querySelector('.brand-stats-media')
  const next = document.querySelector('section.application-scenarios')
  const box = (element) => {
    const rect = element.getBoundingClientRect()
    return { top: rect.top, bottom: rect.bottom, height: rect.height }
  }

  return {
    about: box(about),
    media: box(media),
    next: box(next),
    noOverlap: media.getBoundingClientRect().bottom <= next.getBoundingClientRect().top + 1,
    contentFits: about.scrollHeight <= about.clientHeight + 1,
  }
})()
```

Expected:

- `noOverlap` is `true` at both widths.
- `contentFits` is `true` or the section has no clipped descendant; the about image remains fully visible.
- `next.top` is at or below the about section's actual content bottom.
- No horizontal scrollbar appears; `document.documentElement.scrollWidth <= document.documentElement.clientWidth`。

- [ ] **Step 3: Run the related frontend test set**

```powershell
Set-Location frontend
npm run test:focused -- src/components/homepage-about-layout.test.js src/components/mobile-site-redesign.test.js src/components/homepage-visual-refinement-static.test.js
```

Expected: all selected tests PASS。

- [ ] **Step 4: Run the mechanical UI detector once on the changed target**

```powershell
Set-Location E:\Codex-Space\Web-Building-D
node C:\Users\Administrator\.codex\skills\impeccable\scripts\detect.mjs --json frontend/src/style.css
```

Expected: no new high-severity layout, overflow or responsive findings attributable to this change。

## Self-review

- 需求覆盖：已覆盖图片完整显示、移动端限定、应用场景不覆盖、PC 端不变、后端内容不变。
- 变更边界：只需 `style.css` 和一个 CSS 回归测试，不需要触碰 Vue、Django、CMS 或图片资源。
- 关键风险：如果把全局 `.home-screen` 改为 `height: auto`，会影响首页其他屏幕；因此方案只覆盖 `.about-section`。
- 验收核心：不能只看 `body` 是否出现横向滚动，必须直接比较关于图片底部与下一段区块顶部的运行时几何位置。
