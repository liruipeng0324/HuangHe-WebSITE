import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import path from 'node:path'

const root = path.resolve(import.meta.dirname, '..')
const component = readFileSync(path.join(root, 'components', 'NewsHighlights.vue'), 'utf8')
const style = readFileSync(path.join(root, 'style.css'), 'utf8')

describe('screen 5 news and events', () => {
  it('contains two featured activities and a latest news feed', () => {
    assert.match(component, /news-desk-lead/)
    assert.match(component, /news-desk-event-strip/)
    assert.match(component, /items\.slice\(2\)/)
    assert.match(component, /news-desk-empty/)
    assert.match(component, /IntersectionObserver/)
    assert.match(component, /timeline\?\.restart\(\)/)
    assert.match(style, /news-desk--active \.news-desk-timeline::before/)
    assert.match(component, /const items = \[\]/)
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
  })
})
