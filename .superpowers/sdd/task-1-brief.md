# Task 1 brief: reusable backend image asset processing

Read the full plan at `docs/superpowers/plans/2026-08-25-unified-cms-image-adaptation.md` first. You own only Task 1.

Goal: add a reusable Django/Pillow image asset layer for every CMS upload model. New uploads must preserve the original source, record actual width/height/ratio, and create a WebP derivative with a 2400px long-edge cap and quality 88. Correct EXIF orientation before deriving. The implementation must support `News`, `HomepageScreen.background_image`, `ApplicationScenario`, `Product`, `Honor`, `TechnicalAchievement`, and `PageSection`.

Allowed write scope:
- `core/services/image_processing.py`
- `core/services/image_asset.py`
- `core/models.py`
- `core/tests_image_processing.py`
- `core/migrations/0012_cms_image_assets.py`

Do not modify API serializers, views, frontend files, unrelated tests, project configuration, or user changes. You are not alone in this repo; do not reset, checkout, or revert other work.

Required interfaces:
- `inspect_image(file_obj)` returns `width`, `height`, `ratio`.
- `build_web_variant(file_obj, model_name)` returns `(unique_webp_name, ContentFile)`.
- `resolve_image_metadata(instance)` returns a metadata dictionary or `None`.
- `CmsImageAssetMixin` provides `image_width`, `image_height`, `image_ratio`, `optimized_image`, `source_image_field`, and `ensure_image_variant()`; its save hook processes changed/new uploads and clears derivative metadata on removal.

TDD is mandatory: write focused tests first, run them and observe the expected failure, then implement the minimum code and rerun them. Use real Pillow image fixtures, not invalid byte stubs. The original source file must remain unchanged. Make the migration deterministic and run the focused test plus `manage.py check` and `makemigrations --check --dry-run` before reporting.

Write a full report to `.superpowers/sdd/technical-image-backend-report.md` with status, changed files, exact commands and results, migration name, and concerns. Return only a short summary after writing the report.
