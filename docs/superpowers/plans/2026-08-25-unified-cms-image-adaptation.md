# Unified CMS Image Adaptation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use subagent-driven-development to implement this plan task-by-task with review checkpoints.

**Goal:** Make every Django CMS image upload automatically preserve its original, produce a web-sized derivative with real dimensions, expose image metadata through the APIs, and render content images responsively without distortion or accidental cropping.

**Architecture:** Add one reusable abstract image-asset mixin to all seven CMS models with image uploads, including `News` and `HomepageScreen`. On save, Pillow reads the uploaded image, records width/height/ratio, and creates a WebP derivative capped at 2400px on the long edge while retaining the source file. A shared serializer returns the optimized URL and metadata; the frontend uses that metadata for ratio-aware content images and retains `cover` only for deliberately full-bleed backgrounds.

**Tech Stack:** Django 6, Pillow 12, Django migrations/management commands, Vue 3, Vite, Node test runner, CSS `object-fit` and `aspect-ratio`.

## Global Constraints

- Preserve the current Django, Vue 3, Vite, GSAP, SimpleUI, API, and CMS structure.
- Apply the same upload behavior to `News`, `HomepageScreen.background_image`, `ApplicationScenario`, `Product`, `Honor`, `TechnicalAchievement`, and `PageSection`.
- Never overwrite or delete the source upload when creating the optimized derivative.
- Limit the optimized derivative to a 2400px long edge, preserve aspect ratio, correct EXIF orientation, and use WebP quality 88.
- Do not crop certificate/document images; use `contain` for document/content presentation. Full-bleed hero/background scenes may continue using `cover` intentionally.
- Existing records and legacy static paths must remain valid when no upload metadata is available.
- Production code is written only after a covering test has failed for the requested behavior.
- Do not modify unrelated frontend visual systems or business data.

---

### Task 1: Reusable backend image asset processing

**Files:**
- Create: `core/services/image_processing.py`
- Create: `core/services/image_asset.py`
- Modify: `core/models.py`
- Test: `core/tests_image_processing.py`
- Create: `core/migrations/0012_cms_image_assets.py`

**Interfaces:**
- `inspect_image(file_obj) -> dict` returns `width`, `height`, `ratio`, and normalized orientation-safe dimensions.
- `build_web_variant(file_obj, model_name) -> tuple[str, ContentFile]` returns a unique `.webp` storage name and a seekable derivative capped at 2400px.
- `resolve_image_metadata(instance) -> dict | None` returns `{'width': int, 'height': int, 'ratio': float}` from stored metadata or a readable existing upload.
- `CmsImageAssetMixin` exposes `image_width`, `image_height`, `image_ratio`, `optimized_image`, `source_image_field`, `ensure_image_variant()`, and hooks `save()` to process changed/new uploads.

- [ ] **Step 1: Write the failing processing and model tests.**

```python
def test_large_upload_is_inspected_and_web_variant_is_bounded():
    upload = make_image_upload('source.png', size=(5000, 3000), image_format='PNG')
    details = inspect_image(upload)
    name, derivative = build_web_variant(upload, 'product')
    assert details == {'width': 5000, 'height': 3000, 'ratio': 1.6667}
    assert name.endswith('.webp')
    assert Image.open(derivative).size == (2400, 1440)

def test_each_cms_image_model_records_metadata_and_keeps_original_upload():
    with override_settings(MEDIA_ROOT=temp_media):
        record = Product.objects.create(key='image-test', title='图片测试', image=make_image_upload('source.png', (1200, 800)))
        record.refresh_from_db()
        assert (record.image_width, record.image_height) == (1200, 800)
        assert float(record.image_ratio) == 1.5
        assert record.image.name.endswith('source.png')
        assert record.optimized_image.name.endswith('.webp')
        assert Image.open(record.image.path).size == (1200, 800)

def test_homepage_background_uses_background_image_as_the_source_field():
    screen = HomepageScreen.objects.create(key='image-screen', title='图片屏', background_image=make_image_upload('hero.png', (1600, 900)))
    assert (screen.image_width, screen.image_height) == (1600, 900)

def test_missing_or_legacy_image_metadata_is_safe():
    legacy = Product.objects.create(key='legacy-image', title='旧图', legacy_image_path='/cable-assets/legacy.png')
    assert resolve_image_metadata(legacy) is None
```

- [ ] **Step 2: Run the focused test file and confirm the expected RED failure.**

Run: `.venv/Scripts/python.exe manage.py test core.tests_image_processing -v 2`

Expected: FAIL because the image service, metadata fields, and model mixin do not exist yet.

