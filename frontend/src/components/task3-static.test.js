import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { footerNavigationGroups, sectionNavigation } from '../data/sectionNavigation.js'

const srcRoot = path.resolve(import.meta.dirname, '..')
const appVuePath = path.join(srcRoot, 'App.vue')
const internalPagePath = path.join(srcRoot, 'InternalPage.vue')
const headerPath = path.join(import.meta.dirname, 'SiteHeader.vue')
const footerPath = path.join(import.meta.dirname, 'SiteFooter.vue')
const contactIconPath = path.join(import.meta.dirname, 'FooterContactIcon.vue')
const drawerPath = path.join(import.meta.dirname, 'InquiryDrawer.vue')
const aboutPagePath = path.join(import.meta.dirname, 'AboutPage.vue')
const honorsPagePath = path.join(import.meta.dirname, 'HonorsPage.vue')
const marketNetworkPath = path.join(import.meta.dirname, 'MarketNetwork.vue')
const marketPartnersPath = path.join(import.meta.dirname, 'MarketPartners.vue')
const marketProjectsPath = path.join(import.meta.dirname, 'MarketProjects.vue')
const productSystemPath = path.join(import.meta.dirname, 'ProductSystem.vue')
const sectionNavigationPath = path.join(srcRoot, 'data', 'sectionNavigation.js')
const stylePath = path.join(srcRoot, 'style.css')
const themePath = path.join(srcRoot, 'theme.css')

const read = (filePath) => readFileSync(filePath, 'utf8')

