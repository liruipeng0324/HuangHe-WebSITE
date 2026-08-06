import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'

const root = path.resolve(import.meta.dirname, '..')
const aboutPath = path.join(root, 'components', 'AboutPage.vue')
const timelinePath = path.join(root, 'components', 'CompanyTimeline.vue')
const internalPagePath = path.join(root, 'InternalPage.vue')
const navigationPath = path.join(root, 'data', 'aboutNavigation.js')
const stylePath = path.join(root, 'style.css')

const read = (filePath) => readFileSync(filePath, 'utf8')

describe('about page industrial editorial layout', () => {
  it('provides the six confirmed page anchors without a duplicated honors entry', () => {
    const component = read(aboutPath)
    const navigation = read(navigationPath)

    for (const id of ['intro', 'history', 'organization', 'capacity', 'equipment', 'testing']) {
      assert.match(component, new RegExp(`id="${id}"`))
      assert.match(navigation, new RegExp(`href: '#${id}'`))
    }

    assert.doesNotMatch(component, /荣誉证书/)
  })

  it('uses formal company-facing copy and local industrial images', () => {
    const component = read(aboutPath)

    assert.match(component, /武汉市黄鹤电线电缆一厂有限公司/)
    assert.match(component, /专业从事电线电缆的研发、生产与销售/)
    assert.match(component, /\/cable-assets\/factory\.jpg/)
    assert.match(component, /\/cable-assets\/cable-hero-refined\.png/)
    assert.doesNotMatch(component, /unsplash|hh1x\.com/)
  })

  it('uses a concise editorial profile without the duplicated brand image', () => {
    const component = read(aboutPath)

    assert.doesNotMatch(component, /import BrandMark/)
    assert.doesNotMatch(component, /about-editorial-intro-mark/)
    assert.doesNotMatch(component, /about-editorial-intro-facts|profileFacts/)
    assert.match(component, /class="about-editorial-intro-body"/)
    assert.match(component, /profileParagraphs/)
  })

  it('is rendered by the about route in InternalPage', () => {
    const internalPage = read(internalPagePath)

    assert.match(internalPage, /import AboutPage from '\.\/components\/AboutPage\.vue'/)
    assert.match(internalPage, /<AboutPage v-if="key === 'about'"/)
    assert.match(internalPage, /if \(key === 'about' \|\| key === 'products' \|\| key === 'market' \|\| key === 'honors' \|\| key === 'contact'\) return/)
  })

  it('restores same-page hashes after the about layout is mounted', () => {
    const component = read(aboutPath)

    assert.match(component, /nextTick\(\)/)
    assert.match(component, /window\.location\.hash/)
    assert.match(component, /gsap\.set\(targetSection\.querySelectorAll\('\[data-about-reveal\]'\)/)
    assert.match(component, /targetSection\.scrollIntoView\(\{ block: 'start' \}\)/)
  })

  it('uses the current two-column intro and shared timeline component', () => {
    const component = read(aboutPath)
    const timeline = read(timelinePath)

    assert.equal(existsSync(timelinePath), true)
    assert.match(component, /class="about-editorial-intro-layout"/)
    assert.match(component, /class="about-editorial-intro-video"/)
    assert.match(component, /import CompanyTimeline from '\.\/CompanyTimeline\.vue'/)
    assert.match(component, /<CompanyTimeline \/>/)
    assert.match(timeline, /class="company-timeline"/)
    assert.match(timeline, /timelineData/)
  })

  it('keeps the timeline data-driven and motion-safe', () => {
    const timeline = read(timelinePath)
    const style = read(stylePath)

    assert.match(timeline, /sortedTimeline/)
    assert.match(timeline, /v-for="\(item, index\) in sortedTimeline"/)
    assert.match(timeline, /prefersReducedMotion\(\)/)
    assert.match(timeline, /IntersectionObserver/)
    assert.match(timeline, /timelineObserver\?\.disconnect\(\)/)
    assert.match(style, /\.company-timeline/)
    assert.match(style, /@media \(prefers-reduced-motion: reduce\)/)
  })

  it('keeps the about page responsive and local-asset based', () => {
    const component = read(aboutPath)
    const style = read(stylePath)

    assert.match(component, /<img src="\/cable-assets\/factory\.jpg"/)
    assert.match(component, /<ProductionEquipment/)
    assert.match(style, /\.about-editorial-intro-layout/)
    assert.match(style, /@media \(max-width: 900px\)/)
    assert.match(style, /\.about-editorial-intro-layout[\s\S]*grid-template-columns: 1fr/)
  })
})
