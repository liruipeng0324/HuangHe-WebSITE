# 后端结构优化实施计划

**目标：** 在不改变现有数据库表名和公开 API 的前提下，整理 CMS 后端边界，简化 Django Admin，并增加可重复执行的内容初始化命令。

**范围：** 本轮实施前三项优化：代码分层、Admin 内联权限/菜单、种子管理命令。API 响应字段、前端数据契约和既有未提交前端修改保持不变。

## 任务 1：内容服务层

- 新增 `core/services/content_query.py`，集中发布内容查询、排序和关联过滤。
- 新增 `core/services/image_url.py`，统一上传图片/旧静态路径解析。
- 新增 `core/services/content_seed.py`，承载可复用、幂等的种子函数。
- `core/cms_api.py` 只负责调用服务和序列化 JSON。
- 保留旧 `core/cms_images.py` 兼容导出，避免外部调用断裂。
- 保留 `/api/site-content/` 的完整字段和排序。

## 任务 2：Admin 整理

- 关联模型只通过内联编辑，不再作为主菜单入口展示。
- 普通内容编辑员可以编辑父对象内联关系；权限依据父模型的 add/change/delete 权限判断。
- 保留超级管理员完整权限。
- Admin 菜单显示公司资料、产品、分类、应用场景、荣誉、页面区块、新闻和项目咨询。
- 不改变现有后台 URL、模型权限 codename 和中文字段。

## 任务 3：种子管理命令

- 新增 `manage.py seed_site_content`。
- 默认只创建缺失记录。
- `--fill-empty` 只填充空字段。
- `--replace` 明确允许覆盖已存在字段。
- 默认不删除数据，不删除媒体，不创建用户。
- 旧 `0006_seed_site_content` 保持为历史迁移，不修改。

## 验收

```powershell
.\.venv\Scripts\python.exe manage.py check
.\.venv\Scripts\python.exe manage.py test -v 1
.\.venv\Scripts\python.exe manage.py seed_site_content --help
.\.venv\Scripts\python.exe manage.py seed_site_content
.\.venv\Scripts\python.exe manage.py seed_site_content --fill-empty
```

另行验证 `/api/site-content/` 字段契约、Admin 菜单模型列表和编辑员内联权限。

## 实施结果

- 任务 1 完成：CMS 查询/图片服务拆分，API 契约保持不变。
- 任务 2 完成：关联模型隐藏主菜单，内联权限按父模型控制，独立关联后台对普通用户只读。
- 任务 3 完成：新增 `seed_site_content`、`--fill-empty`、`--replace`，复用冻结种子数据并保持幂等。
- 最终验证：Django 94/94、`manage.py check` 通过、迁移无变更、API 返回产品 10、场景 6、分类 6、荣誉 19。
