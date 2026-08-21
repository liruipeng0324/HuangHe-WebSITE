# MySQL 与 Windows 生产部署设计

## 目标

让项目能够在生产环境使用 MySQL，同时保留 SQLite 作为本地开发回退，并提供可重复的 Windows 生产启动、静态资源映射和验收路径。

## 方案

- 数据库由 `DJANGO_DB_ENGINE` 选择：未设置时继续使用 SQLite；生产设置为 `mysql` 时读取 `DJANGO_DB_NAME`、`DJANGO_DB_USER`、`DJANGO_DB_PASSWORD`、`DJANGO_DB_HOST` 和 `DJANGO_DB_PORT`。
- 使用 Django 官方 MySQL 后端和 `mysqlclient` 驱动；不把数据库密码写入代码、提交记录或样例文件。
- 新增数据库连接契约测试，覆盖 SQLite 回退、MySQL 环境解析和生产环境缺少 MySQL 参数时的 fail-closed 行为。
- 提供 SQLite 备份、Django fixture 导出/导入和 MySQL 连接检查脚本；迁移顺序为备份、建库、迁移、导入、业务测试。
- 使用 Waitress 承载 Django WSGI；IIS/Nginx 负责 HTTPS、反向代理及 `/static/`、`/cable-assets/`、`/media/` 映射。
- 提供 Windows 启动脚本和代理配置模板，脚本只读取环境变量，不包含真实凭据。

## 边界

- 不删除或覆盖现有 `db.sqlite3`。
- 不自动创建远程 MySQL 数据库、DNS、TLS 证书或 IIS 站点；这些需要目标服务器权限。
- 不把 `runserver` 用作生产服务。
- 保留现有前端构建、Django API、CMS 数据和联系邮箱契约。

## 验收

- SQLite 默认模式下 Django 全量测试继续通过。
- MySQL 配置解析测试通过；没有数据库连接时不会伪造迁移成功。
- 前端全量测试、生产构建、Django 部署检查、迁移检查和静态收集通过。
- 真实 MySQL 可用后，连接检查、迁移、fixture 导入和 API/页面验收通过。