describe('task 3 shared shell integration', () => {
  it('creates the shared header, footer, and inquiry drawer components', () => {
    assert.equal(existsSync(headerPath), true)
    assert.equal(existsSync(footerPath), true)
    assert.equal(existsSync(contactIconPath), true)
    assert.equal(existsSync(drawerPath), true)
  })

  it('reuses the shared components in both top-level pages', () => {
    const appSource = read(appVuePath)
    const internalSource = read(internalPagePath)

    assert.match(appSource, /SiteHeader\.vue/)
    assert.match(appSource, /SiteFooter\.vue/)
    assert.match(appSource, /InquiryDrawer\.vue/)
    assert.match(internalSource, /SiteHeader\.vue/)
    assert.match(internalSource, /SiteFooter\.vue/)
    assert.match(internalSource, /InquiryDrawer\.vue/)
  })

  it('keeps the exact root navigation paths and inquiry API target', () => {
    const headerSource = read(headerPath)
    const drawerSource = read(drawerPath)

    for (const route of ['/', '/about/', '/products/', '/market/', '/news/', '/honors/', '/contact/']) {
      assert.match(headerSource, new RegExp(route.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')))
    }

    assert.match(drawerSource, /\/api\/contact-inquiries\//)
  })

  it('implements mobile menu and drawer state in the shared shell', () => {
    const headerSource = read(headerPath)
    const drawerSource = read(drawerPath)

    assert.match(headerSource, /mobileOpen|menuOpen|isMenuOpen/)
    assert.match(drawerSource, /submitting|success|error/)
  })

  it('maps every footer link to a real page anchor and product scenario', () => {
    const footerSource = read(footerPath)
    const navigationSource = read(sectionNavigationPath)
    const internalSource = read(internalPagePath)
    const marketNetworkSource = read(marketNetworkPath)
    const marketPartnersSource = read(marketPartnersPath)
    const marketProjectsSource = read(marketProjectsPath)
    const aboutSource = read(aboutPagePath)
    const honorsSource = read(honorsPagePath)
    const productSource = read(productSystemPath)

    for (const id of ['intro', 'history', 'organization', 'capacity', 'equipment', 'testing']) {
      assert.match(aboutSource, new RegExp(`id="${id}"`))
      assert.equal(sectionNavigation.about.some((item) => item.href === `/about/#${id}`), true)
    }

    assert.match(navigationSource, /\/honors\/#qualifications/)
    assert.match(navigationSource, /\/honors\/#technology/)
    assert.match(honorsSource, /id="qualifications"/)
    assert.match(honorsSource, /id="technology"/)

    const productScenarios = [
      'power-transmission-projects',
      'overhead-transmission',
      'fire-special-use',
      'new-energy-application',
    ]
    for (const scenario of productScenarios) {
      assert.equal(
        sectionNavigation.products.some(
          (item) => item.href === `/products/?scenario=${scenario}#product-system`,
        ),
        true,
      )
    }
    assert.match(productSource, /id="product-system"/)
    assert.doesNotMatch(navigationSource, /#low-voltage|#overhead|#mineral-insulated|#pv/)

    assert.match(marketNetworkSource, /:id="isMarketPage \? 'network' : undefined"/)
    assert.match(marketPartnersSource, /id="partners"/)
    assert.match(marketProjectsSource, /id="projects"/)
    assert.match(navigationSource, /\/market\/#network/)
    assert.match(navigationSource, /\/market\/#partners/)
    assert.match(navigationSource, /\/market\/#projects/)

    assert.match(internalSource, /key === 'news' \? 'news-center'/)
    assert.match(internalSource, /<section id="contact" class="contact-screen/)
    assert.match(navigationSource, /\/news\/#news-center/)
    assert.match(navigationSource, /\/contact\/#contact/)
    assert.match(navigationSource, /\/contact\/#location/)
    assert.match(navigationSource, /\/contact\/#message/)
    assert.match(internalSource, /id="location"/)
    assert.match(internalSource, /id="message"/)
    assert.doesNotMatch(navigationSource, /#company|#industry/)
    assert.match(footerSource, /footerNavigationGroups as footerGroups/)
    assert.doesNotMatch(footerSource, /companyProfile\.intro/)
    assert.match(footerSource, /FooterContactIcon/)
    assert.match(footerSource, /type="phone"/)
    assert.match(footerSource, /type="email"/)
    assert.match(footerSource, /type="address"/)
    assert.match(footerSource, /电话：/)
    assert.match(footerSource, /E-mail：/)
    assert.match(footerSource, /地址：/)
    assert.match(footerSource, /companyProfile\.email/)
  })

  it('uses one shared navigation source for header dropdowns and footer groups', () => {
    const headerSource = read(headerPath)
    const footerSource = read(footerPath)
    const navigationSource = read(sectionNavigationPath)

    assert.match(headerSource, /from '\.\.\/data\/sectionNavigation\.js'/)
    assert.match(footerSource, /from '\.\.\/data\/sectionNavigation\.js'/)
    assert.match(navigationSource, /footerNavigationGroups/)
    assert.match(navigationSource, /items: sectionNavigation\.about/)
    assert.match(navigationSource, /items: sectionNavigation\.products/)
    assert.match(navigationSource, /items: sectionNavigation\.market/)
    assert.match(navigationSource, /items: sectionNavigation\.news/)
    assert.match(navigationSource, /items: sectionNavigation\.honors/)
    assert.match(navigationSource, /items: sectionNavigation\.contact/)

    for (const group of footerNavigationGroups) {
      assert.deepEqual(group.items, sectionNavigation[group.key])
    }
    assert.equal(sectionNavigation.about.length, 6)
    assert.equal(sectionNavigation.products.length, 6)
  })

  it('settles cross-page hashes below the compact header and handles same-page footer links', () => {
    const appSource = read(appVuePath)
    const footerSource = read(footerPath)
    const honorsSource = read(honorsPagePath)
    const productSource = read(productSystemPath)
    const styleSource = read(stylePath)

    assert.match(footerSource, /resolveSamePageAnchor/)
    assert.match(footerSource, /positionAnchorTarget\(hash, \{ behavior: 'smooth' \}\)/)
    assert.match(appSource, /positionAnchorTarget\(window\.location\.hash\)/)
    assert.match(styleSource, /#news-center,[\s\S]*#contact\s*\{[^}]*scroll-margin-top:\s*75px/s)
    assert.match(styleSource, /\.about-editorial-section\s*\{[^}]*scroll-margin-top:\s*75px/s)
    assert.match(productSource, /\.product-center-overview\s*\{[^}]*scroll-margin-top:\s*75px/s)
    assert.match(honorsSource, /\.honors-screen\s*\{[^}]*scroll-margin-top:\s*75px/s)
  })

  it('gives footer navigation an explicit landmark and labelled sections', () => {
    const footerSource = read(footerPath)

    assert.match(footerSource, /<nav class="footer-links" aria-label="页脚导航">/)
    assert.match(footerSource, /<section v-for="group in footerGroups"[^>]*class="footer-link-group"[^>]*>/)
    assert.match(footerSource, /:aria-labelledby="`footer-link-\$\{group\.key\}-title`"/)
    assert.match(footerSource, /<h2 :id="`footer-link-\$\{group\.key\}-title`">\{\{ group\.title \}\}<\/h2>/)
    assert.doesNotMatch(footerSource, /<strong>\{\{ group\.title \}\}<\/strong>/)
  })

  it('aligns footer contact details into icon, label, and content columns', () => {
    const styleSource = read(stylePath)

    assert.match(
      styleSource,
      /\.footer-contact-row\s*\{[\s\S]*?display:\s*grid;[\s\S]*?grid-template-columns:\s*18px\s+minmax\(0,\s*56px\)\s+minmax\(0,\s*1fr\);/s,
    )
    assert.match(styleSource, /\.footer-contact-row\s*\{[\s\S]*?font-size:\s*14px;[\s\S]*?font-weight:\s*400;/s)
    assert.match(
      styleSource,
      /\.footer-contact-row\s*>\s*span:last-child\s*\{[\s\S]*?font-size:\s*14px;[\s\S]*?font-weight:\s*400;/s,
    )
    assert.match(styleSource, /\.footer-contact-prefix\s*\{[\s\S]*?color:\s*var\(--hh-shell-footer-muted\);/s)
    assert.match(styleSource, /\.footer-contact-row--address\s*\{[\s\S]*?align-items:\s*start;/s)
  })

  it('groups the social heading and QR buttons in one semantic toolbar', () => {
    const footerSource = read(footerPath)
    const styleSource = read(stylePath)

    assert.match(
      footerSource,
      /<div class="footer-social-toolbar">\s*<h3 id="footer-social-title" class="footer-social-title">关注我们<\/h3>\s*<div class="footer-social-tabs"/s,
    )
    assert.match(styleSource, /\.footer-social-toolbar\s*\{[\s\S]*?display:\s*flex;[\s\S]*?align-items:\s*center;/s)
    assert.match(
      styleSource,
      /\.footer-social\s*\{[\s\S]*?margin-top:\s*16px;[\s\S]*?padding-top:\s*16px;[\s\S]*?border-top:\s*1px/s,
    )
  })

  it('uses content-driven footer spacing and keeps navigation grids stable at every target width', () => {
    const styleSource = read(stylePath)

    assert.doesNotMatch(styleSource, /\.site-footer\s*\{[^}]*min-height:\s*680px/)
    assert.doesNotMatch(styleSource, /\.footer-main\s*\{[^}]*min-height:\s*520px/)
    assert.doesNotMatch(styleSource, /\.footer-main\s*\{[^}]*padding-bottom:\s*138px/)
    assert.match(styleSource, /\.footer-bottom\s*\{[^}]*margin-top:\s*32px/s)
    assert.match(styleSource, /\.footer-links \.footer-link-group h2\s*\{/)
    assert.doesNotMatch(styleSource, /\.footer-main p\s*\{/)
    assert.doesNotMatch(styleSource, /\.footer-contact small/)
    assert.doesNotMatch(styleSource, /\.footer-contact strong/)
    assert.doesNotMatch(styleSource, /\.footer-links small/)
    assert.doesNotMatch(styleSource, /\.footer-links a\s*\{\s*font-size:\s*11px/)
    assert.match(styleSource, /@media \(min-width: 901px\) and \(max-width: 1200px\)[\s\S]*?\.footer-links\s*\{[^}]*grid-template-columns:\s*repeat\(3,/s)
    assert.match(styleSource, /@media \(max-width: 430px\)[\s\S]*?\.footer-links\s*\{[^}]*grid-template-columns:\s*repeat\(2,/s)
    assert.match(styleSource, /@media \(max-width: 360px\)[\s\S]*?\.footer-links\s*\{[^}]*grid-template-columns:\s*repeat\(2,/s)
    assert.doesNotMatch(styleSource, /@media \(max-width: 430px\)[\s\S]*?\.footer-links\s*\{[^}]*grid-template-columns:\s*1fr/s)
    assert.doesNotMatch(styleSource, /@media \(max-width: 360px\)[\s\S]*?\.footer-links\s*\{[^}]*grid-template-columns:\s*1fr/s)
  })

  it('locks the shared shell to the task 3 theme tokens', () => {
    const headerSource = read(headerPath)
    const footerSource = read(footerPath)
    const themeSource = read(themePath)

    assert.match(headerSource, /hh-shell-header|var\(--hh-shell-header-bg\)|var\(--hh-shell-menu-bg\)/)
    assert.match(footerSource, /var\(--hh-shell-footer-bg\)|var\(--hh-shell-footer-text\)|hh-shell-footer/)
    assert.match(themeSource, /--hh-shell-header-bg/)
    assert.match(themeSource, /--hh-shell-menu-bg/)
    assert.match(themeSource, /--hh-shell-footer-bg/)
  })
})
