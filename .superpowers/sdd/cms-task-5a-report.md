# CMS Task 5A 报告：产品与应用场景组件接入

## 结果

产品与应用场景组件已接入 `useSiteContent()`。本次没有修改 `App.vue`、`InternalPage.vue`、其他组件、样式、后端、数据加载器或 Git 状态。

## 接入组件

- `frontend/src/components/ProductsHero.vue`
  - 通过 `useSiteContent()` 消费 `content.applicationScenarios`。
  - 保留 `activeScenario`、`home` props、`select-scenario` emit、场景 query 跳转、DOM 层级、class 和首页复用方式。
  - 仅为缺少标题、描述、图标或图片的记录提供局部展示默认值。
- `frontend/src/components/ProductSystem.vue`
  - 通过 `useSiteContent()` 消费 `content.productCatalog`、`content.applicationScenarios`、`content.productCategories`。
  - 将 API 字段映射为当前卡片需要的 `key`、`title`、`voltage`、`image`、`tags`、`featureList` 与分类字段。
  - 保留现有 props/emits、场景分类映射、产品筛选、分页、DOM/class 和 inquiry 事件；移除旧的整套 `fallbackProduct` 内容，仅保留局部展示默认值。
- `frontend/src/components/ApplicationScenarios.vue`
  - 通过 `useSiteContent()` 消费 `content.applicationScenarios`。
  - 保留 `context` prop、`select-scenario` emit、home/products 点击行为、DOM/class 与 GSAP 生命周期。

## TDD

### RED

先新增 `frontend/src/components/cms-product-content.test.js`，执行：

```text
node --test frontend/src/components/cms-product-content.test.js
```

结果：5 tests，2 pass，3 fail。失败原因是三个组件尚未使用 `useSiteContent()`，且 ProductSystem 仍保留旧 `fallbackProduct`。

### GREEN

完成最小组件接入后再次执行同一命令：

```text
node --test frontend/src/components/cms-product-content.test.js
```

结果：5 tests，5 pass，0 fail。

## 测试与构建

产品、数据及相关静态回归测试：

```text
node --test frontend/src/components/cms-product-content.test.js frontend/src/data/cmsContent.test.js frontend/src/data/siteContent.test.js frontend/src/data/product-images.test.js frontend/src/data/newsData.test.js frontend/src/components/home-product-entry-static.test.js frontend/src/components/task2-semantics-runtime.test.js frontend/src/components/task3-theme-performance.test.js frontend/src/components/task5-static.test.js frontend/src/components/task7-static.test.js
```

结果：47 tests，47 pass，0 fail。

组件测试集合：

```text
node --test (rg --files frontend/src/components | Where-Object { $_ -like '*.test.js' })
```

结果：151 tests，148 pass，3 fail。3 个失败均为既有范围外问题：`task1-responsive-shell.test.js` 的 footer/mobile header 断言，以及 `task6-static.test.js` 对 `InternalPage.vue` 既有邮箱字面量 `447635421@qq.com` 的断言；当前调用方邮箱为 `1084697549@qq.com`。本任务未修改这些文件。

构建：

```text
cmd /c npm.cmd run build
```

结果：Vite 8.1.4，294 modules transformed，exit code 0，built in 588ms。

## 修改文件

- `frontend/src/components/ProductsHero.vue`
- `frontend/src/components/ProductSystem.vue`
- `frontend/src/components/ApplicationScenarios.vue`
- `frontend/src/components/cms-product-content.test.js`
- `.superpowers/sdd/cms-task-5a-report.md`

## CONCERNS

本任务聚焦测试与构建均通过；完整组件集合仍受上述 3 个既有、非本任务文件的失败影响。
