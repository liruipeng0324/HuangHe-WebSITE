# 后端优化任务 3：内容种子管理命令报告

日期：2026-08-13

## 结果

DONE。新增 `seed_site_content` 管理命令，未修改 `0001`-`0006`、Admin、API 或前端。

冻结数据直接通过 `importlib` 复用 `core.migrations.0006_seed_site_content` 的常量，没有复制第二套大数据。当前 checkout 中不存在 `core/services/content_seed.py`，因此按本任务允许文件边界未新增或修改该服务。

## TDD 证据

### RED

先新增 `core/tests_seed_command.py`，未创建命令时运行：

```text
Found 6 test(s).
EEEEEE
CommandError: Unknown command: 'seed_site_content'
Ran 6 tests
FAILED (errors=6)
```

失败原因是命令缺失，符合预期。

### GREEN

实现命令并修正 Django 6 argparse 帮助输出的测试捕获方式后：

```text
Found 12 test(s).
System check identified no issues (0 silenced).
............
----------------------------------------------------------------------
Ran 12 tests in 2.130s

OK
```

覆盖空库、重复执行、默认模式人工修改保护、`--fill-empty`、`--replace`、关联去重、用户/额外记录保留、帮助和摘要输出。

## 验证命令与输出

```text
$ .\.venv\Scripts\python.exe manage.py test core.tests_seed_command core.tests_cms_seed -v 1
Found 12 test(s).
System check identified no issues (0 silenced).
Creating test database for alias 'default'...
............
----------------------------------------------------------------------
Ran 12 tests in 2.130s

OK
Destroying test database for alias 'default'...

$ .\.venv\Scripts\python.exe manage.py check
System check identified no issues (0 silenced).

$ .\.venv\Scripts\python.exe manage.py seed_site_content --help
usage: manage.py seed_site_content [-h] [--fill-empty] [--replace] [--version]
                                   [-v {0,1,2,3}] [--settings SETTINGS]
                                   [--pythonpath PYTHONPATH] [--traceback]
                                   [--no-color] [--force-color]
                                   [--skip-checks]
...
  --fill-empty          Fill only empty fields on existing seeded records.
  --replace             Replace managed fields on existing seeded records.

$ .\.venv\Scripts\python.exe manage.py seed_site_content
seed_site_content: mode=default created=0 skipped=146 updated=0

$ .\.venv\Scripts\python.exe manage.py seed_site_content --fill-empty
seed_site_content: mode=fill-empty created=0 skipped=146 updated=0

$ .\.venv\Scripts\python.exe manage.py makemigrations --check --dry-run
No changes detected
```

## 数据安全边界

- 默认模式只按现有业务键/联合键补建缺失记录；已有记录不更新。
- `--fill-empty` 仅更新 `None` 或空字符串字段，非空字段不覆盖。
- `--replace` 仅覆盖冻结种子记录所管理的字段；不会删除任何记录。
- 产品/场景/分类关联按父对象与子对象键查找，已有关系不重复创建；三种模式都保持幂等。
- 不查询、不创建、不删除用户；测试确认额外产品记录和用户仍存在。
- 不写入或删除 `ImageField` 媒体文件；冻结数据使用已有 `legacy_image_path` 字段。
- 整次执行包在 `transaction.atomic()` 中；命令不执行删除操作。
- `makemigrations --check --dry-run` 输出 `No changes detected`，说明没有产生模型迁移变化。
