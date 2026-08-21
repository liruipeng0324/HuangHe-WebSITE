import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import path from 'node:path'

const srcRoot = path.resolve(import.meta.dirname, '..')
const appSource = readFileSync(path.join(srcRoot, 'App.vue'), 'utf8')
const styleSource = readFileSync(path.join(srcRoot, 'style.css'), 'utf8')
const contactSource = readFileSync(path.join(srcRoot, 'contact.css'), 'utf8')
const themeSource = readFileSync(path.join(srcRoot, 'theme.css'), 'utf8')
const honorsSource = readFileSync(path.join(import.meta.dirname, 'HonorsPage.vue'), 'utf8')
const aboutSource = readFileSync(path.join(import.meta.dirname, 'AboutPage.vue'), 'utf8')
const timelineSource = readFileSync(path.join(import.meta.dirname, 'CompanyTimeline.vue'), 'utf8')
const organizationSource = readFileSync(path.join(import.meta.dirname, 'OrganizationChart.vue'), 'utf8')
const capacitySource = readFileSync(path.join(import.meta.dirname, 'ProductionCapacity.vue'), 'utf8')
const equipmentSource = readFileSync(path.join(import.meta.dirname, 'ProductionEquipment.vue'), 'utf8')

function mobileRedesignSource() {
  const marker = '/* Mobile site redesign: reference-informed, native-scroll, phone-first. */'
  const markerIndex = styleSource.indexOf(marker)
  assert.notEqual(markerIndex, -1, 'missing the authoritative mobile redesign layer')
  return styleSource.slice(markerIndex)
}

