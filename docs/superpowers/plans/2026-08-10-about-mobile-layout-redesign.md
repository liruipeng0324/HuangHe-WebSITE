# About 页面移动端布局重设计实施计划

**目标：** 在 <=900px 完成 About 页面移动布局适配，并保持 >=901px 现状不变。

**架构：** 以现有 Vue 3 组件和 `style.css` 为边界，仅增加移动媒体规则及必要模板分支；沿用现有文案、数据、工业蓝、lightbox 与 reduced-motion。`AboutPage.vue`、`style.css` 有共享写入，任务按顺序执行。

**技术栈：** Vue 3 + Vite、现有 CSS/GSAP/PrimeVue、Node 内置测试、npm 构建。

## 全局约束

- <=900px only；>=901px不变。
- 保留68px头部、single h1、reduced-motion、工业蓝、文案数据。
- 真实文件：`frontend/src/components/AboutPage.vue`、`CompanyTimeline.vue`、`OrganizationChart.vue`、`ProductionEquipment.vue`、`frontend/src/style.css`、`frontend/src/components/mobile-site-redesign.test.js`、`about-diagram-fit.test.js`（后两个均位于 `frontend/src/components/`）。
- 禁止后端/API/数据/图片/Header/其他页面/Codex配置；不允许TBD，禁止提交、推送、派生代理。

### 任务1：timeline（CSS +必要template）

**文件边界：** 修改 `frontend/src/components/CompanyTimeline.vue` 与 `frontend/src/style.css` 的 timeline 移动样式，必要时只调整 timeline 模板；测试仅改 `frontend/src/components/mobile-site-redesign.test.js`。禁止触碰数据、文案和桌面规则。

- [ ] RED：补充 900px 以下单列、300-320px、首卡24-32px、卡间16-20px、左线节点及尖角避字断言。运行 `node --test frontend/src/components/mobile-site-redesign.test.js`，预期 FAIL。
- [ ] GREEN：实现上述移动规则并保持六边形卡；再次运行 `node --test frontend/src/components/mobile-site-redesign.test.js`，预期 PASS。

### 任务2：organization（template + CSS）

**文件边界：** 修改 `frontend/src/components/OrganizationChart.vue`、必要的 `frontend/src/components/AboutPage.vue` 模板和 `frontend/src/style.css`；测试改 `frontend/src/components/about-diagram-fit.test.js`。禁止改节点数据、连接关系及 Header。

- [ ] RED：增加董事长单列→总经理单列→部门两列、无裁切和无水平溢出断言。运行 `node --test frontend/src/components/about-diagram-fit.test.js`，预期 FAIL。
- [ ] GREEN：实现移动模板/CSS布局，保持桌面不变；运行同一命令，预期 PASS。

### 任务3：capacity（template + CSS）

**文件边界：** 修改 `frontend/src/components/AboutPage.vue` 的 capacity 模板和 `frontend/src/style.css`；测试改 `frontend/src/components/about-diagram-fit.test.js`。桌面继续四列表格，移动改为记录卡；禁止改数据、字段、顺序，禁止横滚和断词。

- [ ] RED：增加桌面四列、移动记录卡、字段顺序及无横滚/断词断言。运行 `node --test frontend/src/components/about-diagram-fit.test.js`，预期 FAIL。
- [ ] GREEN：实现移动记录卡并保留桌面四列表格及全部字段；运行同一命令，预期 PASS。

### 任务4：equipment/testing（CSS/必要template）

**文件边界：** 修改 `frontend/src/components/ProductionEquipment.vue` 的必要模板和 `frontend/src/style.css`；测试改 `frontend/src/components/mobile-site-redesign.test.js`。保留两列图片与 lightbox；移动隐藏箭头圆点且不留焦点，桌面不变。

- [ ] RED：增加移动控件隐藏、不可聚焦、两列图片/lightbox保留断言。运行 `node --test frontend/src/components/mobile-site-redesign.test.js`，预期 FAIL。
- [ ] GREEN：实现移动控件不可见且不进入焦点序列，同时保留 lightbox；运行同一命令，预期 PASS。

## 最终验证

- [ ] 运行 `node --test frontend/src/components/mobile-site-redesign.test.js frontend/src/components/about-diagram-fit.test.js`。
- [ ] 运行 `npm.cmd run build`。
- [ ] 浏览器检查 360/393/430 与桌面 1280/1440；确认 68px 头部、single h1、reduced-motion、工业蓝、文案数据及桌面不变。
- [ ] 不提交、不推送。
