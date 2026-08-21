---
target: mobile homepage
total_score: 25
max_score: 40
na_heuristics: 
p0_count: 0
p1_count: 4
timestamp: 2026-08-19T03-28-34Z
slug: frontend-src-app-vue
---
## Design Specificity Verdict

这不是模板化的首页：黄鹤电缆的工业场景、六类应用场景、武汉总部与国内/东南亚网络地图，形成了明确的品牌和业务识别。问题是移动端把多个桌面级沉浸屏都按“一屏一个故事”处理，四个内容屏同时使用全视口容器，导致手机上更像连续的展示装置，而不是一条可快速浏览、可转化的首页叙事。

## Design Health Score

| # | Heuristic | Score | Key Issue |
|---|---|---:|---|
| 1 | Visibility of System Status | 3/4 | 首屏轮播进度和应用场景选中态可见；新闻加载/后端内容是否精选对用户不透明。 |
| 2 | Match System / Real World | 4/4 | 电缆制造、配电场景、地图网络与工业视觉高度匹配业务。 |
| 3 | User Control and Freedom | 2/4 | Hero 每 8 秒自动切换，没有暂停；移动端应用场景存在选中后才展示详情的隐含规则。 |
| 4 | Consistency and Standards | 2/4 | Hero、关于、应用、市场、新闻的容器规则不完全一致，移动端仍沿用桌面式沉浸框架。 |
| 5 | Error Prevention | 3/4 | 主要入口和 CTA 文案明确；新闻无精选图时会静默使用通用背景图。 |
| 6 | Recognition Rather Than Recall | 3/4 | 标题、导航和六个场景易识别，但场景卡的 active 状态及后续动作不够自解释。 |
| 7 | Flexibility and Efficiency of Use | 2/4 | 用户需要连续滚动经过多个满屏区块才能到达新闻/咨询；缺少移动端快速跳转或区块摘要。 |
| 8 | Aesthetic and Minimalist Design | 2/4 | 工业视觉有辨识度，但全屏、外框、背景图和密集信息叠加后纵向节奏偏重。 |
| 9 | Error Recovery | 2/4 | 地图和新闻虽有部分代码兜底，但地图缺少明确的用户可见失败态，新闻 fallback 不解释内容状态。 |
| 10 | Help and Documentation | 2/4 | 自动轮播、场景选择、地图是否可交互均没有轻量提示。 |
| **Total** |  | **25/40** | **视觉方向正确，但移动端结构和内容治理未达到发布级稳定性。** |

## Overall Impression

首页的品牌氛围和内容资产是强项，首屏也有明确的四个入口。移动端的核心问题不是“缺少视觉”，而是“每一块都想占满一屏”：关于区需要长文与数据，应用区需要六个场景，市场区需要地图和业务 CTA，新闻区又有图文卡片。结果是用户在手机上阅读成本高，市场区还有被固定高度和隐藏溢出裁掉底部内容的风险；新闻首屏的质量又取决于后台是否设置精选字段。

## What's Working

- 首页四个 Hero slide 都有明确的业务入口，`.hero-entry` 使用按钮和 `aria-pressed`，进度条能表达当前轮播状态。
- 应用场景由 CMS 提供，当前接口返回 6 个场景；手机端已经采用 3×2 概览，而不是把 6 个入口做成长列表。
- `prefers-reduced-motion` 在 Hero、应用场景、市场和新闻动画中有处理；菜单按钮、CTA、导航项也基本符合触控尺寸要求。
- 市场网络使用真实地图、武汉总部和国内/海外路线，内容不是抽象的装饰性网络图。
- 首页新闻通过 `/api/news/` 接后端，接口当前 200 且返回 2 条已发布记录，断网时仍有本地 fallback。

## Priority Issues

### [P1] 市场区的固定一屏与内容实际高度冲突

**Evidence:** `frontend/src/style.css:10222-10232` 在移动端给所有首页内容屏设置 `min-height: 100svh`；`frontend/src/style.css:10301-10310` 又给 `.home-screen` 同时设置 `height: 100svh`。市场组件自身在 `frontend/src/style.css:5046` 使用 `overflow: hidden`，而移动端还包含标题、路线、两个 CTA、地图画布和审图号。

**Why it matters:** 这些内容的自然高度明显高于一部手机的一屏，尤其地图画布移动端最高可到 `58svh`。固定高度配合隐藏溢出会让地图、审图号或底部动作在部分手机地址栏状态下不可见，用户无法确认是否还有内容。

**Fix:** 移动端只保留 `min-height: 100svh`，将 `height` 改为 `auto`，并让市场区 `overflow: visible`。地图采用受控比例或“地图摘要 + 查看服务网络”入口；桌面端才保留一屏展示。

### [P1] 四个内容屏都按满屏处理，手机阅读路径过长

**Evidence:** 后端 `/api/site-content/` 当前返回 `about`、`application-scenarios`、`market-network`、`news-events` 四屏，四屏移动高度均为 `100vh`；前端 `App.vue:83-131` 按 CMS 顺序渲染它们，CSS 在 `frontend/src/style.css:10270-10310` 将配置高度落为实际高度。

**Why it matters:** 393×852 下，用户至少要连续经过关于、应用、市场、新闻四个屏幕，才能接触到完整新闻和咨询入口。内容密度与全屏留白的关系不稳定：有的区块被压缩，有的区块出现“为了填满一屏”的空白。

