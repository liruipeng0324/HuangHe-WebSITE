# Product detail drawer content refinement rollback

This marker captures the three files changed for the 2026-08-17 product-detail content refinement. It is independent of the earlier product-detail drawer rollback marker and does not include unrelated work already present in the working tree.

## Scope

- `frontend/src/components/ProductDetailDrawer.vue`
- `frontend/src/components/product-detail-drawer.test.js`
- `frontend/src/data/siteContent.js`

## Restore procedure

Restore only the three snapshot files in this directory to their matching project paths. Do not use `git reset`, `git checkout`, or a broad cleanup because the repository contains unrelated user work.

## Pre-change SHA-256

| Snapshot | SHA-256 |
|---|---|
| `ProductDetailDrawer.vue` | `19C4ED96E2B6FF78472DAF91BB73DB0D1A6CDD12F179B0E5533B825E72D7E01B` |
| `product-detail-drawer.test.js` | `554FFBE676439882854CFCEE8670CF1238216579A91EAE185820E7DDFFAFB8AB` |
| `siteContent.js` | `69B984F62706E5F2590A488400124645B0C5E2F2174AB05A1174DB1E06C1C571` |

