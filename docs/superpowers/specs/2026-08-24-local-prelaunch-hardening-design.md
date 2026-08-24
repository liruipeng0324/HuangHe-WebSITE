# 本地上线前硬化设计

## 目标

在没有目标服务器、MySQL 实例和域名切换权限的前提下，完成所有可离线验证的上线前工作：修复依赖安全漏洞、补齐 HTTPS 反代契约、生成可交付的离线发布材料，并完成本地页面/API/静态资源验收。

## 范围与约束

- 不修改业务数据模型、公开 API 字段和前端视觉行为。
- 不在当前电脑上把 SQLite 或本地进程宣称为生产环境。
- 不操作旧域名、DNS、目标服务器、IIS、MySQL 或真实证书。
- 生产数据库仍由目标服务器执行；本地只校验迁移漂移、fixture、备份和发布材料。
- 生产反代只在明确由 IIS/ARR 设置并清理 `X-Forwarded-Proto` 时信任该请求头。

## 方案

1. 依赖安全：使用 npm 官方审计建议更新锁文件中的 `nanoid` 和 `postcss`，重新运行前端测试、构建和审计。
2. 反代安全：把 `DJANGO_TRUST_X_FORWARDED_PROTO=1` 写入生产运行手册和配置合同；保留默认关闭，避免非可信代理伪造 HTTPS 状态。
3. 发布材料：新增可重复执行的离线打包校验，包含源码、前端构建、`staticfiles`、迁移、fixture、IIS 模板、启动/停止脚本和校验清单，不包含密钥、`.venv`、`node_modules` 和本地数据库密码。
4. 本地验收：用 SQLite 临时服务验证首页、公开页面、CMS API、新闻 API、咨询接口和 `/static/`、`/cable-assets/` 路径；结果只作为本地证据。

## 验收标准

- `nanoid` 不低于 `3.3.18`，`postcss` 不低于 `8.5.26`，npm 高危审计为 0。
- 生产配置合同明确验证 `DJANGO_TRUST_X_FORWARDED_PROTO`，并能区分默认关闭和显式开启。
- 发布包校验通过，且包内没有 `.env`、密钥、密码、`db.sqlite3`、`.venv` 或 `node_modules`。
- 前端、Django、发布门禁、静态收集和本地 HTTP 验收全部通过。
- 报告中继续明确：真实 MySQL/IIS/HTTPS/DNS 仍待目标服务器阶段完成。
