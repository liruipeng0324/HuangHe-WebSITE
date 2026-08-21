import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import path from 'node:path'

const srcRoot = path.resolve(import.meta.dirname, '..')
const appSource = readFileSync(path.join(srcRoot, 'App.vue'), 'utf8')
const brandStats = readFileSync(path.join(srcRoot, 'components/BrandStats.vue'), 'utf8')
const newsHighlights = readFileSync(path.join(srcRoot, 'components/NewsHighlights.vue'), 'utf8')

describe('homepage reveal motion', () => {
  it('reveals the non-numeric about content as a scoped sequence', () => {
    assert.match(brandStats, /querySelectorAll\('\.brand-stats-panel > \.kicker, \.brand-stats-panel > h2, \.about-claim'\)/)
    assert.match(brandStats, /querySelector\('\.about-more'\)/)
    assert.match(brandStats, /duration: 0\.45, stagger: 0\.06/)
  })

  it('reveals news event rows after the existing news groups', () => {
    assert.match(newsHighlights, /fromTo\('\.news-desk-event-row'/)
    assert.match(newsHighlights, /duration: 0\.42,\s*stagger: 0\.08/)
  })

  it('gives the homepage footer its own scoped reveal lifecycle', () => {
    assert.match(appSource, /<SiteFooter[^>]*class="home-site-footer"/)
    assert.match(appSource, /let footerCtx = null/)
    assert.match(appSource, /footerCtx = createGsapContext\(footer, /)
    assert.match(appSource, /footerCtx\?\.revert\(\)/)
  })

  it('does not add a second scroll-driven animation to numeric values', () => {
    assert.match(brandStats, /animateCounter/)
    assert.doesNotMatch(brandStats, /counter[\s\S]{0,260}scrollTrigger/)
    assert.doesNotMatch(appSource, /home-contact-cta/)
  })
})
