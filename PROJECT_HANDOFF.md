# 黄鹤电缆项目接管说明

> 用途：当 Codex 会话中断、卡死或更换协作者时，先阅读本文，再开始修改代码。
>
> 最后核对时间：2026-07-29

## 1. 项目定位

这是一个“黄鹤电缆”企业官网项目：

- 后端：Django，负责页面壳、路由、询价 API 和 Django Admin。
- 前端：Vue 3 + Vite，生产构建输出到 `frontend/dist/`。
- 数据：主要业务展示数据位于 `frontend/src/data/siteContent.js`。
- 本地素材：位于 `frontend/public/cable-assets/`，构建后由 `/cable-assets/...` 提供访问。
- 数据库：根目录 `db.sqlite3`，用于 Django 和询价记录。
- Python 环境：根目录 `.venv/`。

## 2. 目录速览

```text
config/                  Django 配置、URL 路由
core/                    Django 业务逻辑、模型、Admin、页面视图
frontend/src/             Vue 页面、组件、样式、动画、数据
frontend/public/          前端静态素材
frontend/dist/            Vite 生产构建结果，不直接编辑
.superpowers/sdd/         各任务 brief、report、review 和进度记录
docs/                     项目文档
db.sqlite3                本地 SQLite 数据库
启动网站.cmd              Windows 启动辅助脚本
```

## 3. 页面和路由

Django 在 `config/urls.py` 中将以下路径交给同一个前端入口：

- `/`：首页，由 `frontend/src/App.vue` 渲染。
- `/about/`：关于我们内部页。
- `/products/`：产品中心和应用场景。
- `/market/`：市场与服务。
- `/news/`：新闻资讯。
- `/honors/`：荣誉资质。
- `/contact/`：联系我们。
- `/admin/`：Django Admin。
- `/api/contact-inquiries/`：询价表单 API。

内部页的主要渲染逻辑集中在 `frontend/src/InternalPage.vue`；不要为每个内部页复制一套页面模板。

## 4. 前端结构约定

- 共享头部、页脚和询价抽屉：
  - `frontend/src/components/SiteHeader.vue`
  - `frontend/src/components/SiteFooter.vue`
  - `frontend/src/components/InquiryDrawer.vue`
- 首页：`frontend/src/App.vue`
- 产品系统：`frontend/src/components/ProductSystem.vue`
- 应用场景：`frontend/src/components/ApplicationScenarios.vue`
- 统一内部页：`frontend/src/InternalPage.vue`
- 全局样式：`frontend/src/style.css`、`frontend/src/theme.css`
- 动画封装：`frontend/src/animations/gsap.js`
- 产品、场景、新闻和企业资料：`frontend/src/data/siteContent.js`

修改前端时应编辑 `frontend/src/` 或 `frontend/public/`，不要直接编辑 `frontend/dist/`。修改后重新执行前端构建。

## 5. 启动和验证

在项目根目录执行：

```powershell
# 后端检查
.\.venv\Scripts\python.exe manage.py check

# 启动 Django
.\.venv\Scripts\python.exe manage.py runserver 127.0.0.1:8000
```

生产环境至少应设置以下变量，不要使用本地默认值：

```powershell
$env:DJANGO_DEBUG = '0'
$env:DJANGO_SECRET_KEY = '请替换为随机长密钥'
$env:DJANGO_ALLOWED_HOSTS = 'example.com,www.example.com'
```

当 `DJANGO_DEBUG=0` 时，Django 会默认开启 HTTPS 重定向、安全 Cookie 和 HSTS；如果部署在代理后面，应由代理负责 HTTPS 终止并正确转发协议。

前端开发服务器：

```powershell
npm.cmd --prefix frontend run dev
```

生产构建：

```powershell
npm.cmd --prefix frontend run build
```

前端静态回归测试：

