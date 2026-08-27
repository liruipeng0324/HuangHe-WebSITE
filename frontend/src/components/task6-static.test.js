import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import path from 'node:path'

const srcRoot = path.resolve(import.meta.dirname, '..')
const internalPagePath = path.join(srcRoot, 'InternalPage.vue')
const stylePath = path.join(srcRoot, 'style.css')
const contactStylePath = path.join(srcRoot, 'contact.css')

const read = (filePath) => readFileSync(filePath, 'utf8')

describe('task 6 internal page rebuild', () => {
  it('uses a unified internal hero with breadcrumb, bilingual heading, and local imagery', () => {
    const internalSource = read(internalPagePath)

    assert.match(internalSource, /internal-breadcrumb/)
    assert.match(internalSource, /page\.englishTitle/)
    assert.match(internalSource, /heroMeta/)
    assert.doesNotMatch(internalSource, /unsplash|hh1x\.com/)
  })

  it('reuses ProductSystem and ApplicationScenarios without maintaining a duplicate product card grid', () => {
    const internalSource = read(internalPagePath)

    assert.match(internalSource, /<ProductSystem/)
    assert.match(internalSource, /ProductSystem from '\.\/components\/ProductSystem\.vue'/)
    assert.doesNotMatch(internalSource, /product-catalog-card/)
  })

  it('builds the market page from three anchored business sections without a generic hero', () => {
    const internalSource = read(internalPagePath)
    const styleSource = read(stylePath)
    const marketSource = [
      'MarketNetwork.vue',
      'MarketPartners.vue',
      'MarketProjects.vue',
    ].map((fileName) => read(path.join(import.meta.dirname, fileName))).join('\n')

    assert.match(internalSource, /MarketNetwork from '\.\/components\/MarketNetwork\.vue'/)
    assert.match(internalSource, /MarketPartners from '\.\/components\/MarketPartners\.vue'/)
    assert.match(internalSource, /MarketProjects from '\.\/components\/MarketProjects\.vue'/)
    assert.match(internalSource, /<MarketNetwork variant="market-page" @open-inquiry="inquiryOpen = true" \/>/)
    assert.match(internalSource, /<MarketPartners \/>/)
    assert.match(internalSource, /<MarketProjects \/>/)
    assert.match(marketSource, /class="market-network"/)
    assert.match(marketSource, /id="partners"/)
    assert.match(marketSource, /market-partner-card/)
    assert.match(marketSource, /useSiteContent/)
    assert.match(marketSource, /id="projects"/)
    assert.match(styleSource, /\.market-partners[\s\S]*\.market-projects/)
  })

  it('builds the contact page as three contact cards with an embedded location map', () => {
    const internalSource = read(internalPagePath)
    const contactStyleSource = read(contactStylePath)

    assert.match(internalSource, /contact-methods-grid/)
    assert.match(internalSource, /contact-method-card/)
    assert.match(internalSource, /ditu\.amap\.com\/search\?query=/)
    assert.doesNotMatch(internalSource, /contact-map-marker/)
    assert.match(internalSource, /contact-message-section/)
    assert.match(internalSource, /contact-message-form/)
    assert.match(internalSource, /v-model="quickInquiry\.company"/)
    assert.match(internalSource, /values: \['027-85858233', '13971119265'\]/)
    assert.match(internalSource, /1084697549@qq\.com/)
    assert.match(internalSource, /武汉市东西湖区将军四路22号/)
    assert.match(contactStyleSource, /contact-methods-grid/)
    assert.match(contactStyleSource, /contact-embedded-map/)
    assert.match(contactStyleSource, /contact-message-section/)
    assert.match(contactStyleSource, /grid-template-columns:\s*repeat\(3,\s*minmax\(0,\s*1fr\)\)/)
    assert.match(contactStyleSource, /@media\s*\(max-width:\s*900px\)[\s\S]*contact-methods-grid[\s\S]*grid-template-columns:\s*1fr/)
  })
})
