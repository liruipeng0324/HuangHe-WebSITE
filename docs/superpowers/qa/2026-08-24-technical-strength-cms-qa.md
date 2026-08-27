# 技术实力 CMS 集成验收

日期：2026-08-24

## 结果

技术实力内容已从前端静态数组接入 Django CMS。数据库本地迁移已执行，当前本地数据库有 21 条技术成果且 21 条已发布。

## 自动化证据

- `./.venv/Scripts/python.exe manage.py test -v 1`：130 项通过。
- `node --test frontend/src/data/*.test.js frontend/src/components/*.test.js`：270 项通过。
- `cmd /c npm.cmd --prefix frontend run build`：成功。
- `./.venv/Scripts/python.exe manage.py check`：无错误。
- `./.venv/Scripts/python.exe manage.py makemigrations --check --dry-run`：无待生成迁移。
- `git diff --check`：通过，仅有 Git 的换行格式提示。
- 本地 HTTP：`GET http://127.0.0.1:8000/api/site-content/` 返回 200，21 条技术成果，首条 key 为 `digital-inspection-platform`。

## 后台使用

登录 `/admin/` 后进入“技术实力成果”，可新增或编辑标题、分类、说明、图片、比例、排序和发布状态。草稿和下线内容不会由公开 API 返回。

## 未做事项

本次未进行浏览器视觉截图验收；生产环境仍需按现有部署规则提供 `/media/`，并在上线前备份数据库和媒体目录。
