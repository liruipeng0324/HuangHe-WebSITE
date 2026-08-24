# MySQL + Windows 生产部署运行手册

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
$env:DJANGO_SECURE_SSL_REDIRECT = '1'
$env:DJANGO_SESSION_COOKIE_SECURE = '1'
$env:DJANGO_CSRF_COOKIE_SECURE = '1'
$env:DJANGO_TRUST_X_FORWARDED_PROTO = '1'
$env:DJANGO_DB_ENGINE = 'mysql'
$env:DJANGO_DB_NAME = '<数据库名>'
$env:DJANGO_DB_USER = '<专用用户名>'
$env:DJANGO_DB_PASSWORD = '<数据库密码>'
$env:DJANGO_DB_HOST = '<MySQL主机>'
$env:DJANGO_DB_PORT = '3306'
```

`DJANGO_TRUST_X_FORWARDED_PROTO=1` 仅在受信任的 IIS/ARR HTTPS 反代已经清理客户端同名请求头、并且只由 HTTPS 请求设置 `HTTP_X_FORWARDED_PROTO=https` 时启用。若没有该可信反代，必须保持关闭。

## 3. 备份并迁移现有 SQLite 数据

```powershell
.\scripts\backup-sqlite.ps1
.\scripts\export-sqlite-fixtures.ps1
```

两条命令默认把项目根目录的 `media/` 一并复制到同一批次的 `backups/`，分别生成
`media-YYYYMMDD-HHMMSS` 和 `site-fixtures-YYYYMMDD-HHMMSS-media` 目录。目标目录已存在时脚本会拒绝执行，不会覆盖或删除已有媒体；没有媒体目录时会明确输出跳过提示。

确认 MySQL 已创建数据库和专用用户后：

```powershell
.\scripts\check-mysql.ps1
.\scripts\import-mysql-fixtures.ps1 `
  -FixturePath .\backups\site-fixtures-YYYYMMDD-HHMMSS.json `
  -MediaSource .\backups\site-fixtures-YYYYMMDD-HHMMSS-media `
  -MediaDestination .\media `
  -AllowTargetReset
```

`-AllowTargetReset` 是必需的安全确认：导入完整快照前会清空目标 MySQL 数据库。只对新建或已确认可覆盖的目标库执行。
`-MediaSource` 省略时，导入脚本会自动查找 fixture 同目录、同文件名加 `-media` 的批次目录；媒体目标已存在时会在数据库操作前拒绝执行。

## 4. 构建并启动应用

```powershell
npm.cmd --prefix frontend run test
npm.cmd --prefix frontend run build
.\.venv\Scripts\python.exe manage.py collectstatic --noinput
.\scripts\start-production.ps1
```

Waitress 默认监听 `127.0.0.1:8000`。IIS 需要安装 URL Rewrite 和 ARR，并以 `web.config.example` 为模板，将静态资源和媒体路径映射到项目目录。HTTPS 由 IIS 终止时，Waitress 进程应设置 `$env:DJANGO_SECURE_SSL_REDIRECT = '1'`；模板只在 `{HTTPS}=ON` 时向 Django 转发 `HTTP_X_FORWARDED_PROTO=https`，并保留普通 HTTP 的代理兜底规则。IIS 管理员还需允许 URL Rewrite 写入该 server variable。

## 5. 验收

```powershell
Invoke-WebRequest http://127.0.0.1:8000/ -UseBasicParsing
Invoke-WebRequest http://127.0.0.1:8000/api/site-content/ -UseBasicParsing
```

通过 IIS/正式域名再验证 `/static/`、`/cable-assets/`、`/media/` 和 HTTPS。确认无误后，再配置 Windows 服务自动启动，并保留 SQLite 备份直到回滚窗口结束。
