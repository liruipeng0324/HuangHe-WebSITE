# Hero Carousel Navigation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 将 Hero 四项入口改为带真实 8 秒轮播进度与柔和图片过渡的线性导航。

**Architecture:** `App.vue` 维护轮播定时器和进度重启版本；`style.css` 负责 8 秒进度线、900ms 图片交叉淡化及响应式布局。点击任意栏目统一重置定时器，不再受 Hero 悬停状态影响。

**Tech Stack:** Vue 3、原生 CSS 动画、现有 GSAP 文案动画

## Global Constraints

- 不增加第三方依赖。
- 保留四项现有栏目文字、跳转关系和 Hero 图片。
- 支持 `prefers-reduced-motion`。
- 桌面端和移动端均持续自动轮播，点击后从所选项重新开始。

---

### Task 1: 轮播计时状态

**Files:**
- Modify: `frontend/src/App.vue`

**Interfaces:**
- Consumes: `currentSlide`, `selectSlide(index)`
- Produces: `resetAutoSlide()`, `progressVersion`

- [ ] **Step 1:** 使用 8000ms `setTimeout` 驱动自动轮播。
- [ ] **Step 2:** 手动点击时重新设置 8000ms，并递增 `progressVersion`。
- [ ] **Step 3:** 删除 Hero 悬停暂停状态和模板监听。
- [ ] **Step 4:** 保留快速点击时旧文案动画清理。

### Task 2: 导航视觉与进度条

**Files:**
- Modify: `frontend/src/style.css`

**Interfaces:**
- Consumes: `.hero-entry.active`, `.hero-image.active`
- Produces: `hero-entry-progress` CSS 动画

- [ ] **Step 1:** 增加每项左右内边距并延长当前项蓝线。
- [ ] **Step 2:** 将蓝线改为 8 秒线性进度动画。
- [ ] **Step 3:** 增加 900ms 图片交叉淡化、轻微缩放与减少动态效果规则。
- [ ] **Step 4:** 校准 900px 和 560px 响应式间距。

### Task 3: 验证

**Files:**
- Verify: `frontend/src/App.vue`
- Verify: `frontend/src/style.css`

- [ ] **Step 1:** 运行 `npm.cmd run build`，期望退出码 0。
- [ ] **Step 2:** 重启 8001 服务并检查首页返回 200。
- [ ] **Step 3:** 浏览器验证手动切换、自动切换、暂停续播和进度线状态。
