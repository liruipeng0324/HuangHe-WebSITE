# 项目协作说明

## 项目概览

这是一个由 Django 提供后端与管理后台、Vue 3 + Vite 提供前台界面的项目。

- 后端项目：`config/`
- Django 应用：`core/`
- Vue 前端：`frontend/`
- 数据库：项目根目录下的 `db.sqlite3`
- Python 虚拟环境：项目根目录下的 `.venv/`

## 访问地址

- Vue 前台：`http://127.0.0.1:8000/`
- SimpleUI 管理后台：`http://127.0.0.1:8000/admin/`

## 启动后端

在项目根目录执行：

```powershell
.\.venv\Scripts\python.exe manage.py check
.\.venv\Scripts\python.exe manage.py migrate
.\.venv\Scripts\python.exe manage.py runserver 127.0.0.1:8000
```

当前 PowerShell 如果禁止执行激活脚本，可以直接使用上述虚拟环境解释器；也可以临时允许当前进程执行脚本：

```powershell
Set-ExecutionPolicy -Scope Process Bypass
.\.venv\Scripts\Activate.ps1
```

## 开发前端

在 `frontend/` 目录执行：

```powershell
npm install
npm run dev
```

生产构建：

```powershell
npm run build
```

构建结果位于 `frontend/dist/`，Django 根路径会渲染该目录中的前端入口。

## Django 配置约定

- `/admin/` 保留 Django Admin，并使用 `django-simpleui` 主题。
- 后台默认语言为简体中文，时区为 `Asia/Shanghai`。
- 根路径 `/` 由 `core.views.home` 渲染 Vue 构建结果。
- 修改 Django 模型后，应创建并执行迁移：

```powershell
.\.venv\Scripts\python.exe manage.py makemigrations
.\.venv\Scripts\python.exe manage.py migrate
```

## 修改约定

- 前台页面和样式优先修改 `frontend/src/`，不要直接编辑 `frontend/dist/`。
- 修改前端后运行 `npm run build`，再通过 Django 验证根路径。
- 后台模型注册和管理配置放在 `core/admin.py`。
- 后端业务逻辑放在 `core/`，路由统一维护在 `config/urls.py`。
- 不要提交 `.venv/`、`frontend/node_modules/` 或运行时日志。
- 修改后至少执行 `manage.py check`；涉及前端时同时执行 `npm run build`。

## 当前默认管理员

项目数据库中已配置超级管理员账号 `Huanghe1`。密码不要写入代码、提交记录或文档。
