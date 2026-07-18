# 黄鹤蓝白科技工业官网改版 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 将现有 Vue 3 官网升级为白底、六级蓝色阶、真实电缆素材驱动的科技工业官网，并保持独立根页面、咨询表单和移动端可用。

**Architecture:** 保留现有 Vite + Vue 3 单入口结构和 Django API，不引入新的路由框架。将首页、内部页、咨询抽屉、产品数据、公共导航和页脚拆分为职责明确的 Vue 组件；通过一个主题文件统一 Element Plus、Naive UI、PrimeVue 和自定义 CSS 的视觉令牌。

**Tech Stack:** Vue 3、Vite、Element Plus、Naive UI、PrimeVue、Django JSON API、现有本地电缆图片素材。

## Global Constraints

- 六种品牌色必须按由多到少使用：`rgb(236, 245, 255)`、`rgb(217, 236, 255)`、`rgb(198, 226, 255)`、`rgb(160, 207, 255)`、`rgb(121, 187, 255)`、`rgb(51, 126, 204)`。
- `rgb(51, 126, 204)` 负责主要按钮、当前导航、链接和重点数据；不将亮蓝大面积铺满页面。
- 组件库只允许使用 Element Plus、Naive UI、PrimeVue。
- 页面必须使用现有目录 `E:\Codex-Space\Web-Building\电缆素材照片` 中的真实产品素材作为第一优先级。
- 应用场景只使用五类：输配电工程、建筑配电、工业控制、架空输电、消防与特种用电。
- 保留 `/`、`/about/`、`/products/`、`/market/`、`/news/`、`/honors/`、`/contact/` 独立根页面。
- 联系表单继续提交到 `/api/contact-inquiries/`。
- 动效必须支持 `prefers-reduced-motion: reduce`，不使用持续闪烁、大幅弹跳或布局跳动。

---

## 文件边界

**创建：**

- `frontend/src/theme.css`：六级蓝色令牌、组件库覆盖变量、圆角、阴影、过渡和减少动效规则。
- `frontend/src/data/siteContent.js`：产品、应用场景、新闻、导航和企业信息数据。
- `frontend/src/components/SiteHeader.vue`：顶部工具栏、品牌区、导航、移动端菜单和咨询按钮。
- `frontend/src/components/SiteFooter.vue`：企业信息、快速链接、电话、地址和版权。
- `frontend/src/components/InquiryDrawer.vue`：在线咨询抽屉、表单提交、加载状态、成功和失败反馈。
- `frontend/src/components/ProductSystem.vue`：产品分类、筛选、产品卡片和产品咨询入口。
- `frontend/src/components/ApplicationScenarios.vue`：五类应用场景横向入口和响应式布局。
- `frontend/src/components/BrandStats.vue`：企业数据和进入视口后的计数动画。

**修改：**

- `frontend/package.json`：加入三个 Vue 3 组件库依赖和必要主题依赖。
- `frontend/src/main.js`：注册组件库、全局主题和 PrimeVue/Naive UI 配置。
- `frontend/src/App.vue`：改为页面编排和状态协调，移除大型内联产品、新闻和表单实现。
- `frontend/src/InternalPage.vue`：使用公共头部、产品/新闻/荣誉/联系页面数据和组件。
- `frontend/src/style.css`：调整为页面布局与工业风样式，删除旧深色主题规则。
- `frontend/src/contact.css`：改为联系页面的浅蓝布局和表单状态样式。
- `frontend/vite.config.js`：确认本地素材可以由 Vite 静态访问。

**测试和验证：**

- `frontend/src/data/siteContent.test.js`：验证产品分类、五类场景和根页面导航。
- `frontend/src/components/InquiryDrawer.test.js`：验证表单提交状态和错误状态。

## Task 1: 安装组件库并建立主题令牌

**Files:** 修改 `frontend/package.json`、`frontend/src/main.js`；创建 `frontend/src/theme.css`。