```powershell
node --test frontend/src/components/task3-static.test.js frontend/src/components/task4-static.test.js frontend/src/components/task5-static.test.js frontend/src/components/task6-static.test.js frontend/src/components/task7-static.test.js frontend/src/data/siteContent.test.js
```

如果 Windows 沙箱中出现 `spawn EPERM`，优先判断为执行环境权限问题；在允许的受控外部权限下重跑，不要立即修改业务代码。

## 6. 当前基线（接管时）

- `manage.py check`：通过。
- Vite 生产构建：通过。
- 构建有一个非阻塞的 JS chunk 大小警告，当前约 504 kB。
- 当前源码扫描未发现明显中文乱码、TODO 或 FIXME。
- `.superpowers/sdd/progress.md` 记录：任务 1–7 已完成，任务 8 部分完成。
- 任务 8 的剩余事项是：保持 Django 在 8000 端口持续运行，进行浏览器人工验收，重点检查筛选状态和响应式视口。
- 前端静态回归测试已按当前组件结构更新并通过。
- 后端已有 4 个测试，覆盖七个公开路由、询价 API 校验、方法限制和 CSRF 校验。
- 询价 API 使用 Django CSRF Cookie/Header；两个前端询价入口共用 `frontend/src/utils/csrf.js`。
- 本地启动端口统一为 `8000`。

## 7. 已知环境问题

### Git worktree 指针失效

项目根目录的 `.git` 是一个 worktree 指针，当前指向：

```text
D:/CodexWork/Web-Building-A/.git/worktrees/Web-Building-A
```

该路径当前不可用，因此 `git status` 和 `git log` 可能报 `not a git repository`。不要执行 `git reset --hard`、`git checkout --` 等恢复命令；如需修复 Git 元数据，先取得明确授权并确认主仓库位置。

### 终端中文显示乱码

PowerShell 输出曾出现乱码，但当前源码扫描没有发现同类残留。阅读中文文件时尽量使用 UTF-8 方式读取，不要仅凭控制台显示判断文件已损坏。

## 8. 会话恢复顺序

新会话接管时按以下顺序操作：

1. 阅读本文件和 `.superpowers/sdd/progress.md`。
2. 执行 `manage.py check` 和前端 `npm run build`，确认环境是否正常。
3. 检查 `frontend/src/App.vue`、`frontend/src/InternalPage.vue`、`frontend/src/data/siteContent.js` 和 `config/urls.py`。
4. 如需理解调用关系且根目录存在 `.codegraph/`，先使用 CodeGraph，再使用 `rg` 或逐文件阅读。
5. 修改前先确认任务属于首页、内部页、产品数据、后端 API 或样式中的哪一层。
6. 修改后至少运行对应静态测试；涉及前端时同时运行生产构建，涉及后端时同时运行 `manage.py check`。
7. 需要浏览器验收时，保持 Django 服务进程持续运行，再逐个检查 `/`、`/products/`、`/contact/` 和询价提交流程。

## 9. 修改原则

- 已纳入 CMS 的公司资料、产品、场景、分类、荣誉和页面区块以 Django Admin 为内容来源；`siteContent.js` 仅作为 API 失败时的前端回退基线。
- 所有官网图片优先使用本地 `/cable-assets/` 素材。
- 保持中文文案为有效 UTF-8，不要把控制台乱码复制回源码。
- 不要提交 `.venv/`、`frontend/node_modules/`、运行日志或临时构建产物以外的缓存文件。
- 不要在未确认的情况下添加企业规模、营收、客户数量、认证等数字化宣传口径。
- 任何新任务完成后，将结论和未完成项同步回 `.superpowers/sdd/progress.md`。

## 10. 官网内容管理系统

