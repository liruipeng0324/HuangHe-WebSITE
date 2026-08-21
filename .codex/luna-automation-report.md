# Luna 自动化发布契约报告

日期：2026-08-19

## 状态

已完成本机可验证的发布脚本与部署契约修复。未修改 frontend、Django 业务代码、数据库模型迁移或服务器实际环境；未提交、重置或清理其他人的工作区改动。

## 改动摘要

- `scripts/backup-sqlite.ps1`
  - 默认将项目根目录 `media/` 与 SQLite 备份放入同一批次输出。
  - 增加 `-MediaSource` 和 `-MediaOutputDirectory` 可选参数。
  - 目标已存在、媒体源不是目录、或目标位于媒体源内部时 fail-closed；不删除已有目标。
- `scripts/export-sqlite-fixtures.ps1`
  - 增加媒体源/目标参数，默认生成与 fixture 同名 stem 的 `-media` 批次目录。
  - fixture 与媒体目标均拒绝覆盖；导出失败时仅清理本次生成的 fixture 文件。
- `scripts/import-mysql-fixtures.ps1`
  - 增加 `-MediaSource`、`-MediaDestination`；省略源时自动查找 fixture 同目录的 `<fixture-stem>-media`。
  - 在 migrate/flush/loaddata 前检查媒体目标，避免已有媒体目录被覆盖；成功导入 fixture 后复制媒体。
- `scripts/start-production.ps1`
  - 与发布门禁一致地要求 `DJANGO_DEBUG` 为安全值、`DJANGO_SECRET_KEY` 非空且去空格后至少 50 字符，并要求非空 hosts/数据库引擎。
- `web.config.example`
  - HTTPS 请求在 `{HTTPS}=ON` 时设置 `HTTP_X_FORWARDED_PROTO=https`，并保留普通 HTTP 代理 fallback。
  - 明确 `DJANGO_SECURE_SSL_REDIRECT=1` 的 Waitress 进程契约及 IIS URL Rewrite server-variable allowlist 前置条件。
- `docs/deployment/mysql-windows-runbook.md`
  - 补充 media 批次、导入参数、目标保护和 HTTPS 转发说明。

## TDD 证据

### RED

命令：

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\scripts\deployment-config.test.ps1
```

结果：退出码 `1`。首个失败为 `scripts/backup-sqlite.ps1` 缺少 `MediaSource`，证明新增媒体契约在实现前确实能捕获缺口。

第二轮 HTTP fallback 断言的 RED 命令相同，结果退出码 `1`，失败信息为 `IIS configuration is missing the HTTP fallback proxy rule.`。

### GREEN

命令：

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\scripts\deployment-config.test.ps1
```

结果：退出码 `0`，输出 `deployment configuration contract passed`。

## 其他验证

- `powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\scripts\check-release.test.ps1`：退出码 `0`，输出 `check-release fail-fast probe passed`。
- PowerShell parser 检查五个脚本：退出码 `0`，输出 `PowerShell parse passed`。
- 真实 SQLite fixture 导出 smoke test（临时媒体源、临时输出，完成后清理）：退出码 `0`，fixture 与 `site-fixtures-test-media/proof.txt` 均生成。
- 部署测试同时验证了 SQLite 备份媒体复制、已有媒体目标拒绝覆盖且 sentinel 未被删除、短生产密钥在 Python/数据库探测前拒绝，以及 IIS XML/HTTPS header/fallback 契约。
- 目标文件无尾随空白；`git diff --check` 通过。

未执行真实 MySQL 导入或生产 Waitress 启动：两者会触及服务器/数据库实际环境，当前请求明确排除该范围；对应脚本已完成静态契约和解析验证。
