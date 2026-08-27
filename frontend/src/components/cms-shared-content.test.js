import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import path from 'node:path'

const componentRoot = import.meta.dirname

function readComponent(fileName) {
  return readFileSync(path.join(componentRoot, fileName), 'utf8')
}

const aboutPage = readComponent('AboutPage.vue')
const honorsPage = readComponent('HonorsPage.vue')
const siteFooter = readComponent('SiteFooter.vue')
const internalPage = readFileSync(path.join(componentRoot, '..', 'InternalPage.vue'), 'utf8')

describe('shared CMS content consumers', () => {
  it('uses the singleton company profile and about page sections without replacing the editorial structure', () => {
    assert.match(aboutPage, /useSiteContent/)
    assert.match(aboutPage, /content\.companyProfile/)
    assert.match(aboutPage, /content\.pageSections/)
    assert.match(aboutPage, /profileParagraphs/)
    assert.match(aboutPage, /about-editorial-section/)
    assert.doesNotMatch(aboutPage, /loadSiteContent|fetch\(['"]\/api\/site-content\//)
  })

  it('renders only CMS honors while retaining the existing carousel keyboard and GSAP contract', () => {
    assert.match(honorsPage, /useSiteContent/)
    assert.match(honorsPage, /content\.honors/)
    assert.match(honorsPage, /v-if="filteredHonors\.length/)
    assert.match(honorsPage, /@keydown\.left\.prevent="stepHonor\(-1\)"/)
    assert.match(honorsPage, /@keydown\.right\.prevent="stepHonor\(1\)"/)
    assert.match(honorsPage, /carouselTimeline = gsap\.timeline/)
    assert.match(honorsPage, /watch\(filteredHonors/)
    assert.match(honorsPage, /onBeforeUnmount\(\(\) => \{[\s\S]*carouselTimeline\?\.kill\(\)/)
    assert.match(honorsPage, /import \{ honorGallery \} from/)
    assert.match(honorsPage, /const ratio = getImageRatio\(record, 1\)/)
    assert.doesNotMatch(honorsPage, /legacyPresentation\?\.ratio/)
  })

  it('reads footer contact details from shared company content without changing footer navigation or QR behavior', () => {
    assert.match(siteFooter, /useSiteContent/)
    assert.match(siteFooter, /siteContent\.content\.companyProfile/)
    assert.doesNotMatch(siteFooter, /import \{ companyProfile \} from '\.\.\/data\/siteContent\.js'/)
    assert.match(siteFooter, /footerGroups/)
    assert.match(siteFooter, /socialQrItems/)
    assert.match(siteFooter, /activeSocialKey = item\.key/)
    assert.match(siteFooter, /handleFooterLink/)
    assert.match(siteFooter, /defineEmits\(\['open-inquiry'\]\)/)
  })

  it('maps page sections by pageKey and sectionKey while keeping the contact form and API contract', () => {
    assert.match(internalPage, /useSiteContent/)
    assert.match(internalPage, /content\.companyProfile/)
    assert.match(internalPage, /content\.pageSections/)
    assert.match(internalPage, /function getPageSection\(pageKey, sectionKey\)/)
    assert.match(internalPage, /pageSections\?\.\[pageKey\]\?\.\[sectionKey\]/)
    assert.match(internalPage, /getPageSection\(pageKey, 'overview'\)/)
    assert.match(internalPage, /getPageSection\('market', 'regions'\)/)
    assert.match(internalPage, /getPageSection\('contact', 'email'\)/)
    assert.match(internalPage, /@submit\.prevent="submitQuickInquiry"/)
    assert.match(internalPage, /fetch\('\/api\/contact-inquiries\//)
    assert.match(internalPage, /:src="page\.mapEmbedUrl"/)
    assert.match(internalPage, /<SiteFooter @open-inquiry="inquiryOpen = true" \/>/)
  })
})