- 后台入口：`/admin/`。
- 公开内容接口：`GET /api/site-content/`；现有 `/api/news/` 和询价接口保持独立。
- 管理内容：公司资料、产品、产品分类、应用场景、荣誉证书、页面区块和新闻。
- 用户组：`内容编辑员`、`内容发布员`、`咨询处理员`。编辑员只能保存草稿；发布员可以发布、下线和删除内容；咨询处理员只处理询价。
- 初始迁移已冻结当前官网内容：10 个产品、6 个场景、6 个分类、19 项荣誉和 17 个页面区块。
- 前端通过 `frontend/src/data/cmsContent.js` 单例加载 CMS 内容；网络失败、非 2xx、非法 JSON 或契约无效时回退静态数据。服务端合法空集合不会恢复旧内容。
- 开发环境在 `DEBUG=True` 时可由 Django 提供 `/media/`；生产环境必须由 Nginx、IIS 或对象存储提供 `/media/`。
- 部署前备份 `db.sqlite3` 和 `media/`，然后执行：

```powershell
.\.venv\Scripts\python.exe manage.py migrate
.\.venv\Scripts\python.exe manage.py check
```

- CMS 设计、实施和 QA 记录位于：
  - `docs/superpowers/specs/2026-08-11-website-content-cms-design.zh-CN.md`
  - `docs/superpowers/plans/2026-08-11-website-content-cms.md`
  - `.superpowers/sdd/cms-final-qa-report.md`

## 11. 后端维护约定

- CMS 查询和图片 URL 解析位于 `core/services/content_query.py`、`core/services/image_url.py`；`core/cms_api.py` 保持 API 入口和序列化契约。
- 内容初始化使用管理命令：

```powershell
.\.venv\Scripts\python.exe manage.py seed_site_content
.\.venv\Scripts\python.exe manage.py seed_site_content --fill-empty
.\.venv\Scripts\python.exe manage.py seed_site_content --replace
```

- 默认模式只创建缺失记录；`--fill-empty` 只填充空字段；`--replace` 才覆盖冻结种子字段。三种模式都不删除记录、媒体或用户。
- 后台主菜单只展示主要内容入口；产品标签、产品特点、场景/分类关联和公司亮点通过父对象内联维护。
- 普通内容人员对 `CompanyProfile` 和关联模型的独立后台 URL 为只读；父对象内联编辑依据父模型权限控制。超级管理员保留完整独立管理权限。

## Release hardening handoff (2026-08-13)

- Canonical contact email: `1084697549@qq.com`. The Django seed, CMS contact section, Vue shared fallback, and contact-page fallback must stay synchronized.
- Current verification: frontend `npm.cmd --prefix frontend run test` = 210/210; `npm.cmd --prefix frontend run build` = passed; Django full suite = 78/78; `manage.py check` = passed.
- Production prerequisites: set non-empty `DJANGO_SECRET_KEY`, `DJANGO_ALLOWED_HOSTS`, and `DJANGO_DEBUG=0`; production serves `/static/` from `STATIC_ROOT`, `/cable-assets/` from `STATIC_ROOT/cable-assets`, and `/media/` from `MEDIA_ROOT` through IIS/Nginx or another static server. See `docs/deployment/static-assets.md`.
- Release gate: export `DJANGO_DEBUG=0`, a random `DJANGO_SECRET_KEY` of at least 50 characters, and non-empty `DJANGO_ALLOWED_HOSTS`, then run `powershell -ExecutionPolicy Bypass -File .\scripts\check-release.ps1`. The script rejects missing or unsafe production variables before building, keeps HTTPS security checks enabled, and temporarily disables only `DJANGO_SECURE_SSL_REDIRECT` during Django's test-client suite. The fail-fast and production-environment fixtures are in `scripts\check-release.test.ps1`.
- Static delivery remains an infrastructure gate: after IIS/Nginx is configured, request one known file from `/static/`, `/cable-assets/`, and `/media/` and verify HTTP 200. Django production intentionally does not serve these prefixes itself.
- Browser matrix: source contracts cover 360px, 393px, 430px, and desktop breakpoints; automated browser control was unavailable in this session, so live console/overflow/menu acceptance remains a deployment-owner gate.
