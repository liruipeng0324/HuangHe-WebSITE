# 后端优化任务 1：CMS 内容服务层报告

## 结果

DONE。未修改数据库表名、模型、迁移、公开 JSON 字段或排序；未执行任何 Git 操作。

## TDD 证据

- RED：先添加 `core/tests_content_services.py` 后运行服务测试。正式 RED 结果为 4 个测试中 3 个失败、1 个通过；3 个失败明确指出尚未实现 `content_query` 和 `image_url` 服务。
- GREEN：实现服务层及 API 接入后，`core.tests_content_services` 为 4/4 通过。

## 修改文件

- 新增 `core/services/__init__.py`
- 新增 `core/services/content_query.py`
  - 集中主公司资料、已发布产品/场景/分类/荣誉/页面区块查询。
  - 所有内容和关联保持 `sort_order, pk` 排序。
  - 关联查询以已发布双方的主键集合过滤。
- 新增 `core/services/image_url.py`
  - 图片上传 URL 优先，legacy 路径其次，无图片返回空字符串。
- 修改 `core/cms_api.py`
  - 保留序列化、payload 入口和 HTTP 异常响应，改为调用服务层。
  - 保留原有字段名、数组顺序、页面区块结构和 503/405 行为。
- 修改 `core/cms_images.py`
  - `resolve_content_image` 保留为兼容转发。
- 新增 `core/tests_content_services.py`
- 新增本报告文件。

## 验证结果

```text
.\.venv\Scripts\python.exe manage.py test core.tests_content_services -v 1
Ran 4 tests ... OK

.\.venv\Scripts\python.exe manage.py test core.tests_content_services core.tests_cms_api -v 1
Ran 15 tests ... OK

.\.venv\Scripts\python.exe manage.py test core.tests_cms_models core.tests_content_services core.tests_cms_api -v 1
Ran 22 tests ... OK

.\.venv\Scripts\python.exe manage.py check
System check identified no issues (0 silenced).

.\.venv\Scripts\python.exe manage.py makemigrations --check --dry-run
No changes detected
```

## Concerns

无。用户白名单之外的前端、脚本、配置、模型、迁移、其他测试和 Git 状态均未改动。
