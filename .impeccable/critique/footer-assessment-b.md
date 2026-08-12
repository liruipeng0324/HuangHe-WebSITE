# Assessment B：SiteFooter 确定性检测与浏览器证据

审查范围：`frontend/src/components/SiteFooter.vue`，实时页面 `http://localhost:8000/products/?scenario=overhead-transmission#product-system`。

审查边界：本报告只包含 Assessment B 的机械检测与浏览器可复现证据；未读取 Assessment A，未做主观设计评分，未修改任何业务文件。

## 1. Impeccable detector

执行命令：

```powershell
node C:/Users/Administrator/.codex/skills/impeccable/scripts/detect.mjs --json frontend/src/components/SiteFooter.vue
```

结果：退出码 `0`，标准输出 `[]`，finding 数量 `0`。

| 项目 | 结果 |
| --- | --- |
| 扫描目标 | Vue markup：`frontend/src/components/SiteFooter.vue` |
| 命中规则 | 无 |
| 文件行号 | 无 |
| 明显假阳性 | 无；没有 detector finding 可供判定 |

说明：detector 未发现模式规则问题；它不测量实际渲染后的高度、触控几何或信息密度，因此不能据此否定下列浏览器实测。

## 2. 浏览器与复现方式

- 使用 Codex In-app Browser，新建独立审查标签页后访问目标 URL；未复用既有标签页。
- 将浏览器视口分别设为 `360×852`、`393×852`、`430×852`，等待页面稳定后，用只读 DOM 评估采集 `.site-footer` 的几何、交互元素、语义和计算样式；393px 状态另以原生浏览器截图目检页脚进入首屏。
- 页面实际可用 CSS 宽度分别为 345、378、415 px（滚动条占用其余宽度）；下表同时记录该事实，避免把 `innerWidth` 误当成布局宽度。

## 3. 移动端实际布局证据

| 设定视口 | `.site-footer` 实际宽度 | 页脚高度 | 占 852px 视口 | 分组 / 链接数 | 导航列数 | 横向溢出 |
| --- | ---: | ---: | ---: | --- | ---: | --- |
| 360×852 | 345px | 1286px | 150.9% | 6 / 21 | 2 | 无（`scrollWidth=clientWidth=345`） |
| 393×852 | 378px | 1277px | 149.9% | 6 / 21 | 2 | 无（`scrollWidth=clientWidth=378`） |
| 430×852 | 415px | 1282px | 150.5% | 6 / 21 | 2 | 无（`scrollWidth=clientWidth=415`） |

确定性结论：初始状态下，页脚在三个目标手机宽度均约为 **1.5 个完整屏幕高度**；21 个导航链接均未折叠，全部有布局框并以两列显示。该证据支持“移动端页脚内容量与垂直占用较大”的反馈，但未发现横向滚动或被裁切。

导航数据来源是 `footerNavigationGroups` 的六组：关于我们 6、产品中心 6、市场与服务 3、新闻资讯 1、荣誉资质 2、联系我们 3（合计 21）；来源见 `frontend/src/data/sectionNavigation.js:46-53`。模板在 `SiteFooter.vue:114-124` 对全部组及组内项目直接 `v-for` 渲染，当前没有折叠/渐进披露分支。

### 二维码展开状态

在 393×852 下激活“微信二维码”后：

- `.footer-social-mobile-grid` 可见，渲染 2 张卡（微信、抖音），网格高度 137px；
- 页脚从 1277px 升至 1426px，即 **167.4%** 的视口高度；
- 两个控件保持 `role="tab"` / `aria-selected`，但 DOM 中 `role="tabpanel"` 数量为 0，两个 tab 均没有 `aria-controls`；激活微信后显示的是两张二维码，而非仅微信面板。

对应实现位于 `SiteFooter.vue:72-82`、`SiteFooter.vue:106-111`。

## 4. 触控与可访问性几何

393px 初始状态含 26 个可交互元素：品牌首页链接 1、电话/邮箱链接 2、二维码按钮 2、导航链接 21。

| 元素类别 | 实测尺寸 | 结论 |
| --- | --- | --- |
| 21 个导航链接 | 每个 161×44px | 高度达到 44px；CSS 规则也明确设 `min-height: 44px`（`style.css:1726`）。 |
| 电话链接 | 338×21px（360px 时 305×21px，430px 时 360×21px） | 宽度足够但高度低于 44px 的常用移动触控建议。 |
| 邮箱链接 | 同电话链接 | 同上。 |
| 微信 / 抖音按钮 | 各 40×40px | 低于 44×44px 的常用移动触控建议；CSS 固定为 40px（`style.css:1784-1795`）。 |
| 品牌首页链接 | 393px 时 338×43px；360px 时 305×39px | 其高度在窄屏也略低于 44px。 |

