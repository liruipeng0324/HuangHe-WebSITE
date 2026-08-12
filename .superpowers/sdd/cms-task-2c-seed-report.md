# CMS task 2c seed report

## Status

DONE

## Scope

Only the three delegated files were added:

- `core/migrations/0006_seed_site_content.py`
- `core/tests_cms_seed.py`
- `.superpowers/sdd/cms-task-2c-seed-report.md`

No Git write operation was performed. Existing workspace modifications were
retained.

## Source extraction and freeze rules

- `frontend/src/data/siteContent.js` was loaded with Node dynamic `import()` and
  the required exports were emitted with `JSON.stringify`; the current exports
  are `companyProfile`, `productCatalog`, `applicationScenarios`, `honorItems`,
  `newsItems`, and `rootNavigation`.
- CodeGraph read the current `HonorsPage.vue` import and its `honorGallery`
  source. The page currently renders the 19 `honorGallery` items from
  `frontend/src/data/honorGallery.js`.
- CodeGraph read the current product category data from
  `frontend/src/components/ProductSystem.vue` and the page data from
  `frontend/src/InternalPage.vue`.
- The migration contains a frozen snapshot; it does not import frontend
  modules at runtime.
- Main records use stable keys and `get_or_create`. Child records and through
  relations use `get_or_create`. Defaults are only applied when a record is
  created, so an existing object is never overwritten. Reverse migration is a
  `RunPython.noop`.
- Seeded publishable content is created with `status='published'`; company
  highlights are created active and ordered.
- Images are stored in `legacy_image_path`, preserving the original
  `/cable-assets/` URL, including the existing product query strings.

## Seed counts

| Record or relation | Count |
| --- | ---: |
| `CompanyProfile` (`key=main`) | 1 |
| `CompanyHighlight` | 3 |
| `ApplicationScenario` | 6 |
| `Product` | 10 |
| `ProductTag` | 30 |
| `ProductFeature` | 29 |
| `ProductCategory` | 6 |
| `ScenarioProduct` | 13 |
| `CategoryProduct` | 12 |
| `Honor` | 19 |
| `PageSection` | 17 |

Honor breakdown: 5 qualification, 4 management, 7 research, and 3 green/honor
items. Page sections: 6 about, 6 market, and 5 contact sections.

The `pv` category has an empty static `productKeys` list but an explicit
`fallbackProduct.key` of `photovoltaic-cable`; that direct mapping was frozen as
one ordered category relation. Every published product has at least one seeded
scenario or category relation.

## Intentionally unmapped or skipped fields

No requested content class was skipped. The following source fields have no
corresponding CMS model field and were not fabricated into another field:

- Product `summary`, `specification`, and `isFeatured` are absent from the
  current `productCatalog`; the migration uses the model's empty/false creation
  defaults.
- Application-scenario `accentLabel` is not represented by
  `ApplicationScenario`.
- Honor `orientation` and `ratio` are presentation metadata without model
  fields; `year` is absent and remains `NULL`.
- Page hero `code`, `highlight`, `breadcrumb`, `heroMeta`, contact icons/links,
  and multi-image gallery arrays are not represented by `PageSection`. Clear
  overview, list, workflow, cooperation, contact, and map content was imported;
  the map URL is retained as the clear section body.

## TDD evidence

### RED

Before the migration existed:

```text
.\.venv\Scripts\python.exe manage.py test core.tests_cms_seed -v 2
Found 6 test(s).
...
Ran 6 tests ...
FAILED (failures=6)
AssertionError: CMS seed migration is missing: No module named 'core.migrations.0006_seed_site_content'
```

### GREEN

After the minimal migration implementation:

```text
.\.venv\Scripts\python.exe manage.py test core.tests_cms_seed -v 2
Found 6 test(s).
Applying core.0006_seed_site_content... OK
Ran 6 tests ... OK
```

The tests cover empty-database creation, repeated calls without duplicates,
non-overwrite of a manually edited `Product.title`, legacy image paths,
published-product relationship coverage, and reverse noop.

## Verification

```text
.\.venv\Scripts\python.exe manage.py migrate
Applying core.0006_seed_site_content... OK

.\.venv\Scripts\python.exe manage.py test core.tests_cms_seed -v 2
Ran 6 tests ... OK

.\.venv\Scripts\python.exe manage.py test core.tests_cms_api -v 2
Ran 11 tests ... OK

.\.venv\Scripts\python.exe manage.py makemigrations --check --dry-run
No changes detected

.\.venv\python.exe manage.py check
System check identified no issues (0 silenced).
```

Actual database read-back confirmed the counts above, all non-empty legacy image
paths begin with `/cable-assets/`, and the published-product-without-relation
set is empty.
