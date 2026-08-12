# 首页新闻区与新闻中心联动 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make the homepage news section and `/news/` share API-first news data with local fallback and item-specific detail links.

**Architecture:** Put news normalization and list loading in `frontend/src/data/newsData.js`. `NewsHighlights` loads the shared list for the homepage, while `InternalPage` uses the same helper for the news archive and retains its existing detail loading behavior.

**Tech Stack:** Vue 3, Vite, native Fetch API, Node test runner.

## Global Constraints

- Preserve the existing desktop visual baseline and responsive breakpoints.
- Keep `frontend/src/data/siteContent.js` as the local source of confirmed fallback news.
- Do not add backend endpoints or invent news content.

---

### Task 1: Shared news data layer

**Files:**
- Create: `frontend/src/data/newsData.js`
- Test: `frontend/src/data/newsData.test.js`

- [ ] Write tests for field normalization and API-first/fallback behavior.
- [ ] Run the focused test and confirm it fails before implementation.
- [ ] Implement `normaliseNewsItem`, `normaliseNewsItems`, `getFallbackNewsItems`, and `fetchNewsList`.
- [ ] Run the focused test and confirm it passes.

### Task 2: Homepage news linkage

**Files:**
- Modify: `frontend/src/components/NewsHighlights.vue`
- Modify: `frontend/src/components/news/news-integration.test.js`

- [ ] Add failing assertions for shared loader usage and item-specific detail links.
- [ ] Implement API loading with local initial fallback and replace generic `/news/` item links with `/news/:id/`.
- [ ] Run the focused integration test.

### Task 3: News center reuse and final verification

**Files:**
- Modify: `frontend/src/InternalPage.vue`
- Modify: `frontend/src/components/news/news-integration.test.js`

- [ ] Replace duplicated list normalization/loading with the shared data layer.
- [ ] Run focused news tests, the complete frontend test set, and Vite production build.
- [ ] Run the Impeccable detector once on changed UI targets.
