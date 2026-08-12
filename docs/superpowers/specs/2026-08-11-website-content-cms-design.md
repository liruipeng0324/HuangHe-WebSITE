# Website Content CMS Design

## 1. Goal

Extend the existing Django backend into a lightweight website content management system so authorized company staff can update published website content through Django Admin without editing source code.

The CMS must preserve the current Vue 3 visual implementation, existing URLs, existing inquiry workflow, and the in-progress News CMS work already present in the working tree.

## 2. Scope

### Included in the MVP

- Continue managing news and contact inquiries through Django Admin.
- Manage products and their application-scenario relationships.
- Manage application scenarios.
- Manage honors and certificates.
- Manage editable text and image sections for About, Market, and Contact pages.
- Upload website content images through Django Media.
- Publish, unpublish, order, search, and filter content from Django Admin.
- Expose public read-only JSON APIs that return published records only.
- Seed the database from the current hard-coded website content once.
- Keep the current static frontend data as a temporary runtime fallback.
- Provide separate editor and publisher permissions through Django groups.

### Excluded from the MVP

- Replacing Django Admin with a custom administration frontend.
- Replacing Django with Wagtail or another CMS framework.
- Allowing editors to change Vue templates, CSS, GSAP animations, responsive layout, organization-chart geometry, or production-equipment interaction settings.
- Visual drag-and-drop page construction.
- Revision history, scheduled publishing, approval workflows, multilingual content, or external object storage.
- Moving inquiry records into the public content API.

## 3. Architecture

The existing `core` Django application remains the backend boundary. The CMS adds structured models and admin classes to `core`, while preserving `ContactInquiry` and `News`. Public clients consume read-only JSON. Vue components continue to own layout and interaction behavior and map API records into their existing display structures.

The frontend requests CMS content during application startup. A successful API response becomes the content source. A request failure, malformed response, or empty unseeded database causes the frontend to use the current `frontend/src/data/siteContent.js` values. This fallback is transitional and remains available until production content has been verified after deployment.

No public write API is introduced. Staff edits are performed through authenticated Django Admin pages protected by Django permissions and CSRF middleware.

## 4. Data Model

All public content models use the same publishing vocabulary:

- `draft`: visible in Admin only.
- `published`: eligible for public API responses.
- `offline`: retained in Admin but excluded from public APIs.

All ordered content uses an integer `sort_order`, ascending, with primary-key ordering as the deterministic final tie-breaker.

### 4.1 Existing models

#### `ContactInquiry`

Retain the current fields, Admin behavior, and POST-only `/api/contact-inquiries/` endpoint. This is operational data, not public CMS content.

#### `News`

Retain the current model, image upload, status, recommendation, sorting, `/api/news/`, and `/api/news/<id>/` behavior. The implementation must not recreate or discard the current uncommitted News work.

### 4.2 New models

#### `ApplicationScenario`

- `key`: unique stable API identifier used by current product filtering.
- `title`: Chinese display name.
- `english_title`: English display label.
- `description`: public description.
- `image`: uploaded image, optional during migration.
- `legacy_image_path`: existing `/cable-assets/...` path used until an editor uploads a replacement.
- `icon`: short existing visual marker.
- `status`: publishing status.
- `sort_order`: display order.
- `created_at`, `updated_at`: audit timestamps.

#### `Product`

- `name`: public product name.
- `slug`: unique stable identifier.
- `category`: existing product category label.
- `summary`: short public description.
- `specification`: optional specification text.
- `image`: uploaded image, optional during migration.
- `legacy_image_path`: existing `/cable-assets/...` path.
- `scenarios`: many-to-many relationship with `ApplicationScenario`.
- `is_featured`: homepage recommendation flag.
- `status`: publishing status.
- `sort_order`: display order.
- `created_at`, `updated_at`: audit timestamps.

#### `Honor`

- `title`: certificate or honor name.
- `year`: optional four-digit display year.
- `category`: existing honor classification.
- `description`: optional public description.
- `image`: uploaded certificate image, optional during migration.
- `legacy_image_path`: existing `/cable-assets/...` path.
- `status`: publishing status.
- `sort_order`: display order.
- `created_at`, `updated_at`: audit timestamps.

#### `PageSection`

- `page_key`: constrained choice of `about`, `market`, or `contact`.
- `section_key`: stable identifier matching a known Vue-rendered section.
- `title`: section heading.
- `subtitle`: optional supporting heading.
- `body`: plain text content; line breaks are preserved.
- `image`: optional uploaded image.
- `legacy_image_path`: optional existing `/cable-assets/...` path.
- `status`: publishing status.
- `sort_order`: section order where the component supports ordering.
- `created_at`, `updated_at`: audit timestamps.

`(page_key, section_key)` is unique. Only section keys explicitly mapped by the frontend are rendered. Unknown keys may be retained in Admin but are ignored by the frontend, preventing accidental layout changes.

## 5. Image Resolution

Each content payload exposes one `image` URL:

1. Return the uploaded `ImageField.url` when an uploaded file exists.
2. Otherwise return `legacy_image_path` when present.
3. Otherwise return an empty string.

