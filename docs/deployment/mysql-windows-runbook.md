# MySQL + Windows 生产部署运行手册

交付包内的 `deployment/fixtures/site-fixtures.json` 是唯一可导入的发布
fixture。它只包含 `core` 业务数据和一个 PK=1 的不可登录
`deployment_history` 占位用户；正式管理员必须在云端单独执行
`createsuperuser` 创建。

## 1. 安装依赖

在项目虚拟环境中执行：

```powershell
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
```

## 2. 设置进程环境变量

不要把真实密码写入仓库或批处理文件：

```powershell
$env:DJANGO_DEBUG = '0'
$env:DJANGO_SECRET_KEY = '<至少 50 个字符的随机值>'
$env:DJANGO_ALLOWED_HOSTS = '<正式域名>,127.0.0.1'
$env:DJANGO_CSRF_TRUSTED_ORIGINS = 'https://<正式域名>,http://<正式域名>'
$env:DJANGO_SECURE_SSL_REDIRECT = '1'
$env:DJANGO_SESSION_COOKIE_SECURE = '1'
$env:DJANGO_CSRF_COOKIE_SECURE = '1'
$env:DJANGO_TRUST_X_FORWARDED_PROTO = '1'
$env:DJANGO_DB_ENGINE = 'mysql'
$env:DJANGO_DB_NAME = 'huanghe_release'
$env:DJANGO_DB_USER = 'huanghe_app'
$env:DJANGO_DB_PASSWORD = '<数据库密码>'
$env:DJANGO_DB_HOST = '127.0.0.1'
$env:DJANGO_DB_PORT = '3306'
```

`DJANGO_TRUST_X_FORWARDED_PROTO=1` 仅在受信任的 IIS/ARR HTTPS 反代已经清理客户端同名请求头、并且只由 HTTPS 请求设置 `HTTP_X_FORWARDED_PROTO=https` 时启用。若没有该可信反代，必须保持关闭。

真实密码只通过云端服务环境或交互式安全配置注入，不能写入 `.env`、批处理、
命令行参数、日志或 Git。交付包中的 `deployment/.env.example` 只有占位符。

## 3. 云端首次部署

先在全新数据库 `huanghe_release` 上创建表结构。此步骤只执行一次：

```powershell
.\.venv\Scripts\python.exe manage.py migrate --noinput
```

然后只导入交付包中的 fixture；脚本要求所有迁移已经完成，拒绝 pending
migrations、已有 `auth.user` 数据或不符合迁移种子基线的目标库，不会执行
`flush`、`DROP`、`DELETE` 或自动回滚：

```powershell
.\scripts\import-mysql-fixtures.ps1 `
  -FixturePath .\deployment\fixtures\site-fixtures.json `
  -MigrationsAlreadyApplied
```

导入成功后创建正式管理员（不要启用 fixture 中的占位用户）：

```powershell
.\.venv\Scripts\python.exe manage.py createsuperuser
```

若导入中途失败，保留现场并查看错误；不要清库或重复执行。先人工核对迁移
状态、业务数据数量和 `auth.user` 是否仍为空，再决定是否在同一全新目标库
继续。脚本不会自动删除任何表或数据。

## 4. 本地 SQLite 备份与发布 fixture 生成（仅在迁移前执行）

```powershell
.\scripts\backup-sqlite.ps1
.\scripts\export-sqlite-fixtures.ps1
```

两条命令默认把项目根目录的 `media/` 一并复制到同一批次的 `backups/`，分别生成
`media-YYYYMMDD-HHMMSS` 和 `site-fixtures-YYYYMMDD-HHMMSS-media` 目录。目标目录已存在时脚本会拒绝执行，不会覆盖或删除已有媒体；fixture 使用白名单 `core auth.user`，不会导出 contenttypes、权限、组、admin logentry 或 session。

生成的 fixture 经过占位用户、主键、唯一约束、外键、媒体引用和敏感信息校验；打包时再次校验，历史不安全 fixture 会被拒绝。

## 5. 构建并启动应用

```powershell
npm.cmd --prefix frontend run test
npm.cmd --prefix frontend run build
.\.venv\Scripts\python.exe manage.py collectstatic --noinput
.\scripts\start-production.ps1
```

生产启动使用交付目录中的 `.venv\Scripts\python.exe` 和 Waitress，监听 `127.0.0.1:8000`，不会执行 migrate、loaddata、flush 或 makemigrations。Windows 服务默认名为 `MySQL84`，如云端服务名不同，设置 `MYSQL_SERVICE_NAME`。IIS 需要安装 URL Rewrite 和 ARR，并以 `web.config.example` 为模板，将静态资源和媒体路径映射到项目目录。Nginx 反代示例见 `deployment/nginx.conf.example`；其中 `server_name`、发布根目录和 TLS 证书路径必须由云端运维填写，不使用示例中的占位路径。

HTTPS 由可信反代终止时，Waitress 进程应设置 `DJANGO_SECURE_SSL_REDIRECT=1` 和 `DJANGO_TRUST_X_FORWARDED_PROTO=1`；反代必须清理客户端伪造的同名头，只转发真实 HTTPS 的 `HTTP_X_FORWARDED_PROTO=https`。可使用 NSSM、Task Scheduler 或 Windows 服务管理器托管 Waitress，执行文件固定为 `.venv\Scripts\python.exe`，参数为 `-m waitress --listen=127.0.0.1:8000 config.wsgi:application`；本地不创建云端服务。

## 6. 验收

```powershell
Invoke-WebRequest http://127.0.0.1:8000/ -UseBasicParsing
Invoke-WebRequest http://127.0.0.1:8000/api/site-content/ -UseBasicParsing
```

通过 IIS/正式域名再验证 `/static/`、`/cable-assets/`、`/media/` 和 HTTPS。确认无误后，再配置 Windows 服务自动启动，并保留 SQLite 备份直到回滚窗口结束。