**Fix:** 建议只让 Hero 和应用场景保留沉浸式一屏；关于、市场、新闻切换为自然高度。移动端顺序改为“简短企业证明 → 6 个场景 → 服务网络摘要 → 最新新闻 → 咨询”，每屏顶部提供轻量章节标识，不使用滚轮劫持。

### [P1] 应用场景的 active 交互不够自解释

**Evidence:** `frontend/src/components/ApplicationScenarios.vue:40-42` 在手机端默认选中第一项；`frontend/src/components/ApplicationScenarios.vue:669-704` 对非 active 卡隐藏图标、英文、副文案和描述，对 active 卡才显示完整内容；首页场景点击处理在 `ApplicationScenarios.vue:112-139` 中还会阻止 active 卡直接跳转，只有 CTA 才导航。

**Why it matters:** 视觉上六个入口都像同级卡片，但只有一个承担详情展示；用户需要先猜“点卡片是切换背景、展开内容，还是进入产品”，而 active 卡在移动端背景透明，选中反馈不够强。

**Fix:** 保留 3×2 概览，但给 active 项加入明确的边框/编号强调和“已选 · 查看产品”辅助标签；卡片点击只负责切换预览，单独的 CTA 负责跳转。若不需要预览，则移动端直接做六项等权链接，避免隐藏内容产生状态歧义。

### [P1] 新闻首屏依赖后台精选字段，当前内容治理不足

**Evidence:** 当前 `/api/news/` 返回 2 条已发布新闻，`isFeatured` 均为 `false`，`image` 均为空。`frontend/src/components/NewsHighlights.vue:10-11` 会在没有精选项时把第一条记录当作 featured；`NewsHighlights.vue:82` 再回退到通用 `/cable-assets/power-grid.jpg`。

**Why it matters:** 首页展示的是“最新一条新闻 + 通用电网图”，不是运营明确选择的重点新闻；标题叫“新闻与活动”，但后台当前只有新闻记录，没有活动数据，内容品牌与模块名称不完全一致。

**Fix:** 后台至少维护一条 `is_featured=true` 的新闻并上传独立封面图；建议增加 `content_type: news|event`、`cover_image`、`homepage_visible` 和 `sort_order`，让首页明确区分重点新闻、最新资讯和活动。没有精选内容时，前端显示真实的“暂无重点活动/查看全部新闻”状态，不要静默复用通用背景图。

### [P2] 8 秒自动轮播打断移动端阅读

**Evidence:** `frontend/src/App.vue:22` 固定 `slideDuration = 8000`，`.hero-entry.active i` 在 `frontend/src/style.css:3213` 执行 8 秒进度动画；当前没有暂停/播放或“停止自动播放”控件。

**Why it matters:** 用户在手机上刚读到标题或描述，内容可能自动替换；进度条表达了变化，却没有给用户控制权。

**Fix:** 首次交互、聚焦、触摸或页面不可见时暂停；增加 44px 的暂停按钮或明确的轮播分页；自动播放只在用户未交互时继续，`prefers-reduced-motion` 继续保持静态。

### [P2] 首页视觉层级仍有“每区一个容器”的重复感

**Why it matters:** 关于、市场、新闻都有外框/背景图/阴影，应用场景还有独立的 shell 边界。手机屏幕窄，边框和背景纹理会与标题争夺第一注意力。

**Fix:** 首页移动端只保留一个区块级边界，其他区块用背景色和留白分隔；市场地图作为唯一主视觉，新闻卡片减少阴影和圆角层级。

## Persona Red Flags

### Jordan：第一次访问的采购/项目用户

- 能看懂“产品、市场、新闻”的入口，但会被连续满屏区块拖慢，难以快速判断公司是否能承接自己的项目。
- 新闻首页是否有重点内容取决于后台是否标记精选，视觉上无法解释为什么这条新闻被放大。

### Riley：回访的业务/渠道用户

- 需要快速拨打咨询或查看服务网络，但必须滚过关于和应用场景才能到达市场 CTA。
- 地图和路线是有价值的业务证据，但如果被固定高度裁切，反而降低信任感。

### Casey：手机单手浏览、对动效敏感的用户

- 3×2 场景概览方向正确，但 active 状态和卡片动作不够明显，容易误触或不知道下一步。
- 8 秒轮播和多区块进入动画增加认知负担，建议默认让用户掌控节奏。

## Minor Observations

- 手机端 header 已预留 `--hh-mobile-header-height`，Hero 最终规则也有 `padding-top`，当前没有发现首屏文案必然被固定头部遮挡的静态证据；仍应在 393×852 和带安全区的 iPhone 机型上实测。
- 首页的 `html.home-scroll-snap` 与移动端 `scroll-snap-type: none !important` 同时存在，移动端最终会禁用 snap；行为安全，但实现意图不够清晰。
- 地图、背景图和新闻图使用懒加载/解码属性，方向正确；应补充图片失败时的可视化兜底与可读文本。
- 当前产品中心不在首页 CMS 屏幕序列内；若业务希望首页直接展示产品，需在 CMS 增加独立入口或保持现状并强化 Hero/场景跳转，不建议重复插入完整产品目录。

## Questions to Consider

- 移动端首页的第一转化目标是“查看产品”、 “项目咨询”还是“拨打电话”？这个答案决定 CTA 应该固定在首屏还是靠近市场区。
- 后台是否能稳定提供精选新闻封面与活动数据？如果能，首页可以保留“新闻与活动”双列叙事；如果不能，应将模块更名为“最新资讯”。
- 是否接受市场与新闻自然超过一屏？建议接受自然高度，以完整性优先，而不是把地图和动作强行压入 100svh。
