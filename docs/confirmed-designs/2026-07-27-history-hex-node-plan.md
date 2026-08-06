# History Hex Node Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** 先交付可独立验收的黄鹤蓝六边形历程节点组件，再使用该组件组装九节点历程图。

**Architecture:** 将节点形状、内容和状态封装在 `HistoryHexNode.vue` 中，`CompanyHistory.vue` 只负责数据、轨道布局和动画编排。节点组件不包含轨道逻辑，避免形状调整影响整体时间线。

**Tech Stack:** Vue 3、CSS、GSAP、Node test runner、Vite。

## Global Constraints

- 保留九个确认年份。
- 颜色只使用黄鹤蓝色阶。
- 一个年份只对应一个节点和一条内容。
- 第一阶段只验收六边形组件，确认后才组装整图。
- 所有变更继续记录到 `docs/confirmed-designs`。

---

### Task 1: 独立六边形节点组件

**Files:**
- Create: `frontend/src/components/HistoryHexNode.vue`
- Modify: `frontend/src/style.css`
- Test: `frontend/src/components/about-page-static.test.js`

**Interfaces:**
- Consumes: `year: String`、`title: String`、`description: String`、`featured: Boolean`
- Produces: `HistoryHexNode` Vue 组件

- [ ] 写静态测试，验证组件声明四个属性并输出年份、标题、说明。
- [ ] 运行 `node --test src/components/about-page-static.test.js`，确认新测试先失败。
- [ ] 实现标准六边形节点，普通和重点状态只使用黄鹤蓝色阶。
- [ ] 在 `CompanyHistory.vue` 中临时渲染节点组件，检查 1999 和 2020 两种状态。
- [ ] 再次运行静态测试，预期全部通过。
- [ ] 运行 `npm.cmd run build`，预期 Vite 构建成功。

### Task 2: 九节点折线历程图

**Files:**
- Modify: `frontend/src/components/CompanyHistory.vue`
- Modify: `frontend/src/style.css`
- Test: `frontend/src/components/about-page-static.test.js`

**Interfaces:**
- Consumes: `HistoryHexNode`
- Produces: 九节点横向折线历程图

- [ ] 写测试，验证九个年份各渲染一次且使用 `HistoryHexNode`。
- [ ] 运行测试，确认在整图实现前失败。
- [ ] 使用九个独立组件构建上下交错布局。
- [ ] 添加黄鹤蓝折线轨道、空心圆环、虚线和对应详情。
- [ ] 增加轨道、节点、圆环和详情的顺序动画。
- [ ] 增加移动端纵向折线布局与 reduced-motion 降级。
- [ ] 运行测试和生产构建，预期全部通过。

### Task 3: 视觉验收与记录

**Files:**
- Modify: `docs/confirmed-designs/2026-07-27-history-hex-node-design.md`

- [ ] 在 1280px 桌面宽度检查九节点是否完整可读。
- [ ] 在 390px 移动宽度检查节点、轨道和文字是否溢出。
- [ ] 核对年份与事件映射。
- [ ] 记录最终节点尺寸、轨道宽度、动画时长与验收结果。
