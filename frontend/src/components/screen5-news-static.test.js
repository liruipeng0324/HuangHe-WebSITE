import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'

const root = path.resolve(import.meta.dirname, '..')
const component = readFileSync(path.join(root, 'components', 'NewsHighlights.vue'), 'utf8')
const style = readFileSync(path.join(root, 'style.css'), 'utf8')
const newsBackground = path.join(root, '..', 'public', 'cable-assets', 'news-events-background-v1.png')

describe('screen 5 news and events', () => {
  it('loads shared news content and exposes a latest news feed', () => {
    assert.match(component, /news-desk-lead/)
    assert.match(component, /featuredItem = computed\(\(\) => items\.value\.find\(\(item\) => item\.isFeatured\) \|\| items\.value\[0\] \|\| null\)/)
    assert.match(component, /news-desk-event-row/)
    assert.doesNotMatch(component, /news-desk-event-strip/)
    assert.match(component, /latestItems/)
    assert.match(component, /news-desk-empty/)
    assert.match(component, /IntersectionObserver/)
    assert.match(component, /timeline\?\.restart\(\)/)
    assert.match(style, /news-desk--active \.news-desk-timeline::before/)
    assert.match(component, /fetchNewsList/)
    assert.match(component, /getFallbackNewsItems/)
    assert.match(component, /:href="`\/news\/\$\{featuredItem\.id\}\/`"/)
    assert.match(component, /news-feature-image/)
    assert.match(component, /featuredItem\.image/)
    assert.match(component, /latestItems/)
    assert.match(component, /暂无更多新闻/)
    assert.match(component, /find\(\(item\) => item\.isFeatured\)/)
    assert.match(component, /NEWS & EVENTS/)
  })
  it('uses a responsive three-column editorial layout', () => {
    assert.match(style, /\.news-highlights-grid\s*\{[^}]*grid-template-columns:\s*1fr 1fr 1\.15fr/s)
    assert.match(style, /\.news-feature-image\s*\{/) 
    assert.match(style, /\.news-feature-card:hover/) 
    assert.match(style, /\.news-screen5\s*\{[^}]*justify-content:\s*center/s)
    assert.match(style, /\.news-list-card\s*\{[^}]*overflow:\s*visible/s)
    assert.match(style, /news-desk-timeline-grow/)
    assert.match(component, /news-desk-empty/)
    assert.match(style, /\.home-main > \.news-highlights \.section-heading-row \.text-link[\s\S]*?min-height:\s*44px/)
    assert.doesNotMatch(component, /fromTo\('\.news-desk-empty'/)
    assert.match(style, /\.news-desk-event-row/)
    assert.match(style, /\.news-desk-node/)
    assert.match(style, /prefers-reduced-motion/)
    assert.doesNotMatch(component, /index === 0 \? 'NEXT EVENT'/)
  })
  it('uses the generated background image behind the news and events content', () => {
    assert.equal(existsSync(newsBackground), true)
    assert.match(style, /background-image:[^;]*url\(['"]?\/cable-assets\/news-events-background-v1\.png/)
    assert.match(style, /background-size:\s*cover/)
    assert.match(style, /background-position:\s*center/)
  })
})
