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
