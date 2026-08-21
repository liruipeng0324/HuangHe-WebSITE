import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import path from 'node:path'

const srcRoot = path.resolve(import.meta.dirname, '..')
const read = (fileName) => readFileSync(path.join(srcRoot, 'components', fileName), 'utf8')

describe('about page reveal motion', () => {
  it('binds a separate reveal sequence to each editorial section', () => {
    const aboutPage = read('AboutPage.vue')

    assert.match(aboutPage, /querySelectorAll\('\.about-editorial-section'\)/)
    assert.match(aboutPage, /trigger: section/)
    assert.match(aboutPage, /start: 'top 82%'/)
    assert.match(aboutPage, /once: true/)
    assert.match(aboutPage, /data-about-reveal-direction="right"/)
  })

  it('reveals the organization diagram as a content block without changing its layout logic', () => {
    const organizationChart = read('OrganizationChart.vue')

    assert.match(organizationChart, /class="organization-chart-viewport"[\s\S]*data-about-reveal/)
    assert.match(organizationChart, /updateOrganizationFit/)
    assert.match(organizationChart, /recalculatePaths/)
  })

  it('lets the existing timeline animation keep its own card and path lifecycle', () => {
    const timeline = read('CompanyTimeline.vue')

    assert.match(timeline, /class="company-timeline-heading" data-about-reveal/)
    assert.match(timeline, /function playIntroAnimation/)
    assert.match(timeline, /timelineObserver\?\.disconnect\(\)/)
  })

  it('keeps reduced motion cleanup and avoids numeric scroll animation', () => {
    const aboutPage = read('AboutPage.vue')
    const productionCapacity = read('ProductionCapacity.vue')

    assert.match(aboutPage, /prefersReducedMotion\(\)/)
    assert.match(aboutPage, /gsap\.set\(revealTargets, \{ autoAlpha: 1, x: 0, y: 0 \}\)/)
    assert.match(aboutPage, /ctx\?\.revert\(\)/)
    assert.doesNotMatch(aboutPage, /animateCounter/)
    assert.doesNotMatch(productionCapacity, /scrollTrigger/)
  })
})