- [ ] **Step 3: Implement the minimal image processing service.**

Use Pillow with `ImageOps.exif_transpose`, `Image.thumbnail((2400, 2400), Image.Resampling.LANCZOS)`, RGB/RGBA conversion, and WebP `quality=88`. Store the source untouched, return a unique derivative path under `optimized/<model_name>/`, and quantize the ratio to four decimal places. Raise a validation error for unreadable uploads rather than silently publishing a corrupt file.

- [ ] **Step 4: Implement the abstract model mixin and apply it to all upload models.**

Add editable-false fields `image_width`, `image_height`, `image_ratio`, and `optimized_image`. Set `source_image_field = 'image'` for `News`, `ApplicationScenario`, `Product`, `Honor`, `TechnicalAchievement`, and `PageSection`; set `source_image_field = 'background_image'` for `HomepageScreen`. On a new/changed source upload, call the processing service before the model save. On removal, clear metadata and the derivative reference. Delete only a replaced derivative after the new record has been saved.

- [ ] **Step 5: Generate and apply the migration, then rerun the focused tests.**

Run: `.venv/Scripts/python.exe manage.py makemigrations core --noinput`

Run: `.venv/Scripts/python.exe manage.py migrate`

Run: `.venv/Scripts/python.exe manage.py test core.tests_image_processing -v 2`

Expected: the focused tests pass and migration `0012_cms_image_assets.py` is applied.

---

### Task 2: Unified image URL/metadata API and backfill command

**Files:**
- Modify: `core/services/image_url.py`
- Modify: `core/cms_api.py`
- Modify: `core/views.py`
- Create: `core/management/commands/normalize_uploaded_images.py`
- Test: `core/tests_image_api.py`
- Modify: `core/tests.py`, `core/tests_content_services.py`, `core/tests_cms_api.py`, `core/tests_technical_achievements.py`

**Interfaces:**
- `resolve_image_url(instance)` prefers `optimized_image.url`, then the source upload URL, then the legacy path.
- `serialize_image_metadata(instance) -> dict | None` returns dimensions and ratio without changing the legacy response when no readable upload exists.
- `_news_image_url(news)` delegates to the shared image URL service.
- The management command `normalize_uploaded_images` is idempotent and reports processed/skipped counts.

- [ ] **Step 1: Write failing API and command tests.**

```python
def test_site_content_returns_optimized_image_and_metadata_for_every_image_collection():
    product = Product.objects.create(key='api-image', title='API 图片', status='published', image=make_image_upload('api.png', (1200, 800)))
    payload = build_site_content_payload()
    record = next(item for item in payload['productCatalog'] if item['key'] == product.key)
    assert record['image'].endswith('.webp')
    assert record['imageMeta'] == {'width': 1200, 'height': 800, 'ratio': 1.5}

def test_news_api_uses_the_same_image_metadata_contract():
    news = News.objects.create(title='带图新闻', status='published', image=make_image_upload('news.png', (900, 600)))
    payload = client.get('/api/news/').json()['items'][0]
    assert payload['image'].endswith('.webp')
    assert payload['imageMeta']['ratio'] == 1.5

def test_normalize_uploaded_images_is_idempotent():
    result = call_command('normalize_uploaded_images', stdout=output)
    assert 'processed=1' in output.getvalue()
    output.seek(0); output.truncate(0)
    call_command('normalize_uploaded_images', stdout=output)
    assert 'processed=0' in output.getvalue()
```

- [ ] **Step 2: Run the focused API tests and confirm RED.**

Run: `.venv/Scripts/python.exe manage.py test core.tests_image_api core.tests -v 2`

Expected: FAIL because API serializers still return source URLs and no `imageMeta`.

- [ ] **Step 3: Add the shared URL/metadata serializers and wire every CMS serializer.**

Add `imageMeta` to product, scenario, honor, technical achievement, page section, and homepage screen records. For technical achievements, use actual uploaded `imageMeta.ratio` when available and retain the manually seeded `ratio` as the fallback. Update news list/detail payloads in the same way. Keep `legacy_image_path` and static `/cable-assets/` records working.

- [ ] **Step 4: Add the idempotent backfill command.**

Iterate the seven upload models, call `ensure_image_variant()` for rows with a readable source upload and missing/stale metadata, count `processed` and `skipped`, and never fail the whole command for an unreadable legacy file. Support `--model` with the exact model names `news`, `homepage`, `scenario`, `product`, `honor`, `technical`, and `page` for targeted repair.

- [ ] **Step 5: Run backend focused tests and update exact legacy assertions.**

