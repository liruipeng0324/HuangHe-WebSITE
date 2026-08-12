# CMS Task 4 报告：Vue 内容加载、契约校验、单例缓存和静态回退

## 结果

DONE。新增 CMS 内容加载模块和 Vue 单例响应式封装；保留合法 CMS 空数组，不修改任何 Vue 组件、样式、动画、后端或 Git 状态。

## TDD 证据

### RED

先写入 `frontend/src/data/cmsContent.test.js`，生产模块尚不存在时运行：

```text
node --test frontend/src/data/cmsContent.test.js
```

结果：失败；`ERR_MODULE_NOT_FOUND` 指向缺失的 `frontend/src/composables/useSiteContent.js`，不是测试断言或解析错误。

### GREEN

实现 `cmsContent.js`、`useSiteContent.js` 和静态默认内容导出后运行：

```text
node --test frontend/src/data/cmsContent.test.js
```

结果：10 tests，10 pass，0 fail。

完整指定回归：

```text
node --test frontend/src/data/cmsContent.test.js frontend/src/data/siteContent.test.js frontend/src/data/newsData.test.js
```

结果：18 tests，18 pass，0 fail。

## 回退矩阵

| 情况 | `source` | `content` | `error` |
| --- | --- | --- | --- |
| 2xx + `schemaVersion === 1` + 六类顶层类型正确 | `cms` | 直接映射 `companyProfile`、`productCatalog`、`applicationScenarios`、`productCategories`、`honors`、`pageSections` | `null` |
| 合法 CMS 空数组 | `cms` | 空数组原样保留，不恢复静态数组 | `null` |
| 网络异常 | `fallback` | 完整静态默认六字段 | 原始异常对象 |
| 非 2xx（含 503） | `fallback` | 完整静态默认六字段 | `Error` |
| 非法 JSON | `fallback` | 完整静态默认六字段 | JSON 异常 |
| `schemaVersion` 非 1 | `fallback` | 完整静态默认六字段 | 契约校验 `Error` |
| 缺少字段或六类顶层类型错误 | `fallback` | 完整静态默认六字段 | 结构校验 `Error` |

`loadSiteContent(fetchImpl = fetch)` 缓存请求 Promise；并发和重复调用共用同一个 Promise，只发一次 `/api/site-content/` 请求。`resetSiteContentCache()` 仅作为测试导出，reset 后才建立新的请求。

`useSiteContent()` 返回 Vue 响应式单例，暴露 `content`、`loading`、`ready`、`error`、`source`，首次调用触发一次加载。

## 构建

```text
npm.cmd --prefix frontend run build
```

结果：Vite 8.1.4；292 modules transformed；exit code 0；`✓ built in 532ms`。

## 修改文件

- `frontend/src/data/cmsContent.js`
- `frontend/src/data/cmsContent.test.js`
- `frontend/src/composables/useSiteContent.js`
- `frontend/src/data/siteContent.js`：仅补齐 CMS 六字段静态默认导出（产品分类、`honors` 别名、页面区块、`defaultSiteContent`）。
- `.superpowers/sdd/cms-task-4-report.md`

未修改 Vue 组件、CSS、GSAP、后端、API 契约或 Git。

CONCERNS：无。
