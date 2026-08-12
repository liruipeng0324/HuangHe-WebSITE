# CMS Final QA Report

- Repository: `E:\Codex-Space\Web-Building-D`
- Date: `2026-08-11`
- Scope: CMS final QA only. No Git commands, code review, unrelated scans, or source/test/config edits were performed.
- Allowed artifact written: `.superpowers/sdd/cms-final-qa-report.md`
- Conclusion: **PASS** for the CMS acceptance checks. The complete component suite retains exactly the three documented baseline failures listed below; no additional component failure was observed.

## Command results

### 1. Migration consistency

Command:

```powershell
./.venv/Scripts/python.exe manage.py makemigrations --check --dry-run
```

- Exit code: `0`
- Result: `No changes detected`
- New migrations: `0`

### 2. Apply migrations

Command:

```powershell
./.venv/Scripts/python.exe manage.py migrate
```

- Exit code: `0`
- Result: `No migrations to apply`

### 3. Django system check

Command:

```powershell
./.venv/Scripts/python.exe manage.py check
```

- Exit code: `0`
- Result: `System check identified no issues (0 silenced)`
- Issues: `0`

### 4. Full Django test suite

Command:

```powershell
./.venv/Scripts/python.exe manage.py test -v 2
```

- Exit code: `0`
- Discovered: `57`
- Ran: `57`
- Passed: `57`
- Failed: `0`
- Result: `OK`

### 5. Focused CMS frontend tests

Command:

```powershell
node --test frontend/src/data/cmsContent.test.js frontend/src/data/siteContent.test.js frontend/src/data/newsData.test.js frontend/src/components/cms-product-content.test.js frontend/src/components/cms-shared-content.test.js
```

- Exit code: `0`
- Tests: `27`
- Suites: `6`
- Passed: `27`
- Failed: `0`
- Cancelled/skipped/todo: `0/0/0`

### 6. Frontend production build

Command:

```powershell
cmd /c npm.cmd --prefix frontend run build
```

- Exit code: `0`
- Vite result: success
- Modules transformed: `294`
- Build duration: `557ms`

### 7. Read-only API, group, and seed audit

Command:

```powershell
$qaScript = "from django.conf import settings; settings.ALLOWED_HOSTS=['testserver']; from django.test import Client; from django.contrib.auth.models import Group; from core.models import ApplicationScenario, CategoryProduct, CompanyHighlight, CompanyProfile, Honor, PageSection, Product, ProductCategory, ProductFeature, ProductTag, ScenarioProduct; client=Client(); site_response=client.get('/api/site-content/'); news_response=client.get('/api/news/'); site_payload=site_response.json(); news_payload=news_response.json(); expected_groups=['内容编辑员','内容发布员','咨询处理员']; actual_groups=sorted(Group.objects.filter(name__in=expected_groups).values_list('name', flat=True)); actual_counts={'company_profiles':CompanyProfile.objects.count(),'company_highlights':CompanyHighlight.objects.count(),'application_scenarios':ApplicationScenario.objects.count(),'products':Product.objects.count(),'product_tags':ProductTag.objects.count(),'product_features':ProductFeature.objects.count(),'product_categories':ProductCategory.objects.count(),'scenario_products':ScenarioProduct.objects.count(),'category_products':CategoryProduct.objects.count(),'honors':Honor.objects.count(),'page_sections':PageSection.objects.count()}; expected_counts={'company_profiles':1,'company_highlights':3,'application_scenarios':6,'products':10,'product_tags':30,'product_features':29,'product_categories':6,'scenario_products':13,'category_products':12,'honors':19,'page_sections':17}; print('SITE_STATUS='+str(site_response.status_code)); print('SITE_SCHEMA_VERSION='+str(site_payload.get('schemaVersion'))); print('PRODUCTS_COUNT='+str(len(site_payload.get('productCatalog',[])))); print('SCENARIOS_COUNT='+str(len(site_payload.get('applicationScenarios',[])))); print('CATEGORIES_COUNT='+str(len(site_payload.get('productCategories',[])))); print('HONORS_COUNT='+str(len(site_payload.get('honors',[])))); print('SITE_KEYS='+','.join(sorted(site_payload.keys()))); print('NEWS_STATUS='+str(news_response.status_code)); print('NEWS_KEYS='+','.join(sorted(news_payload.keys()))); print('NEWS_ITEMS_TYPE='+type(news_payload.get('items')).__name__); print('NEWS_ITEMS_COUNT='+str(len(news_payload.get('items',[])) if isinstance(news_payload.get('items'),list) else 'n/a')); print('GROUPS='+','.join(actual_groups)); print('GROUP_COUNT='+str(len(actual_groups))); print('SEED_COUNTS='+str(actual_counts)); checks=[site_response.status_code==200,site_payload.get('schemaVersion')==1,all(isinstance(site_payload.get(key),list) and bool(site_payload.get(key)) for key in ['productCatalog','applicationScenarios','productCategories','honors']),news_response.status_code==200,set(news_payload.keys())=={'items'},isinstance(news_payload.get('items'),list),set(actual_groups)==set(expected_groups),actual_counts==expected_counts]; raise SystemExit(0 if all(checks) else 1)"
./.venv/Scripts/python.exe manage.py shell -c $qaScript
```