Uploaded files use model-specific directories below `MEDIA_ROOT`: `products/`, `scenarios/`, `honors/`, `pages/`, and the existing `news/` directory.

## 6. Public API

Add one endpoint:

`GET /api/site-content/`

The response shape is versioned at the envelope level:

```json
{
  "version": 1,
  "products": [],
  "applicationScenarios": [],
  "honors": [],
  "pageSections": {
    "about": {},
    "market": {},
    "contact": {}
  }
}
```

Rules:

- Only `published` records are returned.
- Products include scenario keys, not nested scenario objects.
- `pageSections` is keyed first by page and then by `sectionKey` for deterministic frontend lookup.
- The endpoint accepts `GET` only; write methods return HTTP 405.
- The endpoint returns HTTP 200 with empty collections when no published records exist.
- Existing `/api/news/` and `/api/news/<id>/` contracts remain unchanged.
- Database exceptions are not converted into static data by Django; frontend fallback owns degraded behavior, while backend failures remain observable as non-2xx responses.

## 7. Django Admin

Each new model is registered with:

- columns for title/name, status, sort order, and update time;
- status and category/page filters where applicable;
- search over user-facing titles and descriptions;
- explicit ordering matching the public API;
- readonly audit timestamps;
- an image thumbnail where an image is available;
- product scenario selection using `filter_horizontal` or an equivalent built-in relation widget.

Admin site labels are Chinese. Existing SimpleUI integration remains in place.

## 8. Permissions

Create two Django groups in an idempotent data migration:

- `内容编辑`: view/add/change permissions for News, Product, ApplicationScenario, Honor, and PageSection; no delete permission and no permission to change authentication, inquiries, or site configuration.
- `内容发布`: the same content permissions including delete permission. Publishing remains represented by permission to set a record's status to `published` or `offline`.

Because Django model permissions cannot restrict individual field values, the Admin forms enforce status choices:

- users in `内容编辑` may save `draft` only;
- superusers and members of `内容发布` may select all statuses.

Contact inquiry permissions continue to be assigned separately by administrators.

## 9. Initial Data Migration

A single idempotent Django data migration creates records from the current static content using stable keys/slugs and `update_or_create`. It must:

- preserve current text, order, relationships, recommendation flags, and legacy asset paths;
- publish seeded records so the API reproduces the current visible website;
- avoid overwriting later staff edits when rerun; only create missing records after the first successful seed;
- create the editor and publisher groups idempotently;
- leave existing News rows unchanged because the current News migration already owns their initial data.

The migration must be tested against a migrated test database, not only the developer's existing `db.sqlite3`.

## 10. Frontend Integration Contract

Add a focused content loader module that:

- requests `/api/site-content/` once per page load;
- validates the envelope version and top-level collection types;
- maps camelCase API fields into the existing component-facing objects;
- merges only valid CMS collections into static defaults;
- retains static defaults for missing or invalid sections;
- does not change component layout, GSAP behavior, desktop styling, or responsive breakpoints.

The initial integration covers current consumers of products, application scenarios, honors, and mapped About/Market/Contact page sections. Components with complex internal static structures remain unchanged unless their content is explicitly represented by one of the approved models.

## 11. Error Handling and Safety

- Invalid public methods return HTTP 405.
- Draft and offline records never appear in public responses.
- Missing images serialize as an empty string.
- Uploaded media paths are generated through Django storage; user-supplied filesystem paths are never accepted.
- Admin forms validate stable keys and slugs and prevent duplicate page-section keys.
- Frontend request failures are non-blocking and use static defaults without replacing already-rendered content with empty arrays.
- No migration deletes static assets or source data.

## 12. Verification

Backend acceptance checks:

- model constraints, ordering, relationships, and image resolution tests;
- published-only API tests and method restriction tests;
- Admin registration, filters, search, relation widgets, and role-based status tests;
- idempotent seed and permission-group migration tests;
- existing News and ContactInquiry tests remain green;
- `manage.py makemigrations --check --dry-run`, `manage.py migrate`, `manage.py check`, and the Django test suite pass.

Frontend acceptance checks:

- valid CMS data replaces matching static defaults;
- network failure, malformed payload, and empty unseeded payload preserve static defaults;
- existing desktop layout remains unchanged;
- 360px, 390px, and 430px mobile behavior remains free of horizontal overflow;
- existing Node tests and Vite production build pass.

Final acceptance requires a migrated local database, an authenticated Admin smoke test, public API inspection, and browser verification of `/`, `/about/`, `/products/`, `/market/`, `/honors/`, `/news/`, and `/contact/`.

## 13. Delivery Boundaries

- Backend implementation owns `core/`, Django migrations, and `config/` API wiring.
- Frontend implementation owns the content loader and explicitly mapped Vue/data consumers.
- QA is read-only by default and reports exact failures before any corrective edits are assigned.
- Delegated workers must not modify `.codex/`, global configuration, unrelated visual code, or each other's file scopes.
- The primary agent reviews all patches and performs final integration and verification.
