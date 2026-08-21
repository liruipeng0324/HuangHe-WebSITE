# Luna 后端上线前安全配置报告

日期：2026-08-19

状态：已完成，无阻塞。

## 修改文件

- `config/settings.py`
  - `DJANGO_DEBUG=0` 时，`DJANGO_SECRET_KEY` 的去首尾空白长度必须至少为 50；不足时抛出 `ImproperlyConfigured`，与 `scripts/check-release.ps1` 的 `Trim().Length -lt 50` 规则一致。
  - 新增 `DJANGO_TRUST_X_FORWARDED_PROTO` 显式开关。未设置或为关闭值时，`SECURE_PROXY_SSL_HEADER=None`；只有 `1/true/yes/on` 时才设置为 `('HTTP_X_FORWARDED_PROTO', 'https')`。
  - 开发环境默认仍不信任 forwarded-proto，未改变现有开发默认行为。
- `core/tests_production_config.py`
  - 新增短密钥 fail-closed、forwarded-proto 默认关闭、显式开启和开发默认行为测试。
  - 将既有生产测试夹具统一为恰好 50 字符，避免新生产契约使旧夹具失效。
- `core/tests_release_contract.py`
  - 将生产契约夹具统一为恰好 50 字符，并断言 forwarded-proto 默认关闭。
- `.codex/luna-backend-report.md`
  - 本报告。

未修改 frontend、数据库迁移、服务器实际环境或无关业务代码；现有其他未提交改动保持不变。

## RED

命令：

```powershell
.venv\Scripts\python.exe manage.py test core.tests_production_config.ProductionConfigurationTests.test_production_settings_fail_closed_for_short_secret_key core.tests_production_config.ProductionConfigurationTests.test_forwarded_proto_trust_can_be_enabled_explicitly
```

结果：退出码 `1`，`Ran 2 tests`，`FF`。失败原因分别是当前配置接受 49 字符密钥，以及显式 `DJANGO_TRUST_X_FORWARDED_PROTO=1` 时仍返回 `None`；均为预期的功能缺口。

## GREEN

命令：

```powershell
.venv\Scripts\python.exe manage.py test core.tests_production_config core.tests_release_contract
```

结果：退出码 `0`，`Ran 13 tests`，`OK`。

全量后端测试：

```powershell
.venv\Scripts\python.exe manage.py test
```

结果：退出码 `0`，`Ran 123 tests`，`OK`；Django 测试数据库已销毁。

生产配置检查：

```powershell
$env:DJANGO_DEBUG='0'; $env:DJANGO_SECRET_KEY='release-test-secret-key-' + ('x' * 26); $env:DJANGO_ALLOWED_HOSTS='release.example'; $env:DJANGO_SECURE_SSL_REDIRECT='1'; $env:DJANGO_TRUST_X_FORWARDED_PROTO='0'; .venv\Scripts\python.exe manage.py check --deploy
```

结果：退出码 `0`，`System check identified no issues (0 silenced)`。

## 未覆盖风险

- 本机未验证真实 IIS/ARR。实际 HTTPS 终止层必须在转发到 Django 前可靠地设置或覆盖 `X-Forwarded-Proto`，并阻止客户端伪造该头；只有确认这一点后才应在生产进程环境设置 `DJANGO_TRUST_X_FORWARDED_PROTO=1`。
- 本次未修改服务器实际环境、TLS 证书、DNS、IIS/ARR 规则、Waitress/WSGI 启动、静态资源映射或部署后的 HTTPS HTTP 验收；这些仍需上线环境验证。
- 未重复执行完整 `scripts/check-release.ps1` 发布流水线；本次已执行其对应的 Django 全量测试和 `check --deploy` 配置检查。
