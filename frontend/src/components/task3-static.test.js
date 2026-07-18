import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'

const srcRoot = path.resolve(import.meta.dirname, '..')
const appVuePath = path.join(srcRoot, 'App.vue')
const internalPagePath = path.join(srcRoot, 'InternalPage.vue')
const headerPath = path.join(import.meta.dirname, 'SiteHeader.vue')
const footerPath = path.join(import.meta.dirname, 'SiteFooter.vue')
const drawerPath = path.join(import.meta.dirname, 'InquiryDrawer.vue')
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
