import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import path from 'node:path'

const root = path.resolve(import.meta.dirname, '..')
const component = readFileSync(path.join(root, 'components', 'SiteHeader.vue'), 'utf8')
const aboutNavigation = readFileSync(path.join(root, 'data', 'aboutNavigation.js'), 'utf8')
const style = readFileSync(path.join(root, 'style.css'), 'utf8')
const main = readFileSync(path.join(root, 'main.js'), 'utf8')

function cssBlockAfter(marker) {
  const markerIndex = style.indexOf(marker)
  assert.notEqual(markerIndex, -1, `Missing CSS marker: ${marker}`)

  const openingBraceIndex = style.indexOf('{', markerIndex)
  let depth = 0

  for (let index = openingBraceIndex; index < style.length; index += 1) {
    if (style[index] === '{') depth += 1
    if (style[index] === '}') depth -= 1
    if (depth === 0) return style.slice(markerIndex, index + 1)
  }

  throw new Error(`Unclosed CSS block after marker: ${marker}`)
}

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

  it('starts the shared mobile drawer collapsed and condenses expanded submenu links', () => {
    const mobileNavigationLayer = cssBlockAfter('/* Mobile site redesign: reference-informed, native-scroll, phone-first. */')

    assert.match(component, /function toggleMenu\(\) \{\s*menuOpen\.value = !menuOpen\.value\s*if \(menuOpen\.value\) openMobileMenuKey\.value = ''\s*\}/)
    assert.doesNotMatch(component, /openMobileMenuKey\.value = defaultMobileMenuKey\(\)/)
    assert.match(mobileNavigationLayer, /\.site-header > nav \.nav-submenu-intro,\s*\.site-header > nav \.nav-submenu-image,\s*\.site-header > nav \.nav-submenu-scenario-icon\s*\{\s*display:\s*none;/s)
    assert.match(mobileNavigationLayer, /\.site-header > nav \.nav-submenu-links\s*\{[^}]*display:\s*grid;[^}]*grid-template-columns:\s*repeat\(2, minmax\(0, 1fr\)\);[^}]*gap:\s*0 12px;[^}]*padding:\s*4px 0 8px;/s)
    assert.match(mobileNavigationLayer, /\.site-header > nav \.nav-submenu-links a\s*\{[^}]*min-width:\s*0;[^}]*min-height:\s*44px;[^}]*padding:\s*10px 0(?:\s*!important)?;[^}]*white-space:\s*normal;[^}]*line-height:\s*1\.4;/s)
  })

  it('normalizes news detail paths to the news navigation item', () => {
    assert.match(component, /const activeRootPath = computed\(\(\) => \(\s*props\.activePath\.startsWith\('\/news\/'\) \? '\/news\/' : props\.activePath\s*\)\)/s)
    assert.match(component, /item\.href === activeRootPath\.value/)
    assert.match(component, /'site-header--page-hero': activePath !== '\/'/)
  })

  it('reuses the homepage hero navigation treatment for desktop page headers', () => {
    const desktopNavigationLayer = cssBlockAfter('/* Desktop page-hero navigation: reuse the homepage Hero treatment. */')

    assert.match(desktopNavigationLayer, /@media \(min-width: 901px\)/)
    assert.match(desktopNavigationLayer, /\.site-header--page-hero\s*\{[\s\S]*?position:\s*fixed !important;[\s\S]*?background:\s*transparent;[\s\S]*?border-bottom-color:\s*transparent;/)
    assert.match(desktopNavigationLayer, /\.site-header--page-hero\s*\{[\s\S]*?color:\s*#ffffff;/)
    assert.match(desktopNavigationLayer, /\.site-header--page-hero \.hh-shell-menu > a,[\s\S]*?color:\s*#ffffff;/)
    assert.match(desktopNavigationLayer, /\.site-header--page-hero:not\(:hover\):not\(:focus-within\):not\(\.site-header--compact\)[\s\S]*?\.hh-shell-menu \.nav-item > a\.active\s*\{[\s\S]*?color:\s*#ffffff;/)
    assert.match(desktopNavigationLayer, /\.site-header--page-hero:not\(:hover\):not\(:focus-within\):not\(\.site-header--compact\)[\s\S]*?\.nav-item > a\.active::after,[\s\S]*?background:\s*#ffffff;/)
    assert.match(desktopNavigationLayer, /\.site-header--page-hero:hover,[\s\S]*?\.site-header--page-hero:focus-within,[\s\S]*?\.site-header--page-hero\.site-header--compact\s*\{[\s\S]*?background:\s*rgba\(255, 255, 255, 0\.98\)/)
    assert.match(style, /\.site-header--compact \.nav-submenu\s*\{\s*top:\s*75px;/)
    assert.match(desktopNavigationLayer, /\.site-header--page-hero:not\(:hover\):not\(:focus-within\):not\(\.site-header--compact\).*\.header-brand-mark img[\s\S]*?filter:\s*brightness\(0\) invert\(1\)/)
  })

  it('keeps the mobile brand area readable over homepage hero media', () => {
    const mobileBrandLayer = cssBlockAfter('/* Mobile header brand lockup: match the desktop white navigation surface. */')

    assert.match(mobileBrandLayer, /@media \(max-width: 900px\)/)
    assert.match(mobileBrandLayer, /\.site-header--hero\s*\{[\s\S]*?background:\s*rgba\(255, 255, 255, 0\.98\)/)
    assert.match(mobileBrandLayer, /\.site-header--hero[^}]*\.header-brand-mark img[\s\S]*?filter:\s*none\s*!important/)
    assert.match(mobileBrandLayer, /\.site-header--hero[^}]*\.menu-button[\s\S]*?color:\s*var\(--hh-blue-500\)/)
    assert.match(mobileBrandLayer, /\.site-header \.header-brand-mark\s*\{[\s\S]*?width:\s*clamp\(220px, 64vw, 270px\)/)
  })

  it('animates the mobile drawer and respects reduced motion', () => {
    const motionLayer = style.slice(style.indexOf('/* Mobile navigation motion: reveal the drawer and its actions as one sequence. */'))

    assert.match(component, /:class="\{ open: menuOpen \}"/)
    assert.match(motionLayer, /\.site-header nav\s*\{[\s\S]*?visibility:\s*hidden;[\s\S]*?pointer-events:\s*none;[\s\S]*?transition:/)
    assert.match(motionLayer, /\.site-header nav\.open\s*\{[\s\S]*?visibility:\s*visible;[\s\S]*?pointer-events:\s*auto;[\s\S]*?opacity:\s*1;/)
    assert.match(motionLayer, /nav\.open > \.nav-item:nth-child\(1\)[^}]*transition-delay:\s*40ms/)
    assert.match(motionLayer, /@media \(prefers-reduced-motion: reduce\)[\s\S]*?transition:\s*none !important/)
  })
})