可访问名称和结构：

- `<footer>` 是原生 `contentinfo` landmark；内部 `<nav aria-label="页脚导航">` 明确命名（`SiteFooter.vue:45,114`）。
- DOM 初始状态有 75 个后代元素，最大嵌套深度为 8；含 6 个 `h2` 组标题与 1 个 `h3` 社交标题。
- 21 个导航链接由可见文字提供名称；电话、邮箱链接有可见文本；二维码按钮有 `aria-label`；品牌标记图像的 `alt` 为“武汉市黄鹤电线电缆一厂有限公司商标”。
- 需修复的语义事实：当前 tablist/tabs 没有相应 tabpanel 或 `aria-controls`，且激活行为是展开两个二维码。这是 tab ARIA 模式与实际 disclosure 行为不一致，不是 detector finding。

## 5. 字体、颜色与可读性信号

实测计算样式：组标题 18px、导航 15px、电话/邮箱 14px、页脚版权/隐私行 10px。`footer-bottom` 的 10px 字号来自 `style.css:1891-1899`；在 360px 下该区因纵排高 68px，393/430px 下高 55px。

页脚背景为深蓝径向渐变叠加线性渐变（`style.css:1629-1635`）。计算色值为白色标题/联系人文字 `rgb(255,255,255)`，以及导航/底部辅助文字 `rgb(220,234,245)`。

基于线性渐变三个实色停靠点的对比度计算（未对上层径向渐变逐像素采样）：

| 前景色 | 对 `#071b31` | 对 `#061321` | 对 `#030b14` |
| --- | ---: | ---: | ---: |
| 白色（标题、联系人） | 17.35:1 | 18.70:1 | 19.78:1 |
| `rgb(220,234,245)`（导航、底部） | 14.16:1 | 15.26:1 | 16.13:1 |

颜色对比信号充足，未见基于底色的对比度失败；但 10px 的法律/辅助文本仍是小字号可读性风险，尤其在移动屏幕或系统文字缩放场景。

## 6. 最小修复建议（仅建议，未实施）

1. **P1 — 缩减初始高度：** 若验收目标是降低移动端页脚占用，优先调整 `SiteFooter.vue:114-124` 的 21 链接直出策略：保留关键入口，其他组改为可访问的按组展开（或“更多”入口）。这是唯一直接减少约 1.5 屏固定高度的手段；仅压缩间距会损害现有 44px 导航触控高度。
2. **P2 — 触控尺寸：** 为电话、邮箱和社交按钮提供至少 44px 的可点击块（可通过最小块高/内边距增加点击范围，避免仅放大图标）。
3. **P2 — QR 语义：** 二选一：将行为改为真实 tab + 唯一 `tabpanel` + `aria-controls`，或将按钮改为 disclosure（如 `aria-expanded` + 受控区域）；当前“两个 tab、零 tabpanel、一次展开两个卡”不符合 tab 模式。
4. **P3 — 辅助文本：** 将 `footer-bottom` 的 10px 字号提高到可读的移动端最小字号，且保持当前高对比色。

## 7. Overlay 与清理状态

| 项目 | 状态 / 证据 |
| --- | --- |
| 可变脚本注入 | 未尝试：本次 Browser API 文档明确 `playwright.evaluate(...)` 为只读；当前 tab 未暴露 DOM 写入、脚本注入或等价能力。 |
| 用户可见 overlay | **无**。没有把只读评估误报为注入成功。 |
| 回退证据 | 原生浏览器截图目检 + 只读 DOM 几何、样式、语义采样；上表均来自同一独立标签页。 |
| 临时 live server | 未启动，因此无需停止；现有 `localhost:8000` 未由本审查启动或修改。 |
| 审查标签页 | 已 finalize/关闭。 |
| 临时视口覆盖 | 已 reset。 |
| 业务文件 | 未修改。 |

## 8. 可复现步骤

1. 打开目标 URL，并将视口设为 360×852、393×852、430×852。
2. 在控制台或自动化 DOM 评估中读取 `.site-footer.getBoundingClientRect().height`，除以 `window.innerHeight`。
3. 读取 `.footer-link-group` 与 `.footer-links a` 的数量、`document.documentElement.scrollWidth/clientWidth`，并检查每个 `a, button` 的 bounding rect。
4. 在 393px 激活 `aria-label="微信二维码"` 的按钮，比较 `.site-footer` 高度、`.footer-social-mobile-grid` 的可见性与 `[role=tabpanel]` 数量。

