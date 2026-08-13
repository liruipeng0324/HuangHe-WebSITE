import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { newsItems } from '../../data/siteContent.js'

const srcRoot = path.resolve(import.meta.dirname, '../..')
const internalSource = readFileSync(path.join(srcRoot, 'InternalPage.vue'), 'utf8')
const newsDataSource = readFileSync(path.join(srcRoot, 'data', 'newsData.js'), 'utf8')
const styleSource = readFileSync(path.join(srcRoot, 'style.css'), 'utf8')
const newsRoot = path.join(srcRoot, 'components', 'news')
const centerSource = existsSync(path.join(newsRoot, 'NewsCenter.vue'))
  ? readFileSync(path.join(newsRoot, 'NewsCenter.vue'), 'utf8')
  : ''
const highlightsSource = readFileSync(path.join(srcRoot, 'components', 'NewsHighlights.vue'), 'utf8')
const detailSource = existsSync(path.join(newsRoot, 'NewsDetail.vue'))
  ? readFileSync(path.join(newsRoot, 'NewsDetail.vue'), 'utf8')
  : ''

describe('news API integration and detail page', () => {
  it('requests the Django list endpoint and keeps static data as a non-empty fallback', () => {
    assert.match(newsDataSource, /fetchImpl\(['"]\/api\/news\/['"]/) 
    assert.match(internalSource, /const newsRecords = ref\(newsItems\.slice\(\)\)/)
    assert.match(newsDataSource, /apiItems\.length > 0/)
    assert.match(internalSource, /getFallbackNewsItems/)
  })

  it('parses the /news/:id/ path and requests the matching detail endpoint', () => {
    assert.match(internalSource, /const newsPathSegments = currentPath\.split\('\/'\)\.filter\(Boolean\)/)
    assert.match(internalSource, /const newsId = newsPathSegments\[1\] \|\| ''/)
    assert.match(internalSource, /fetch\(`\/api\/news\/\$\{encodeURIComponent\(newsId\)\}\/`/)
    assert.match(internalSource, /newsId && newsPathSegments\.length === 2/)
  })

  it('links each archive item to its own news detail path', () => {
    assert.match(centerSource, /:href="`\/news\/\$\{item\.id\}\/`"/)
    assert.match(highlightsSource, /fetchNewsList/)
    assert.match(highlightsSource, /:href="`\/news\/\$\{featuredItem\.id\}\/`"/)
    assert.match(highlightsSource, /:href="`\/news\/\$\{item\.id\}\/`"/)
    assert.match(highlightsSource, /getFallbackNewsItems/)
    assert.doesNotMatch(internalSource, /<a href="\/contact\/">/)
    assert.equal(existsSync(path.join(newsRoot, 'NewsCenter.vue')), true)
    assert.equal(existsSync(path.join(newsRoot, 'NewsDetail.vue')), true)
  })

  it('separates the first confirmed story from the compact mobile timeline', () => {
    assert.match(centerSource, /featuredItem/)
    assert.match(centerSource, /latestItems/)
    assert.match(centerSource, /news-archive-featured/)
    assert.match(centerSource, /news-archive-timeline/)
    assert.match(centerSource, /查看详情 <span aria-hidden="true">→<\/span>/)
    assert.doesNotMatch(centerSource, /查看详情入口/)
  })

  it('provides a compact mobile date without losing the accessible full date', () => {
    assert.match(centerSource, /formatShortNewsDate/)
    assert.match(centerSource, /news-archive-date-long/)
    assert.match(centerSource, /news-archive-date-short/)
    assert.match(styleSource, /news-archive-date-short\s*\{[\s\S]*display:\s*none/)
    assert.match(styleSource, /news-archive-date-long\s*\{[\s\S]*display:\s*none/)
  })

  it('keeps the static item compatible with the backend news contract', () => {
    const fallbackItem = newsItems[0]
    assert.ok(fallbackItem)
    for (const field of ['id', 'date', 'tag', 'title', 'summary', 'content', 'image', 'author', 'publishedAt', 'isFeatured']) {
      assert.ok(Object.hasOwn(fallbackItem, field), `missing fallback field: ${field}`)
    }
  })

  it('renders article content as safe text paragraphs and styles the detail view responsively', () => {
    assert.match(detailSource, /content\.split\(\/\\r\?\\n\\r\?\\n\|\\r\?\\n\/\)/)
    assert.doesNotMatch(detailSource, /v-html/)
    assert.match(styleSource, /\.news-detail-view\s*\{[\s\S]*display:/)
    assert.match(styleSource, /\.news-detail-view[^{]*\{[\s\S]*grid-template-columns:\s*1fr/)
  })
})