Run: `.venv/Scripts/python.exe manage.py test core.tests_image_processing core.tests_image_api core.tests core.tests_content_services core.tests_cms_api core.tests_technical_achievements -v 2`

Expected: all focused tests pass, with source URL assertions changed only where the new optimized derivative is intentionally returned.

---

### Task 3: Responsive frontend image presentation

**Files:**
- Create: `frontend/src/utils/imagePresentation.js`
- Create: `frontend/src/utils/imagePresentation.test.js`
- Modify: `frontend/src/components/HonorsPage.vue`
- Modify: `frontend/src/components/ProductSystem.vue`
- Modify: `frontend/src/components/ProductDetailDrawer.vue`
- Modify: `frontend/src/components/ApplicationScenarios.vue`
- Modify: `frontend/src/InternalPage.vue`
- Modify: `frontend/src/style.css`
- Add/modify focused frontend static tests next to the changed components.

**Interfaces:**
- `getImageRatio(record, fallback = 1) -> number` prefers `record.imageMeta.ratio`, then `record.ratio`, then the fallback.
- `getImageFit(context) -> 'contain' | 'cover'` returns `contain` for certificate/document/product content and `cover` only for full-bleed background contexts.
- `applyNaturalImageRatio(event, fallback) -> number` provides a safe runtime fallback for legacy records with no API metadata.

- [ ] **Step 1: Write the failing utility and presentation contract tests.**

```js
it('prefers backend image metadata and falls back to the legacy ratio', () => {
  assert.equal(getImageRatio({ imageMeta: { ratio: 1.5 }, ratio: 0.7 }), 1.5)
  assert.equal(getImageRatio({ ratio: 0.7 }), 0.7)
  assert.equal(getImageRatio({}, 1.2), 1.2)
})

it('uses contain for content documents and cover only for full-bleed backgrounds', () => {
  assert.equal(getImageFit('document'), 'contain')
  assert.equal(getImageFit('product'), 'contain')
  assert.equal(getImageFit('background'), 'cover')
})
```

- [ ] **Step 2: Run the focused frontend test and confirm RED.**

Run from `frontend`: `node --test src/utils/imagePresentation.test.js`

Expected: FAIL because the utility does not exist yet.

- [ ] **Step 3: Implement the utility and use metadata in CMS-backed components.**

Use `imageMeta.ratio` for certificate/technical frames, listen to image `load` for records without metadata, and keep the frame bounded by the existing responsive stage. Change document/content `<img>` elements from `object-fit: cover` to `contain`; keep homepage, hero, and application-scene backgrounds on `cover` because their composition intentionally fills the viewport. Add `decoding="async"` and preserve existing lazy/eager loading decisions.

- [ ] **Step 4: Add responsive CSS safeguards.**

Ensure every CMS content image has `max-width: 100%`, `max-height: 100%`, `min-width: 0`, and a bounded `aspect-ratio`/frame. At widths `<=900px`, use natural-height content frames where needed so portrait and landscape uploads do not overflow. Do not alter the existing GSAP stage geometry or scroll behavior.

- [ ] **Step 5: Run focused frontend tests and the Vite build.**

Run from `frontend`: `node --test src/utils/imagePresentation.test.js src/components/HonorsPage.cms.test.js src/components/honors-page-static.test.js`

Run from `frontend`: `npm run build`

Expected: focused tests pass and Vite produces a successful production build.

---

### Task 4: Integration verification and release notes

**Files:**
- Create: `docs/superpowers/qa/2026-08-25-unified-cms-image-adaptation-qa.md`
- Modify: `.superpowers/sdd/progress.md`

- [ ] **Step 1: Run the full backend and frontend gates.**

Run: `.venv/Scripts/python.exe manage.py check`

Run: `.venv/Scripts/python.exe manage.py makemigrations --check --dry-run`

Run: `.venv/Scripts/python.exe manage.py test -v 1`

Run from `frontend`: `npm test`

Run from `frontend`: `npm run build`

Run: `git diff --check`

- [ ] **Step 2: Run the local API and asset smoke checks.**

Request `GET http://127.0.0.1:8000/api/site-content/` and verify every returned uploaded record has either `imageMeta` or a legacy path. Request the optimized URL from one product, one honor, one technical achievement, one news item, and one homepage screen and verify HTTP 200 plus a WebP content type where an upload exists.

- [ ] **Step 3: Record evidence and remaining production responsibilities.**

Document test counts, migration status, command output, API status, and the distinction between local implementation and production media/static mapping. Do not claim visual browser acceptance without an actual served-browser check.