- [ ] 安装固定主版本依赖：`element-plus`、`naive-ui`、`primevue`、`@primevue/themes`。
- [ ] 在 `main.js` 注册 Element Plus、Naive UI provider 和 PrimeVue 配置。
- [ ] 在 `theme.css` 写入六级蓝色变量、文字色、边框、阴影、圆角和 `--hh-ease-standard`。
- [ ] 为三个组件库覆盖主色、按钮、输入框、卡片、分页和通知样式。
- [ ] 写入 `@media (prefers-reduced-motion: reduce)`，将过渡和动画时长归零。
- [ ] 运行 `npm install` 和 `npm run build`，确认依赖解析和基础构建通过。

## Task 2: 建立内容数据和本地素材映射

**Files:** 创建 `frontend/src/data/siteContent.js`、`frontend/src/data/siteContent.test.js`。

- [ ] 将产品数据集中为真实素材映射：10KV 电力电缆、35KV 电力电缆、低压电力电缆、控制电缆、架空绝缘导线、钢芯铝绞线、矿物绝缘电缆、布电线、预分支电缆。
- [ ] 图片路径统一指向 `电缆素材照片/处理后的图片` 或素材目录中对应文件，并通过 Vite 可访问路径验证。
- [ ] 创建五类应用场景数据，每项包含 `title`、`englishTitle`、`description`、`icon` 和关联产品分组。
- [ ] 创建独立根页面导航数据，导航项包含 `label`、`href`、`key` 和 `active` 判断所需信息。
- [ ] 为新闻、荣誉和企业信息提供可替换数据结构，不虚构未确认的数字和资质。
- [ ] 测试产品数量、五类场景数量、导航根路径和素材路径均有效。

## Task 3: 重建公共导航、页脚和咨询抽屉

**Files:** 创建 `SiteHeader.vue`、`SiteFooter.vue`、`InquiryDrawer.vue`；修改 `App.vue`、`InternalPage.vue`。

- [ ] 在 `SiteHeader.vue` 实现白色吸顶导航、品牌名称、七个根页面入口、当前页状态和移动端抽屉菜单。
- [ ] 在 `SiteFooter.vue` 实现联系方式、地址、快速链接、产品咨询按钮和备案信息。
- [ ] 在 `InquiryDrawer.vue` 使用 Naive UI 表单或输入组件，字段为姓名、电话、公司和需求描述。
- [ ] 提交时请求 `POST /api/contact-inquiries/`，显示提交中、成功、服务端失败和网络异常四种状态。
- [ ] 在提交按钮中加入加载状态，成功后清空表单并保留成功提示。
- [ ] 使用 Element Plus 或 Naive UI 的通知/消息组件，但所有颜色和圆角继承 `theme.css`。
- [ ] 测试导航链接、菜单关闭、抽屉关闭和表单错误状态。

## Task 4: 重建首页首屏和企业数据模块

**Files:** 创建 `BrandStats.vue`；修改 `App.vue`、`style.css`。

- [ ] 将首页首屏改为白底浅蓝背景的左右分栏：左侧企业名称、定位文案、两个 CTA；右侧真实产品或车间素材。
- [ ] 用 `rgb(236, 245, 255)` 作为首屏大背景，使用 `rgb(217, 236, 255)` 和 `rgb(198, 226, 255)` 做结构分区。
- [ ] 添加蓝色线缆轨迹和工业网格装饰，装饰只使用低对比度，不遮挡产品主体。
- [ ] `BrandStats.vue` 展示真实确认的数据；没有确认的数据使用描述性指标，不生成虚构数字。
- [ ] 使用 IntersectionObserver 让数据只在进入视口时计数一次，减少动效时长为 900–1400ms。
- [ ] 在移动端将首屏改为上下结构，产品图位于文案下方，按钮保持可点击尺寸。

## Task 5: 实现产品中心和应用场景

**Files:** 创建 `ProductSystem.vue`、`ApplicationScenarios.vue`；修改 `App.vue`、`InternalPage.vue`。

