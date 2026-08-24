# 本地上线前硬化实施计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task with verification checkpoints.

**Goal:** 完成本地可验证的上线前硬化、依赖修复、离线交付材料和 SQLite 临时服务验收。

**Architecture:** 保留 Django + Vue/Vite + Waitress/IIS 的既有架构。配置合同负责 fail-closed，脚本负责发布材料校验，SQLite 临时服务只用于本地 smoke test；真实 MySQL 和域名服务器不在本计划范围内。

**Tech Stack:** Django 6、Vue 3、Vite、PowerShell、Node/npm、SQLite、Waitress。

## Global Constraints

- 不修改业务 API、CMS 数据模型和前端视觉行为。
- 不提交或输出任何真实密码、密钥、证书或服务器凭据。
- 不操作旧域名、DNS、真实服务器、IIS 或生产 MySQL。
- 生产环境必须显式设置 `DJANGO_DEBUG=0`、`DJANGO_SECRET_KEY`、`DJANGO_ALLOWED_HOSTS` 和 `DJANGO_DB_ENGINE=mysql`。
- `DJANGO_TRUST_X_FORWARDED_PROTO` 默认关闭，仅由受信任 IIS/ARR 明确开启。

---

### Task 1: 反代安全配置合同

**Files:**
- Modify: `core/tests_production_config.py`
- Modify: `docs/deployment/mysql-windows-runbook.md`
- Modify: `启动生产服务.cmd`
- Create: `scripts/start-production.test.ps1`
- Test: `scripts/deployment-config.test.ps1`

- [ ] 先增加一个断言：生产启动在 `DJANGO_SECURE_SSL_REDIRECT=1` 且缺少 `DJANGO_TRUST_X_FORWARDED_PROTO=1` 时必须 fail-closed；运行手册和启动提示必须出现该变量，并明确它只适用于受信任 HTTPS 反代。
- [ ] 运行部署合同测试，确认新增断言先失败。
- [ ] 补齐运行手册和启动提示，不改变 settings 的默认关闭行为。
- [ ] 重新运行部署合同和 Django 生产配置测试，确认通过。

### Task 2: 依赖漏洞修复

**Files:**
- Modify: `frontend/package-lock.json`
- Test: `frontend/package.json` existing test/build scripts

- [ ] 运行 npm 官方审计修复，目标是 `nanoid>=3.3.18`、`postcss>=8.5.26`。
- [ ] 检查 lockfile 的版本和依赖树，不接受无关的大版本升级。
- [ ] 运行 `npm.cmd audit --omit=dev --audit-level=high`、前端测试和构建。

### Task 3: 离线发布包与数据材料校验

**Files:**
- Create: `scripts/package-offline-release.ps1`
- Create: `scripts/offline-release.test.ps1`
- Modify: `.gitignore`
- Test: `scripts/offline-release.test.ps1`

- [ ] 先为包内文件清单、敏感文件排除和 fixture JSON 校验增加失败测试。
- [ ] 运行测试确认失败原因来自缺少打包脚本。
- [ ] 实现可重复的 staging/zip 流程，排除 `.git`、`.venv`、`node_modules`、`backups`、`.runtime`、`.env*`、`db.sqlite3` 和密码文件。
- [ ] 包含源码、`frontend/dist`、`staticfiles`、`core/migrations`、fixture、`web.config.example`、启动/停止脚本和 runbook。
- [ ] 运行离线包测试并解包检查清单。

### Task 4: 本地临时服务验收

**Files:**
- Create: `scripts/local-smoke.test.ps1`

- [ ] 用临时环境变量启动 SQLite Django 服务，不使用 MySQL、不修改生产环境变量。
- [ ] 请求 `/`、`/about/`、`/products/`、`/api/site-content/`、`/api/news/` 和构建后的静态资源。
- [ ] 验证公开页面/API返回码、`Content-Type`、静态资源 HTTP 200 和咨询接口 CSRF 拒绝。
- [ ] 停止临时进程并清理 PID/日志，报告本地证据和未覆盖的服务器证据。

### Task 5: 最终验证

**Files:**
- No source changes expected.

- [ ] 运行前端完整测试和构建。
- [ ] 运行 Django 完整测试、`check --deploy`、迁移漂移检查和真实 `collectstatic`。
- [ ] 运行发布门禁、所有 PowerShell 合同测试、`pip check`、npm audit 和 `git diff --check`。
- [ ] 检查 Git 工作区、离线包清单和敏感文件排除结果。
- [ ] 输出“本地通过 / 目标服务器待完成”的最终报告。
