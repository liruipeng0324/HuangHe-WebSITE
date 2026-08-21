# Homepage Reveal Motion Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 为首页关于我们、新闻活动和 Footer 增加参考 CableTech 的一次性 Reveal 动画，同时保护 Hero、导航、应用场景、地图和数字计数。

**Architecture:** 复用现有 GSAP、`createGsapContext`、`prefersReducedMotion` 和 IntersectionObserver。BrandStats 与 NewsHighlights 继续负责各自组件内的作用域时间轴；App.vue 只为首页 Footer 建立独立作用域。不会新增滚轮接管、scrub、pin 或依赖。

**Tech Stack:** Vue 3 `<script setup>`、GSAP、ScrollTrigger、IntersectionObserver、Node TAP 静态契约测试、Vite。

## Global Constraints

- 不修改 Hero、SiteHeader、ProductsHero 应用场景和 MarketNetwork 地图的动画代码。
- 不新增关于我们数字滚动动画；保留 `animateCounter`。
- 不新增页面级滚轮接管、pin 或 scrub。
- 只动画 `autoAlpha`、`x`、`y` 和必要的 stagger；动画必须在卸载时清理。
- `prefers-reduced-motion` 必须直接显示最终状态。

---

### Task 1: 建立首页动画契约测试

**Files:**
- Create: `frontend/src/components/homepage-reveal-motion.test.js`
- Test: `frontend/src/components/homepage-reveal-motion.test.js`

**Interfaces:**
- Consumes: `BrandStats.vue`, `NewsHighlights.vue`, `App.vue` source text.
- Produces: 静态契约，约束新增 Reveal 目标和保护边界。

- [ ] **Step 1: Write the failing test**

测试必须断言：

```javascript
assert.match(brandStats, /brand-stats-panel > \.kicker/)
assert.match(brandStats, /about-claim/)
assert.match(brandStats, /about-more/)
assert.match(newsHighlights, /news-desk-event-row/)
assert.match(appSource, /home-site-footer/)
assert.match(appSource, /footerCtx/)
assert.match(brandStats, /animateCounter/)
assert.doesNotMatch(brandStats, /counter.*scrollTrigger|scrollTrigger.*counter/s)
assert.doesNotMatch(appSource, /home-contact-cta/)
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test src/components/homepage-reveal-motion.test.js`

Expected: FAIL because the new heading/CTA/footer contracts are not yet present in the current source.

- [ ] **Step 3: Commit the failing test**

```powershell
git add -- frontend/src/components/homepage-reveal-motion.test.js
git commit -m "test: define homepage reveal motion contract"
```

### Task 2: 补齐关于我们和新闻动画

**Files:**
- Modify: `frontend/src/components/BrandStats.vue`
- Modify: `frontend/src/components/NewsHighlights.vue`
- Test: `frontend/src/components/homepage-reveal-motion.test.js`

**Interfaces:**
- Consumes: Task 1 static contracts and existing component timelines.
- Produces: 组件内一次性 Reveal，保留现有数字计数和新闻数据流程。

- [ ] **Step 1: Write the minimal implementation**

在 BrandStats 现有 timeline 开头加入标题组：

```javascript
const heading = rootEl.value.querySelectorAll('.brand-stats-panel > .kicker, .brand-stats-panel > h2, .about-claim')
const cta = rootEl.value.querySelector('.about-more')
timeline.fromTo(heading, { autoAlpha: 0, x: -20 }, { autoAlpha: 1, x: 0, duration: 0.45, stagger: 0.06 })
  .fromTo(cta, { autoAlpha: 0, y: 18 }, { autoAlpha: 1, y: 0, duration: 0.45 }, '-=0.12')
```

保留现有 `animateCounter` 循环和统计卡片时间轴，不向数字对象添加 ScrollTrigger 或第二条 counter timeline。

在 NewsHighlights 现有 timeline 中增加事件行：

```javascript
.fromTo('.news-desk-event-row', { autoAlpha: 0, y: 16 }, {
  autoAlpha: 1,
  y: 0,
  duration: 0.42,
  stagger: 0.08,
}, '-=0.12')
```

- [ ] **Step 2: Run focused test**

Run: `node --test src/components/homepage-reveal-motion.test.js`

Expected: PASS for BrandStats and NewsHighlights contracts.

### Task 3: 增加首页 Footer 分组 Reveal

**Files:**
- Modify: `frontend/src/App.vue`
- Test: `frontend/src/components/homepage-reveal-motion.test.js`

**Interfaces:**
- Consumes: existing `createGsapContext`, `scrollFadeInAll`, home lifecycle and `SiteFooter` root class forwarding.
- Produces: `.home-site-footer` scoped context, with cleanup in App unmount.

- [ ] **Step 1: Write the minimal implementation**

在首页 Footer 调用处增加 `home-site-footer` class，并在首页挂载后创建独立 context：

```javascript
let footerCtx = null
const footer = document.querySelector('.home-site-footer')
footerCtx = createGsapContext(footer, () => {
  scrollFadeInAll('.footer-brand, .footer-link-group, .footer-social--desktop', footer, {
    fromY: 22,
    stagger: 0.1,
    start: 'top 88%',
  })
})
```

在卸载时调用 `footerCtx?.revert()`。删除当前页面级 `home-contact-cta` 无效选择器，保留吸附绑定、Hero timeline 和 reduced-motion 逻辑。

- [ ] **Step 2: Run focused test**

Run: `node --test src/components/homepage-reveal-motion.test.js`

Expected: PASS with Footer selector and cleanup contract.

### Task 4: Full verification and build

**Files:**
- Modify: no additional source files.
- Test: `frontend/src/components/homepage-reveal-motion.test.js`, full frontend suite.

- [ ] **Step 1: Run focused tests**

Run: `cmd /c npm.cmd test -- src/components/homepage-reveal-motion.test.js`

Expected: the new homepage reveal contract passes.

- [ ] **Step 2: Run full frontend tests**

Run: `cmd /c npm.cmd test`

Expected: no new failures; report any pre-existing baseline failure separately.

- [ ] **Step 3: Run build and diff checks**

Run: `cmd /c npm.cmd run build` and `git diff --check`

Expected: Vite exits 0 and diff check produces no whitespace errors.

- [ ] **Step 4: Review protected zones**

Run: `git diff -- frontend/src/components/ProductsHero.vue frontend/src/components/MarketNetwork.vue frontend/src/components/SiteHeader.vue`

Expected: no diff in protected components.

- [ ] **Step 5: Commit implementation**

```powershell
git add -- frontend/src/App.vue frontend/src/components/BrandStats.vue frontend/src/components/NewsHighlights.vue frontend/src/components/homepage-reveal-motion.test.js
git commit -m "feat: add homepage reveal motion"
```
