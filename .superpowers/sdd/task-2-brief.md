# Task 2: 建立内容数据和本地素材映射

**Files:** 创建 `frontend/src/data/siteContent.js`、`frontend/src/data/siteContent.test.js`。

- 将产品数据集中为真实素材映射：10KV 电力电缆、35KV 电力电缆、低压电力电缆、控制电缆、架空绝缘导线、钢芯铝绞线、矿物绝缘电缆、布电线、预分支电缆。
- 图片路径优先指向 `电缆素材照片/处理后的图片` 或素材目录中对应文件，并使用 Vite 可访问的 `/cable-assets/...` 形式；如果静态目录还未接入，只创建数据和测试，不修改 vite 配置。
- 创建五类应用场景数据：输配电工程、建筑配电、工业控制、架空输电、消防与特种用电。每项包含 `title`、`englishTitle`、`description`、`icon` 和关联产品分组。
- 创建独立根页面导航数据，导航项包含 `label`、`href`、`key`。
- 为新闻、荣誉和企业信息提供可替换数据结构，不虚构未确认的数字和资质。
- 测试产品数量、五类场景数量、导航根路径、字段完整性和素材路径格式。

全局约束：

- 不修改现有业务组件、后端或 package 配置。
- 不使用外部图片 URL 作为产品素材。
- 应用场景只能是五类：输配电工程、建筑配电、工业控制、架空输电、消防与特种用电。
- 当前目录没有 Git 仓库，不执行 commit。

报告要求：将完成情况、修改文件、测试命令/输出和 concerns 写入 `E:\Codex-Space\Web-Building\.superpowers\sdd\task-2-report.md`，最终只返回 DONE、测试摘要和 concerns。
