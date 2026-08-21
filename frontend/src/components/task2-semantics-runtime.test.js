import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import path from 'node:path'

const root = path.resolve(import.meta.dirname, '..')
const app = readFileSync(path.join(root, 'App.vue'), 'utf8')
const internalPage = readFileSync(path.join(root, 'InternalPage.vue'), 'utf8')
const pageHero = readFileSync(path.join(root, 'components', 'PageHero.vue'), 'utf8')
const productsHero = readFileSync(path.join(root, 'components', 'ProductsHero.vue'), 'utf8')
const applicationScenarios = readFileSync(path.join(root, 'components', 'ApplicationScenarios.vue'), 'utf8')
const honorsPage = readFileSync(path.join(root, 'components', 'HonorsPage.vue'), 'utf8')

function countHeadings(source, level) {
  return (source.match(new RegExp(`<h${level}\\b`, 'g')) || []).length
}

function cssRule(source, selector) {
  const escapedSelector = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const match = source.match(new RegExp(`${escapedSelector}\\s*\\{([^}]*)\\}`))
  assert.ok(match, `Expected CSS rule for ${selector}`)
  return match[1]
}

describe('Task 2 semantic and runtime regressions', () => {
  it('keeps exactly one route-level h1 and demotes repeated internal headings', () => {
    assert.equal(countHeadings(app, 1), 1)
    assert.equal(countHeadings(pageHero, 1), 1)
    assert.equal(countHeadings(internalPage, 1), 0)
    assert.equal(countHeadings(productsHero, 1), 0)
    assert.equal(countHeadings(honorsPage, 1), 0)
    assert.match(applicationScenarios, /<h2 id="application-scenarios-title">\{\{ sectionTitle \}\}<\/h2>/)
    assert.match(honorsPage, /<h2 id="honors-qualifications-title">资质及荣誉<\/h2>/)
    assert.match(internalPage, /<h2 id="contact-title">联系我们<\/h2>/)
    assert.match(internalPage, /\.contact-page-heading h2[\s\S]*font-size:\s*clamp\(42px, 4vw, 56px\)/)
  })

  it('initializes the news animation only when its real DOM targets exist', () => {
    assert.match(internalPage, /const internalImage = scope\.querySelector\('\.internal-image'\)/)
    assert.match(internalPage, /const internalHero = scope\.querySelector\('\.internal-hero'\)/)
    assert.match(internalPage, /if \(internalImage && internalHero\) \{[\s\S]*scrollTrigger: \{ trigger: internalHero/)
    assert.match(internalPage, /const fadeTargets = scope\.querySelectorAll\('\.internal-body h2, \.internal-hero-copy h2'\)/)
    assert.match(internalPage, /if \(fadeTargets\.length\) \{[\s\S]*scrollFadeInAll\(fadeTargets/)
    assert.doesNotMatch(internalPage, /gsap\.fromTo\('\.internal-image'/)
    assert.doesNotMatch(internalPage, /trigger: '\.internal-hero'/)
  })

  it('uses one live region for quick inquiry progress and result announcements', () => {
    const status = internalPage.match(/<p\s+v-if="quickInquiryStatus\.message"[\s\S]*?<\/p>/)?.[0]
    assert.ok(status, 'Expected one quick inquiry status element')
    assert.match(status, /:role="quickInquiryStatus\.phase === 'error' \? 'alert' : 'status'"/)
    assert.match(status, /:aria-live="quickInquiryStatus\.phase === 'error' \? 'assertive' : 'polite'"/)
    assert.match(status, /aria-atomic="true"/)
    assert.equal((internalPage.match(/class="contact-form-status contact-message-status"/g) || []).length, 1)
  })

  it('isolates non-current desktop Honors slides while exposing the mobile gallery', () => {
    assert.match(honorsPage, /class="honors-stage"[\s\S]*role="region"[\s\S]*aria-roledescription="轮播图"/)
    assert.match(honorsPage, /:aria-hidden="!mobileGalleryMode && stagePosition\(index\) !== 'active' \? 'true' : undefined"/)
    assert.match(honorsPage, /:inert="!mobileGalleryMode && stagePosition\(index\) !== 'active' \|\| undefined"/)
    assert.match(honorsPage, /:tabindex="mobileGalleryMode \|\| stagePosition\(index\) === 'active' \? 0 : -1"/)
    assert.match(honorsPage, /:aria-hidden="!mobileGalleryMode && technologyStagePosition\(index\) !== 'active' \? 'true' : undefined"/)
    assert.match(honorsPage, /:inert="!mobileGalleryMode && technologyStagePosition\(index\) !== 'active' \|\| undefined"/)
    assert.match(honorsPage, /:tabindex="mobileGalleryMode \|\| technologyStagePosition\(index\) === 'active' \? 0 : -1"/)
    assert.match(honorsPage, /:aria-current="stagePosition\(index\) === 'active' \? 'true' : undefined"/)
    assert.match(honorsPage, /:aria-current="technologyStagePosition\(index\) === 'active' \? 'true' : undefined"/)
  })

  it('keeps application scenario description motion on composited properties', () => {
    const descriptionRule = cssRule(applicationScenarios, '.application-scenarios-entry-description')
    assert.match(descriptionRule, /position:\s*absolute/)
    assert.match(descriptionRule, /transform:/)
    assert.match(descriptionRule, /transition:[^;]*(?:opacity|transform)/)
    assert.doesNotMatch(descriptionRule, /max-height/)
    assert.doesNotMatch(descriptionRule, /transition:[^;]*(?:max-height|margin|height|padding|top|left|width)/)
  })
})