- Exit code: `0`
- `/api/site-content/`: HTTP `200`
- `schemaVersion`: `1`
- Semantic products collection (`productCatalog`): `10`, non-empty
- Semantic scenarios collection (`applicationScenarios`): `6`, non-empty
- Semantic categories collection (`productCategories`): `6`, non-empty
- Honors collection (`honors`): `19`, non-empty
- Site-content keys: `applicationScenarios, companyProfile, honors, pageSections, productCatalog, productCategories, schemaVersion, updatedAt`
- `/api/news/`: HTTP `200`
- News envelope keys: exactly `items`
- News `items` type/count: `list` / `2`
- CMS groups present: `3` — `内容编辑员`, `内容发布员`, `咨询处理员`
- Seed counts matched the frozen report exactly:

```text
company_profiles=1
company_highlights=3
application_scenarios=6
products=10
product_tags=30
product_features=29
product_categories=6
scenario_products=13
category_products=12
honors=19
page_sections=17
```

The first unconfigured test-client probe returned exit `1` because Django rejected the default `testserver` host (`ALLOWED_HOSTS=[]`). The in-process `ALLOWED_HOSTS=['testserver']` retry was used; it changed no file or persistent setting. A second probe using literal shorthand keys also returned exit `1`; the response confirmed the actual versioned contract names are `productCatalog`, `applicationScenarios`, and `productCategories`. The corrected semantic-key probe above returned exit `0`.

## Complete component test suite

Command:

```powershell
$componentTests = @(Get-ChildItem -LiteralPath frontend/src/components -Recurse -File -Filter *.test.js | Sort-Object FullName | ForEach-Object { $_.FullName })
Write-Output ("COMPONENT_TEST_FILE_COUNT=" + $componentTests.Count)
Write-Output ("COMPONENT_TEST_FILES=" + ($componentTests -join " | "))
node --test @componentTests
```

- Exit code: `1`
- Test files: `26`
- Suites: `27`
- Tests: `155`
- Passed: `152`
- Failed: `3`
- Cancelled/skipped/todo: `0/0/0`
- Failure set exactly matches the known baseline: two `task1-responsive-shell` failures and one `task6-static` email failure.

### Existing baseline failures (not modified)

1. `frontend/src/components/task1-responsive-shell.test.js:123` — `reflows footer columns at every supported narrow viewport without masking footer overflow`; assertion at line `158` expected `grid-template-columns: 1fr` for `max-width: 360px`, actual value was `repeat(2, minmax(0, 1fr))`.
2. `frontend/src/components/task1-responsive-shell.test.js:248` — `locks background scrolling for the full-width mobile drawer and restores it on cleanup`; assertion at line `250` expected `@keydown.esc="closeMenu"`, but the loaded header source did not contain that binding.
3. `frontend/src/components/task6-static.test.js:65` — contact-page static contract expected `447635421@qq.com`; the loaded source did not contain that email.

No repair was applied, per the requested QA-only scope.
