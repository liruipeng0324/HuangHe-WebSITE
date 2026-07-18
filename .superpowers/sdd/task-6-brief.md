# Task 6: 重建内部页面内容布局

**Files:** 修改 `frontend/src/InternalPage.vue`、`frontend/src/contact.css`、`frontend/src/style.css`。

- 所有内部页统一使用浅蓝页面头部、面包屑、中文标题、英文副标题和右侧本地图片。
- 关于页面展示企业介绍、发展历程、制造能力和车间素材。
- 产品页面复用 ProductSystem.vue 和 ApplicationScenarios.vue，不维护第二套产品卡片。
- 市场页面展示服务区域、咨询流程和合作入口，不使用未确认销售数字。
- 新闻页面提供分类、日期、空状态和详情入口。
- 荣誉页面使用图片网格/预览，不把未确认内容展示为正式资质。
- 联系页面采用联系方式、在线表单、地图/品牌图三列布局，移动端垂直排列。
- 保持 InquiryDrawer 与 Django API 连接，不修改后端、package 或数据文件。
- 运行 `npm.cmd --prefix frontend run build` 和新增静态测试，报告写入 `.superpowers/sdd/task-6-report.md`。
