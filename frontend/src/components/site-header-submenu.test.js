import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import path from 'node:path'

const root = path.resolve(import.meta.dirname, '..')
const component = readFileSync(path.join(root, 'components', 'SiteHeader.vue'), 'utf8')
const aboutNavigation = readFileSync(path.join(root, 'data', 'aboutNavigation.js'), 'utf8')
const style = readFileSync(path.join(root, 'style.css'), 'utf8')
const main = readFileSync(path.join(root, 'main.js'), 'utf8')

describe('about navigation submenu', () => {
  it('contains the six about links without the duplicated honors entry', () => {
    for (const label of ['企业简介', '发展历程', '组织机构', '生产能力', '生产设备', '检测设备']) assert.match(aboutNavigation, new RegExp(label))
    assert.doesNotMatch(aboutNavigation, /荣誉证书/)
    assert.match(component, /aboutNavigationItems/)
    assert.match(component, /nav-submenu/)
    assert.match(component, /nav-submenu-intro/)
    assert.match(component, /nav-submenu-image/)
    assert.doesNotMatch(component, /nav-submenu-caret/)
  })
  it('supports hover, focus and animated dropdown states', () => {
    assert.match(style, /nav-item--has-submenu:hover \.nav-submenu/)
    assert.match(style, /nav-item--has-submenu:focus-within \.nav-submenu/)
    assert.match(style, /transition: opacity 180ms ease, transform 220ms/)
    assert.match(style, /nav-item--has-submenu:hover > a[\s\S]*font-weight:\s*700/)
    assert.match(style, /nav-submenu a[\s\S]*font-size:\s*inherit/)
    assert.match(style, /nav-item--has-submenu > a::after[\s\S]*transform: scaleX\(0\)/)
    assert.match(style, /nav-item--has-submenu:hover > a::after[\s\S]*transform: scaleX\(1\)/)
    assert.match(style, /nav-submenu a[\s\S]*justify-content:\s*center/)
  })

  it('leaves same-page anchors to the browser so they behave like the about page navigation', () => {
    assert.match(component, /@click\.prevent="handleNavClick\(\$event, subItem\.href\)"/)
    assert.match(component, /const hash = resolveSamePageAnchor\(href, window\.location\.href\)[\s\S]*e\.preventDefault\(\)[\s\S]*if \(hash\) \{[\s\S]*window\.location\.href = href/)
  })

  it('does not double-handle header links through the global transition listener', () => {
    assert.match(main, /link\.closest\('\.site-header'\)/)
  })

  it('tracks the visible about section in the dropdown without a scroll listener', () => {
    assert.match(component, /const activeAboutHash = ref\(/)
    assert.match(component, /new IntersectionObserver\(/)
    assert.match(component, /'is-current': activeAboutHash === subItem\.anchor/)
    assert.match(component, /aboutSectionObserver\?\.disconnect\(\)/)
    assert.match(style, /\.nav-submenu a\.is-current/)
  })

  it('uses an accessible one-open mobile accordion and restores menu focus', () => {
    assert.match(component, /const openMobileMenuKey = ref\(/)
    assert.match(component, /function toggleMobileSubmenu\(key\)/)
    assert.match(component, /openMobileMenuKey\.value = openMobileMenuKey\.value === key \? '' : key/)
    assert.match(component, /:aria-label="menuOpen \? '关闭主菜单' : '打开主菜单'"/)
    assert.match(component, /class="mobile-submenu-toggle"/)
    assert.match(component, /:aria-expanded="openMobileMenuKey === item\.key"/)
    assert.match(component, /@keydown="handleMenuKeydown"/)
    assert.match(component, /function trapMenuFocus\(event\)/)
    assert.match(component, /menuButtonRef\.value\?\.focus\(\)/)
  })
})
