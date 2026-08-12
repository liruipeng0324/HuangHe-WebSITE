# CMS task 2b：用户组权限迁移报告

## Status

DONE

## Scope

仅新增以下文件：

- `core/migrations/0005_create_cms_groups.py`
- `core/tests_cms_groups.py`
- `.superpowers/sdd/cms-task-2b-groups-report.md`

既有文件和前端文件未修改。

## 实现结果

- 新增 `0005_create_cms_groups`，依赖 `core.0004_content_cms_models` 和 Django Auth 最后迁移。
- 初始化函数 `initialize_cms_groups(apps, schema_editor)` 使用 `get_or_create` 建立内容类型、权限和用户组，并通过 `permissions.set()` 保持重复执行幂等且权限矩阵精确。
- 迁移自身建立权限记录，避免 `RunPython` 运行时早于 `post_migrate` 导致新数据库缺少 `ContentType` 或 `Permission`。
- 不创建用户、密码或超级用户。
- `reverse_code` 使用 `migrations.RunPython.noop`，反向迁移不删除用户组和权限。

## 权限矩阵

内容权限范围为除 `ContactInquiry` 外的 12 个 `core` 内容模型：`News`、公司资料/亮点、应用场景、产品/标签/特点、产品分类、场景产品关联、分类产品关联、荣誉证书、页面区块。

| 用户组 | 权限 | 验证数量 |
| --- | --- | ---: |
| 内容编辑员 | 12 个内容模型各 `view/add/change`；无 `delete`、无 `publish_*` | 36 |
| 内容发布员 | 12 个内容模型各 `view/add/change/delete`，另含已声明的 `publish_news`、`publish_applicationscenario`、`publish_product`、`publish_productcategory`、`publish_honor`、`publish_pagesection` | 54 |
| 咨询处理员 | 仅 `ContactInquiry` 的 `view/change`；无内容模型权限 | 2 |

## TDD 证据

RED：

```text
manage.py test core.tests_cms_groups -v2
Ran 6 tests ... FAILED (failures=6)
```

失败原因为 `0005_create_cms_groups` 尚不存在且三组尚未创建。

GREEN：

```text
manage.py test core.tests_cms_groups -v2
Ran 6 tests ... OK
```

测试覆盖三组名称、完整权限矩阵、无用户创建、重复初始化不重复和 reverse noop。

## 验证

```text
manage.py migrate
Applying core.0004_content_cms_models... OK
Applying core.0005_create_cms_groups... OK

manage.py migrate                 # 最终复跑
No migrations to apply.

manage.py test core.tests_cms_groups -v2
Ran 6 tests ... OK

manage.py makemigrations --check --dry-run
No changes detected

manage.py check
System check identified no issues (0 silenced).

## 最终复跑（2026-08-11）

```text
manage.py migrate
No migrations to apply.

manage.py test core.tests_cms_groups -v2
Ran 6 tests ... OK

manage.py makemigrations --check --dry-run
No changes detected

manage.py check
System check identified no issues (0 silenced).
```
```
