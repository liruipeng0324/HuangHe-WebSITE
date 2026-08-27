# Partner Transparent Logo Processing Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace partner-image border cropping with backend transparent-background extraction and resize newly uploaded logos so the visible subject occupies 60%–80% of the generated canvas.

**Architecture:** Keep the behavior scoped to `Partner` uploads. A Pillow service will identify light/white background and alpha pixels, convert background pixels to alpha, calculate the subject bounding box, add controlled transparent padding, and save a PNG source before the existing WebP derivative is generated. Model validation and save-time processing will share the same threshold and reject empty or undersized subjects.

**Tech Stack:** Django model lifecycle and validation, Pillow, `ContentFile`, existing CMS optimized-image pipeline, Django `TestCase`.

## Global Constraints

- Effective subject width and height in the generated transparent PNG must each be between 60% and 80% of the canvas.
- Newly uploaded partner images must be processed in the backend; existing `/cable-assets/` legacy paths remain untouched.
- The frontend contract remains unchanged: it continues to consume the partner image URL and `imageMeta`.
- Preserve unrelated user changes and do not reset, clean, or overwrite the dirty worktree.

---

### Task 1: Specify transparent-logo behavior with failing tests

**Files:**
- Modify: `core/tests_partners.py`
- Test: `core/tests_partners.py`

**Interfaces:**
- Consumes: `Partner.objects.create(image=...)` and the existing `Partner.clean()`/`save()` lifecycle.
- Produces: assertions for transparent PNG output, visible-subject bounds, and invalid upload rejection.

- [x] **Step 1: Write failing tests**

Add tests that create white-canvas logo uploads with both ordinary and sparse colored centers, then assert the saved partner source is PNG with alpha, its non-transparent bounding box width and height are each between 60% and 80% of the saved canvas, and the optimized WebP still loads. Replace the old more-than-70%-whitespace rejection expectation with a fully blank upload test that expects `ValidationError`.

- [x] **Step 2: Run focused tests to verify the new expectations fail**

Run:

```powershell
.venv/Scripts/python.exe manage.py test core.tests_partners.PartnerModelTests -v 1
```

Expected: the current implementation fails because it stores an opaque cropped image, rejects sparse-but-valid logos, and does not produce the 60%–80% subject bounds.

### Task 2: Replace partner normalization with transparent PNG processing

**Files:**
- Modify: `core/services/image_processing.py:80-190`
- Modify: `core/models.py:414-446`
- Create: `core/management/commands/normalize_partner_assets.py`
- Create: `core/migrations/0016_partner_transparent_assets.py`
- Modify: `core/content_seed.py:19-90`
- Modify: `frontend/src/data/siteContent.js:360-374`
- Create: `frontend/public/cable-assets/partners/normalized/*.png`

**Interfaces:**
- Consumes: uploaded image field files and the existing `validate_partner_image_content()` call path.
- Produces: `normalize_partner_image()` returning `(basename, ContentFile)` where the content is a transparent PNG with a 60%–80% subject bounding box.

- [x] **Step 1: Implement background-to-alpha extraction**

Convert the oriented image to RGBA. For transparent inputs, retain alpha; for opaque images, treat near-white/light-neutral background pixels within the configured tolerance as background and set their alpha to zero. Preserve non-background pixels, including anti-aliased edges, with a soft alpha transition rather than replacing the logo with a solid rectangle.

- [x] **Step 2: Implement bounded subject resizing**

Find the non-transparent bounding box. Reject images without a subject. Scale the subject to a target occupancy of 70% on each axis, clamp the result so both axes stay within 60%–80%, create a transparent canvas, center the subject, and return a `.png` `ContentFile`.

- [x] **Step 3: Connect the new normalizer to Partner validation and save**

Keep `Partner.clean()` as the form-time guard and `Partner.ensure_image_variant()` as the save-time guard. Process only pending uploaded files, not legacy `/cable-assets/` strings. Clear old metadata before the shared derivative pipeline runs.

- [x] **Step 4: Normalize existing static partner assets and switch their paths**

Run `manage.py normalize_partner_assets` to generate the 14 transparent assets under `frontend/public/cable-assets/partners/normalized/`. Update `core/content_seed.py` and `frontend/src/data/siteContent.js` to use those paths, and apply migration `0016_partner_transparent_assets` so the current database records use the generated assets without deleting the original files.

- [x] **Step 5: Run focused tests to verify the implementation passes**

Run:

```powershell
.venv/Scripts/python.exe manage.py test core.tests_partners.PartnerModelTests core.tests_image_processing -v 1
```

Expected: all focused tests pass, including alpha-channel and 60%–80% bound assertions.

### Task 3: Full regression and served-content verification

**Files:**
- No additional production files.

**Interfaces:**
- Consumes: the completed partner processing path and existing CMS API.
- Produces: verified backend test, migration, endpoint, and diff checks.

- [x] **Step 1: Run full Django regression**

Run `.venv/Scripts/python.exe manage.py test core -v 1`; expect all tests to pass with no system-check errors.

- [x] **Step 2: Confirm no schema migration is required**

Run `.venv/Scripts/python.exe manage.py makemigrations --check`; expect `No changes detected`.

- [x] **Step 3: Verify served pages and API**

Run `cmd /c npm.cmd run build`, then request `http://127.0.0.1:8000/market/`, the content API, and one normalized partner asset; expect HTTP 200 and the existing partner collection contract.

- [x] **Step 4: Check the worktree diff**

Run `git diff --check`; expect no whitespace errors. Preserve unrelated dirty files and do not create a destructive cleanup commit.
