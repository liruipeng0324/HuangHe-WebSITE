# 首页普通内容区 Reveal 动画设计

## 目标

参考 CableTech 首页的“自然滚动 + 进入视口触发一次”的节奏，为本项目首页补齐普通内容区的分组入场动画，同时保留现有吸附和已保护动画。

## 已确认边界

- 不修改 Hero 区现有动画。
- 不修改 SiteHeader 导航动画。
- 不修改 ProductsHero 应用场景动画。
- 不修改 MarketNetwork 地图动画。
- 不新增关于我们数字的滚动动画，数字只保留现有 `animateCounter` 计数。
- 不接管滚轮，不新增 pin，不将动画进度绑定到滚轮进度。
- 不新增背景白色遮罩或改变现有内容、图片和 API 合同。

## 视觉方向

动画使用有限的方向差异来表达内容层级：

- 关于我们标题组：轻微左入和淡入。
- 关于我们正文与图片：正文下入，图片右入。
- 新闻标题组：左入；新闻主卡和事件行：下入并按序错开。
- 首页 Footer：品牌信息、导航组、社交区域分组下入。

统一参数范围：位移 16–36px，时长 0.4–0.7s，`power3.out`，stagger 0.06–0.1s。移动端缩小位移和错开间隔。元素一旦完成进入动画，向上回滚时不重新隐藏，避免页面闪烁。

## 技术方案

继续使用项目已有 GSAP、`createGsapContext`、`prefersReducedMotion` 和 IntersectionObserver 模式，不新增依赖，不重启滚动吸附实现。每个首页内容组件在 `onMounted` 中创建作用域内 timeline，在 `onBeforeUnmount` 中 revert/disconnect。

- `BrandStats.vue`：补充 kicker、标题、claim、CTA 的入场；保留现有媒体、正文、统计卡片和数字计数流程，不向数字值添加第二条时间轴。
- `NewsHighlights.vue`：保留现有标题、主卡和时间线容器动画，补充事件行的轻量 stagger；异步新闻加载和 fallback 不变。
- `App.vue`：为首页 Footer 建立独立作用域动画；移除无实际挂载目标的 `home-contact-cta` 选择器，避免创建无效 ScrollTrigger。Hero 和首页吸附生命周期保持不变。

## 可访问性与失败安全

- `prefers-reduced-motion: reduce` 时直接呈现最终状态。
- 动画只作用于 `autoAlpha`、`x`、`y`，不动画布局属性。
- 动画上下文和观察器在卸载时清理。
- DOM 默认内容不依赖 JavaScript 才可见；动画初始化只负责进入态。

## 验收标准

1. 首页继续使用原有吸附，Hero、导航、应用场景、地图无新增或改动的动画逻辑。
2. 关于我们标题、正文、图片和 CTA 可在进入视口时自然出现；数字仍按原有计数器显示。
3. 新闻主卡和时间线事件行按序出现，页面不存在新增白色遮罩。
4. Footer 在接近视口时分组进入，链接、二维码和联系方式可正常使用。
5. 桌面端、移动端和减少动效路径均有覆盖；组件卸载后无残留 GSAP/Observer。