- [ ] 使用 PrimeVue `Card` 或 `DataView` 组织产品卡片，使用 Naive UI `Select`/`Tabs` 或 Element Plus 标签实现分类筛选。
- [ ] 产品卡片展示图片、名称、电压等级/产品标签、适用场景和技术咨询按钮。
- [ ] 产品分类只从数据文件读取，避免在模板中重复写产品内容。
- [ ] 首页应用场景采用“全幅浅蓝工业背景 + 中央标题 + 底部五项入口”。
- [ ] 五类入口为：输配电工程、建筑配电、工业控制、架空输电、消防与特种用电。
- [ ] 桌面端五等分，平板端两列，手机端单列或两列卡片；hover 只改变背景、边框和少量位移。
- [ ] 使用 PrimeVue `Galleria` 或自定义图片预览展示产品细节，不使用外部图片替代本地产品图。

## Task 6: 重建内部页面内容布局

**Files:** 修改 `InternalPage.vue`、`contact.css`、`style.css`。

- [ ] 所有内部页统一使用浅蓝页面头部、面包屑、中文标题、英文副标题和右侧图片。
- [ ] 关于页面展示企业介绍、发展历程、制造能力和车间素材。
- [ ] 产品页面复用 `ProductSystem.vue`，避免维护两套产品卡片。
- [ ] 市场页面展示服务区域、咨询流程和合作入口，不使用未确认的销售数字。
- [ ] 新闻页面使用 PrimeVue `Timeline` 或卡片列表，提供分类、日期、空状态和详情入口。
- [ ] 荣誉页面使用图片网格和 `Galleria` 预览，未确认的荣誉不展示为正式资质。
- [ ] 联系页面采用联系方式、在线表单、地图/品牌图三列布局，移动端改为垂直排列。

## Task 7: 动效、响应式和可访问性验收

**Files:** 修改 `frontend/src/theme.css`、`frontend/src/style.css`、`frontend/src/contact.css`。

- [ ] 统一 hover 过渡为 160–320ms，菜单/抽屉为 300–420ms，页面模块进入为 480–680ms。
- [ ] 产品卡片图片缩放不超过 `1.03`，不改变卡片尺寸，避免布局抖动。
- [ ] 为按钮、输入框、导航项和卡片添加键盘 focus 状态。
- [ ] 对所有图片补充有意义的 `alt` 文本；装饰图片设置为空 alt。
- [ ] 在 1440px、1024px、768px、390px 宽度下检查导航、产品网格、应用场景和联系表单。
- [ ] 在浏览器中开启减少动态效果设置，确认页面不再播放循环动画。

## Task 8: 构建和本地验收

**Files:** 修改涉及的前端文件；不新增业务范围外文件。

- [ ] 在 `frontend` 目录运行 `npm run build`，期望输出 `dist` 且无编译错误。
- [ ] 启动 Django 和 Vite/静态服务，访问每个根页面并确认 HTTP 状态正常。
- [ ] 点击每个顶部导航，确认不是单页面锚点而是独立路径。
- [ ] 在产品中心筛选至少三种产品，确认图片和文字同步变化。
- [ ] 提交一次有效咨询和一次无效表单，确认成功与校验状态可区分。
- [ ] 检查浏览器控制台无未处理的网络错误、组件警告或图片 404。
- [ ] 检查手机宽度下没有横向滚动条，桌面宽度下内容不超过最大宽度。

## Self-review

- 设计规范中的六级蓝色、三套组件库、五类应用场景、真实素材、独立根页面、咨询 API、流畅动效和响应式要求均已映射到任务。
- 已扫描计划中的占位符，没有未填内容标记。
- 数据结构先于组件实现，组件通过 `siteContent.js` 消费统一字段，避免产品和场景文案分散在多个模板。
- 当前目录没有 Git 仓库，因此计划中的提交步骤只能在后续用户初始化仓库后执行。