describe('mobile site redesign', () => {
  it('keeps native scrolling while limiting snap to homepage content screens', () => {
    assert.doesNotMatch(appSource, /function usesDesktopScreenScroll/)
    assert.doesNotMatch(appSource, /function handleHomeWheel/)
    assert.doesNotMatch(appSource, /function handleBranchWheel/)
    assert.doesNotMatch(appSource, /addEventListener\(['"]wheel['"]/)
    assert.doesNotMatch(appSource, /home-scroll-lock|branch-scroll-lock/)
    assert.doesNotMatch(styleSource, /scroll-snap-type:\s*y\s+mandatory/)
    assert.match(styleSource, /html\.home-scroll-snap\s+\.home-main\s*>\s*\.home-screen:not\(\.hero-stage\)\s*\{[^}]*scroll-snap-align:\s*start/s)
    assert.doesNotMatch(contactSource, /scroll-snap-align:\s*start/)
  })

  it('defines one mobile-only shell with an image-led home and natural-height sections', () => {
    const css = mobileRedesignSource()
    assert.match(css, /@media \(max-width:\s*900px\)/)
    assert.match(css, /html,[\s\S]*body\s*\{[\s\S]*overflow-x:\s*clip/)
    assert.match(css, /\.hero-stage\s*\{[\s\S]*min-height:\s*min\(82vh,\s*700px\)/)
    assert.match(css, /\.home-main\s*>\s*\.hero-stage\s*\{[\s\S]*min-height:\s*min\(82vh,\s*700px\)/)
    assert.match(css, /\.hero-entries\s*\{[\s\S]*grid-template-columns:\s*repeat\(2,\s*minmax\(0,\s*1fr\)\)/)
    assert.match(css, /\.home-main\s*>\s*section:not\(\.hero-stage\)\s*\{[\s\S]*min-height:\s*auto/)
    assert.match(css, /\.section-pad\s*\{[\s\S]*padding-left:\s*20px[\s\S]*padding-right:\s*20px/)
  })

  it('keeps mobile submenu hover and focus transforms neutral', () => {
    const css = mobileRedesignSource()
    assert.match(
      css,
      /\.site-header\s*>\s*nav\s+\.nav-item--has-submenu:hover\s+\.nav-submenu,\s*\.site-header\s*>\s*nav\s+\.nav-item--has-submenu:focus-within\s+\.nav-submenu\s*\{[^}]*transform:\s*none\s*!important/,
    )
  })

  it('sizes mobile submenus to their links instead of the desktop mega-menu minimum', () => {
    const css = mobileRedesignSource()
    assert.match(
      css,
      /\.site-header\s*>\s*nav\s+\.nav-submenu\s*\{[^}]*min-height:\s*0[^}]*grid-template-columns:\s*1fr[^}]*align-content:\s*start[^}]*gap:\s*0/,
    )
  })

  it('uses dedicated mobile reading views for history and organization without horizontal scrolling', () => {
    const css = mobileRedesignSource()
    assert.match(timelineSource, /class="company-timeline-mobile"/)
    assert.match(organizationSource, /class="organization-chart-mobile"/)
    assert.match(css, /\.company-timeline-mobile\s*\{[^}]*display:\s*block/)
    assert.match(css, /\.company-timeline-viewport\s*\{[^}]*display:\s*none/)
    assert.match(css, /\.organization-chart-mobile\s*\{[^}]*display:\s*none/)
    assert.match(css, /\.organization-chart-viewport\s*\{[^}]*display:\s*block\s*!important/)
    assert.match(equipmentSource, /\.production-equipment-page\s*\{[\s\S]*grid-template-columns:\s*repeat\(2,\s*minmax\(0,\s*1fr\)\)/)
    assert.match(equipmentSource, /\.production-equipment-stage\s*\{[\s\S]*overflow:\s*hidden/)
  })

  it('keeps capacity as a native table while making each phone row a compact record', () => {
    assert.match(capacitySource, /<table class="production-capacity-table">/)
    assert.match(capacitySource, /<thead>[\s\S]*<th scope="col">/)
    assert.match(capacitySource, /<tbody>[\s\S]*<tr v-for="item in productionCapacityData"[\s\S]*<th scope="row">\{\{ item\.product \}\}<\/th>/)
    assert.match(
      capacitySource,
      /\.production-capacity-table tbody tr\s*\{[\s\S]*grid-template-areas:\s*['"]number product(?: product)*['"][\s\S]*['"]output(?: output)* capacity(?: capacity)*['"][\s\S]*border-radius:\s*[0-6]px[\s\S]*box-shadow:\s*none/,
    )
    assert.match(capacitySource, /\.production-capacity-table tbody td:nth-child\(3\),\s*\.production-capacity-table tbody td:nth-child\(4\)\s*\{[\s\S]*white-space:\s*nowrap/)
    assert.match(capacitySource, /\.production-capacity-table tbody th:nth-child\(2\)\s*\{[\s\S]*white-space:\s*normal/)
    assert.match(capacitySource, /\.production-capacity-table-wrap\s*\{[\s\S]*overflow-x:\s*visible/)
  })

  it('lets mobile equipment use native scrolling while preserving lightbox touch handlers', () => {
    assert.match(
      equipmentSource,
      /function handleWheel\(event\)\s*\{\s*if \(window\.matchMedia\('\(max-width:\s*900px\)'\)\.matches\) return/,
    )
    assert.match(
      equipmentSource,
      /function handleTouchStart\(event\)\s*\{\s*if \(window\.matchMedia\('\(max-width:\s*900px\)'\)\.matches\) return/,
    )
    assert.match(
      equipmentSource,
      /function handleTouchEnd\(event\)\s*\{\s*if \(window\.matchMedia\('\(max-width:\s*900px\)'\)\.matches\) return/,
    )
    assert.match(equipmentSource, /function handleLightboxTouchStart\(event\)/)
    assert.match(equipmentSource, /function handleLightboxTouchEnd\(event\)/)
  })

  it('keeps desktop-style equipment pagination controls on mobile', () => {
    const mobileComponentCss = equipmentSource.match(
      /@media \(max-width:\s*900px\)\s*\{([\s\S]*?)\n\s*\}\s*\n\s*@media \(max-width:\s*640px\)/,
    )?.[1] ?? ''
    assert.match(mobileComponentCss, /\.production-equipment-toolbar\s*\{[\s\S]*display:\s*flex/)
    assert.match(mobileComponentCss, /\.production-equipment-dots\s*\{[\s\S]*display:\s*flex/)
  })

  it('renders mobile equipment progressively without keeping desktop pages in the DOM', () => {
    assert.match(equipmentSource, /const isMobileViewport = ref\([\s\S]*window\.matchMedia\('\(max-width: 900px\)'\)\.matches/)
    assert.match(equipmentSource, /const mobileVisibleCount = ref\(pageSize\)/)
    assert.match(equipmentSource, /const mobileVisibleItems = computed\(\(\) => props\.items\.slice\(0, mobileVisibleCount\.value\)\)/)
    assert.match(equipmentSource, /function showMoreMobileEquipment\(\)[\s\S]*mobileVisibleCount\.value = Math\.min\(\s*mobileVisibleCount\.value \+ pageSize,\s*props\.items\.length,?\s*\)/)
    assert.match(equipmentSource, /function collapseMobileEquipment\(\)[\s\S]*mobileVisibleCount\.value = pageSize/)
    assert.match(equipmentSource, /<div class="production-equipment-toolbar"[^>]*>/)
    assert.match(equipmentSource, /<div class="production-equipment-dots"[^>]*>/)
    assert.match(equipmentSource, /v-for="\(item, itemIndex\) in page"[\s\S]*@click="openLightbox\(item, itemIndex, \$event\)"/)
    assert.doesNotMatch(equipmentSource, /<div v-if="isMobileViewport" class="production-equipment-mobile"/)
    assert.match(equipmentSource, /const pageSize = 6/)
  })

  it('keeps all history rows visible while exposing one accessible details panel at a time', () => {
    const css = mobileRedesignSource()
    assert.match(timelineSource, /const openTimelineId = ref\(sortedTimeline\.value\[0\]\?\.id/)
    assert.match(timelineSource, /function toggleTimelineItem\(itemId\)/)
    assert.match(timelineSource, /class="company-timeline-mobile-list"[\s\S]*v-for="\(item, index\) in sortedTimeline"/)
    assert.match(timelineSource, /:aria-expanded="openTimelineId === item\.id"/)
    assert.match(timelineSource, /:aria-controls="`company-timeline-panel-\$\{item\.id\}`"/)
    assert.match(timelineSource, /:hidden="openTimelineId !== item\.id"/)
    assert.match(css, /\.company-timeline-mobile-trigger\s*\{[^}]*min-height:\s*44px/)
    assert.match(css, /\.company-timeline-mobile-list\s*\{[^}]*border-left:\s*1px solid/)
    assert.doesNotMatch(css, /\.company-timeline-mobile[^}]*clip-path:\s*polygon\(/)
  })

  it('places the first history card close to the mobile section heading', () => {
    const css = mobileRedesignSource()
    assert.match(css, /\.company-timeline-heading\s*\{[^}]*margin-bottom:\s*0\s*!important/)
    assert.match(css, /\.company-timeline-track\s*\{[\s\S]*top:\s*0\s*!important/)
  })

  it('removes the redundant mobile section index while preserving anchors', () => {
    const css = mobileRedesignSource()
    for (const id of ['intro', 'history', 'organization', 'capacity', 'equipment', 'testing']) {
      assert.match(aboutSource, new RegExp(`id: '${id}'[\\s\\S]*?href: '#${id}'`))
    }
    assert.doesNotMatch(aboutSource, /class="about-mobile-section-index"/)
    assert.match(aboutSource, /new IntersectionObserver\(/)
    assert.match(aboutSource, /window\.addEventListener\('hashchange'/)
    assert.match(css, /\.about-mobile-section-index\s*\{[^}]*position:\s*sticky[^}]*top:\s*var\(--hh-mobile-header-height[^}]*height:\s*48px/)
    assert.match(css, /\.about-mobile-section-index a\s*\{[^}]*min-height:\s*44px/)
    assert.match(css, /\.about-editorial-section\s*\{[^}]*scroll-margin-top:\s*calc\(116px \+ env\(safe-area-inset-top, 0px\)\)/)
  })

  it('discloses profile paragraphs two through four on mobile and leaves desktop copy complete', () => {
    const css = mobileRedesignSource()
    assert.match(aboutSource, /profileParagraphs\.slice\(1\)/)
    assert.match(aboutSource, /id="about-profile-details"/)
    assert.match(aboutSource, /:hidden="isMobileViewport && !profileExpanded"/)
    assert.match(aboutSource, /aria-controls="about-profile-details"/)
    assert.match(aboutSource, /:aria-expanded="profileExpanded"/)
    assert.match(aboutSource, /阅读完整企业简介/)
    assert.match(aboutSource, /收起企业简介/)
    assert.match(css, /\.about-profile-toggle\s*\{[^}]*min-height:\s*44px/)
    assert.match(css, /@media \(min-width:\s*901px\)[\s\S]*\.about-profile-toggle\s*\{[^}]*display:\s*none/)
  })

  it('uses 16px narrow padding, 20px padding from 390px, and restrained mobile section spacing', () => {
    const css = mobileRedesignSource()
    assert.match(css, /@media \(max-width:\s*389px\)[\s\S]*\.about-editorial \.section-pad\s*\{[^}]*padding-left:\s*16px[^}]*padding-right:\s*16px/)
    assert.match(css, /@media \(min-width:\s*390px\) and \(max-width:\s*900px\)[\s\S]*\.about-editorial \.section-pad\s*\{[^}]*padding-left:\s*20px[^}]*padding-right:\s*20px/)
    assert.match(css, /\.about-editorial-section\s*\{[^}]*padding-top:\s*52px[^}]*padding-bottom:\s*52px/)
  })

  it('removes smooth scrolling, disclosure movement, and mobile entrance transforms for reduced motion', () => {
    const css = mobileRedesignSource()
    assert.match(aboutSource, /prefersReducedMotion\(\) \? 'auto' : 'smooth'/)
    assert.match(timelineSource, /window\.matchMedia\('\(max-width: 900px\)'\)\.matches \|\| prefersReducedMotion\(\)/)
    assert.match(css, /@media \(prefers-reduced-motion:\s*reduce\)[\s\S]*html:has\(\.about-editorial\)\s*\{[^}]*scroll-behavior:\s*auto/)
    assert.match(css, /@media \(prefers-reduced-motion:\s*reduce\)[\s\S]*\.about-editorial \[data-about-reveal\]\s*\{[^}]*transform:\s*none\s*!important/)
    assert.match(css, /@media \(prefers-reduced-motion:\s*reduce\)[\s\S]*\.about-profile-details\s*\{[^}]*transition:\s*none/)
  })

  it('keeps mobile about headings within the phone scale range', () => {
    const css = mobileRedesignSource()
    assert.match(
      css,
      /\.company-timeline-heading h2,\s*\.organization-chart-heading h2,\s*\.production-capacity-heading h2,\s*\.production-equipment-heading h2\s*\{[\s\S]*font-size:\s*clamp\(32px,\s*8\.5vw,\s*36px\)/,
    )
  })

  it('gives products, market, news, honors, and contact explicit phone layouts', () => {
    const css = mobileRedesignSource()
    assert.match(css, /\.product-scenario-nav\s*\{[\s\S]*grid-template-columns:\s*repeat\(2,\s*minmax\(0,\s*1fr\)\)/)
    assert.match(css, /\.product-catalog-grid\s*\{[\s\S]*grid-template-columns:\s*1fr/)
    assert.match(css, /\.market-network-layout\s*\{[\s\S]*grid-template-columns:\s*1fr/)
    assert.match(css, /\.news-archive-card\s*\{[\s\S]*grid-template-columns:\s*1fr/)
    assert.match(css, /\.honors-page \.honors-stage\s*\{[\s\S]*min-height:\s*420px/)
    assert.match(css, /\.contact-methods-grid\s*\{[\s\S]*grid-template-columns:\s*1fr/)
    assert.match(css, /\.contact-message-layout\s*\{[\s\S]*grid-template-columns:\s*1fr/)
  })

  it('recreates both honors galleries as three-item mobile exhibition stages', () => {
    const css = mobileRedesignSource()
    assert.match(css, /honors-gallery mobile exhibition stage/)
    assert.match(css, /\.honors-page \.honors-stage-item[\s\S]*position:\s*absolute\s*!important/)
    assert.match(css, /\.honors-page \.honors-stage-item\.is-active\s*\{[\s\S]*z-index:\s*3/)
    assert.match(css, /\.honors-page \.honors-stage-item\.is-prev[\s\S]*z-index:\s*2/)
    assert.match(css, /\.honors-page \.honors-stage-item\.is-next[\s\S]*z-index:\s*2/)
    assert.match(css, /\.honors-page \.honors-stage-arrow\s*\{[\s\S]*display:\s*grid\s*!important/)
  })

  it('keeps the PC exhibition animation state machine active on mobile', () => {
    const css = mobileRedesignSource()
    assert.match(honorsSource, /function stageDistance\(stage\)/)
    assert.match(honorsSource, /stageDistance\(carouselStage\.value\)/)
    assert.match(honorsSource, /stageDistance\(technologyStage\.value\)/)
    assert.doesNotMatch(honorsSource, /if \(mobileGalleryMode\.value\) \{[\s\S]*clearProps: 'transform,opacity,visibility,zIndex,pointerEvents'[\s\S]*return/)
    assert.match(css, /\.honors-page \.honors-stage-item[\s\S]*position:\s*absolute\s*!important/)
  })

  it('matches mobile honor frames to each certificate image ratio', () => {
    const css = mobileRedesignSource()
    assert.match(css, /\.honors-page \.honors-stage-item \.honors-stage-frame[\s\S]*aspect-ratio:\s*var\(--honor-ratio\)/)
    assert.match(css, /\.honors-page \.honors-stage-item \.honors-stage-frame[\s\S]*padding:\s*4px/)
    assert.match(css, /\.honors-page \.honors-stage-item\.is-active \.honors-stage-frame[\s\S]*calc\(340px \* var\(--honor-ratio\)\)/)
  })

  it('does not animate hidden mobile exhibition items', () => {
    assert.match(honorsSource, /if \(stagePosition\(index\) === 'hidden'\) \{[\s\S]*gsap\.set\(item, target\)/)
    assert.match(honorsSource, /if \(technologyStagePosition\(index\) === 'hidden'\) \{[\s\S]*gsap\.set\(item, target\)/)
  })

  it('keeps hidden mobile exhibition images unloaded and limits promoted layers', () => {
    const css = mobileRedesignSource()
    assert.match(honorsSource, /v-if="stagePosition\(index\) !== 'hidden'"\s*:/)
    assert.match(honorsSource, /v-if="technologyStagePosition\(index\) !== 'hidden'"\s*:/)
    assert.match(css, /\.honors-page \.honors-stage-item\s*\{[\s\S]*will-change:\s*auto/)
    assert.match(css, /\.honors-page \.honors-stage-item\.is-active,[\s\S]*will-change:\s*transform, opacity/)
  })

  it('adds guarded autoplay controls for the honors exhibitions', () => {
    assert.match(honorsSource, /const HONORS_AUTOPLAY_DELAY = 4500/)
    assert.match(honorsSource, /setTimeout\(advance, remaining\)/)
    assert.match(honorsSource, /function restartAutoplay\(type\)/)
    assert.match(honorsSource, /if \(type === 'honors'\) return honorStageVisible\.value && !honorAutoplayPaused\.value/)
    assert.match(honorsSource, /return technologyStageVisible\.value && !technologyAutoplayPaused\.value/)
    assert.match(honorsSource, /IntersectionObserver/)
    assert.match(honorsSource, /clearTimeout\(honorAutoplayTimer\)/)
    assert.match(honorsSource, /@pointerenter="pauseAutoplay\('honors'\)"/)
    assert.match(honorsSource, /@pointerleave="resumeAutoplay\('honors'\)"/)
  })

  it('renders autoplay progress indicators tied to each exhibition timer', () => {
    assert.match(honorsSource, /honorAutoplayProgress/)
    assert.match(honorsSource, /technologyAutoplayProgress/)
    assert.match(honorsSource, /honors-autoplay-progress/)
    assert.match(honorsSource, /'--honors-autoplay-progress': honorAutoplayProgress/)
    assert.match(honorsSource, /'--honors-autoplay-progress': technologyAutoplayProgress/)
    assert.match(honorsSource, /\.honors-autoplay-progress-bar[\s\S]*transform:\s*scaleX\(var\(--honors-autoplay-progress, 0\)\)/)
    assert.match(honorsSource, /\.honors-autoplay-progress\.is-paused \.honors-autoplay-progress-bar[\s\S]*opacity:\s*\.82/)
    assert.match(honorsSource, /@media \(max-width: 900px\)[\s\S]*\.honors-autoplay-progress \{\s*display: block/)
    assert.doesNotMatch(honorsSource, /@media \(max-width: 900px\)[\s\S]*\.honors-autoplay-progress \{\s*display: none/)
  })

  it('wins over legacy component rules for product navigation, honors, contact, and page heroes', () => {
    const css = mobileRedesignSource()
    assert.match(css, /\.internal-page--products \.product-scenario-nav\s*\{[\s\S]*display:\s*grid[\s\S]*overflow:\s*visible/)
    assert.match(css, /\.page-hero-screen\s*\{[\s\S]*height:\s*auto\s*!important/)
    assert.match(css, /\.page-hero\s*\{[\s\S]*height:\s*clamp\(360px,\s*105vw,\s*460px\)\s*!important/)
    assert.match(honorsSource, /const mobileGalleryMode = ref/)
    assert.match(honorsSource, /:inert="!mobileGalleryMode && stagePosition\(index\) !== 'active' \|\| undefined"/)
    assert.match(contactSource, /\/\* Mobile contact override: keep this after legacy contact rules\. \*\/[\s\S]*@media \(max-width:\s*900px\)[\s\S]*grid-template-columns:\s*1fr\s*!important/)
    assert.match(themeSource, /@media \(max-width:\s*900px\)[\s\S]*--hh-mobile-header-height:\s*calc\(76px \+ env\(safe-area-inset-top, 0px\)\)/)
  })

  it('neutralizes scoped component overflow rules that hide mobile content', () => {
    const css = mobileRedesignSource()
    assert.match(css, /\.products-hero-rail\s*\{[\s\S]*position:\s*relative\s*!important[\s\S]*grid-template-columns:\s*repeat\(2,\s*minmax\(0,\s*1fr\)\)[\s\S]*min-width:\s*0\s*!important[\s\S]*overflow:\s*visible\s*!important/)
    assert.match(css, /\.organization-chart-viewport\s*\{[\s\S]*display:\s*block\s*!important[\s\S]*overflow:\s*visible\s*!important/)
    assert.match(capacitySource, /\.production-capacity-table-wrap\s*\{[\s\S]*overflow-x:\s*visible/)
    assert.match(capacitySource, /\.production-capacity-table\s*\{[\s\S]*width:\s*100%[\s\S]*min-width:\s*0/)
    assert.match(capacitySource, /\.production-capacity-note\s*\{[\s\S]*overflow-wrap:\s*anywhere[\s\S]*white-space:\s*normal/)
    const finalCapacityMobileBlock = capacitySource.slice(capacitySource.lastIndexOf('@media (max-width: 900px)'))
    assert.doesNotMatch(finalCapacityMobileBlock, /min-width:\s*760px/)
    assert.match(equipmentSource, /\.production-equipment-stage\s*\{[\s\S]*overflow:\s*hidden/)
    assert.match(equipmentSource, /\.production-equipment-track\s*\{[\s\S]*display:\s*flex/)
    assert.match(equipmentSource, /\.production-equipment-page\s*\{[\s\S]*flex:\s*0 0 100%/)
  })

  it('hides full-gallery honors arrows on mobile inside the scoped component styles', () => {
    assert.match(honorsSource, /@media \(max-width:\s*900px\)[\s\S]*\.honors-stage-arrow\s*\{[\s\S]*display:\s*none\s*!important/)
  })

  it('fits the mobile market map inside the content column', () => {
    const css = mobileRedesignSource()
    assert.match(css, /\.market-map-canvas\s*\{[\s\S]*height:\s*auto\s*!important[\s\S]*aspect-ratio:\s*6849\s*\/\s*8073[\s\S]*overflow:\s*hidden\s*!important/)
    assert.match(css, /\.market-map-sheet\s*\{[\s\S]*width:\s*100%\s*!important[\s\S]*height:\s*100%\s*!important/)
  })
})
