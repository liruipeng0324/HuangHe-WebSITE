# About 页面移动端布局重设计规范

## 范围与硬约束

- <=900px only；>=901px不变。
- 保留68px头部、single h1、reduced-motion、工业蓝、文案数据。
- 禁止后端/API/数据/图片/Header/其他页面/Codex配置；Header 只保留现有68px头部，不得修改。
- 不允许TBD，禁止提交、推送或派生代理。

## 真实文件

实现与测试只涉及：

- `frontend/src/components/AboutPage.vue`
- `frontend/src/components/CompanyTimeline.vue`
- `frontend/src/components/OrganizationChart.vue`
- `frontend/src/components/ProductionEquipment.vue`
- `frontend/src/style.css`
- `frontend/src/components/mobile-site-redesign.test.js`
- `frontend/src/components/about-diagram-fit.test.js`

## 布局要求

### Timeline

timeline保留六边形卡：每行1张、300-320px、首卡24-32px、卡间16-20px、左侧线和节点、尖角不压字。移动规则只能在 `max-width: 900px` 生效；卡片内容完整可读，桌面样式不变。

### Organization

organization：董事长单列→总经理单列→部门两列；无裁切。保持节点文案、连接关系和现有数据，移动布局不得产生水平溢出。

### Capacity

capacity：桌面四列表格，移动记录卡，数据/字段/顺序不变，无横滚/断词。移动端只改变呈现结构，不删除、重排或改写任何数据。

### Equipment / testing

equipment/testing：保留两列图片与lightbox，移动隐藏箭头圆点且不留焦点。图片、lightbox 内容与交互语义保持不变；`>=901px` 的箭头、圆点和两列布局不变。

## 验收基线

在 360/393/430 宽度检查无裁切、横滚、断词和焦点残留；在桌面 1280/1440 宽度确认视觉与行为不变。实现完成后按计划运行相关 `node --test` 及 `npm.cmd run build`。
