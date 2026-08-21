import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import path from 'node:path'

const componentsRoot = path.resolve(import.meta.dirname)
const srcRoot = path.resolve(componentsRoot, '..')
const read = (fileName) => readFileSync(path.join(componentsRoot, fileName), 'utf8')
const styleSource = readFileSync(path.join(srcRoot, 'style.css'), 'utf8')
const indexSource = readFileSync(path.join(srcRoot, '..', 'index.html'), 'utf8')
const appSource = readFileSync(path.join(srcRoot, 'App.vue'), 'utf8')
const headerSource = readFileSync(path.join(componentsRoot, 'SiteHeader.vue'), 'utf8')

function normalize(value) {
  return value.replace(/\s+/g, '').trim()
}

function extractMediaBlocks(source, query) {
  const normalizeQuery = (value) => normalize(value).replace(/^\(([^()]*)\)$/, '$1')
  const wantedQuery = normalizeQuery(query)
  const blocks = []
  const mediaPattern = /@media\s+([^\{]+)\{/g

  for (const match of source.matchAll(mediaPattern)) {
    if (normalizeQuery(match[1]) !== wantedQuery) continue

    const openingBrace = match.index + match[0].lastIndexOf('{')
    let depth = 0
    let closingBrace = -1

    for (let index = openingBrace; index < source.length; index += 1) {
      if (source[index] === '{') depth += 1
      if (source[index] === '}') depth -= 1
      if (depth === 0) {
        closingBrace = index
        break
      }
    }

    assert.notEqual(closingBrace, -1, `Unclosed @media (${query}) block`)
    blocks.push(source.slice(openingBrace + 1, closingBrace))
  }

  return blocks
}

function extractCssRules(source) {
  const withoutComments = source.replace(/\/\*[\s\S]*?\*\//g, '')
  const rules = []
  const rulePattern = /([^{}]+)\{([^{}]*)\}/g

  for (const match of withoutComments.matchAll(rulePattern)) {
    const selector = match[1].replace(/\s+/g, ' ').trim()
    if (!selector || selector.startsWith('@')) continue
    rules.push({ selector, declarations: match[2] })
  }

  return rules
}

function getRule(source, selector) {
  const wantedSelector = selector.replace(/\s+/g, ' ').trim()
  const rule = extractCssRules(source).find((candidate) => candidate.selector === wantedSelector)
  assert.ok(rule, `Missing CSS rule: ${selector}`)
  return rule.declarations
}

function getMediaRule(query, predicate, selector) {
  const block = extractMediaBlocks(styleSource, query).find(predicate)
  assert.ok(block, `Missing @media (${query}) block for ${selector}`)
  return getRule(block, selector)
}

function declarationValue(declarations, property) {
  const propertyPattern = new RegExp(`(?:^|[;\\n])\\s*${property.replace(/[.*+?^${}()|[\\]\\\\]/g, '\\$&')}\\s*:\\s*([^;]+)`, 'm')
  const match = declarations.match(propertyPattern)
  assert.ok(match, `Missing ${property} declaration in: ${declarations}`)
  return match[1].trim()
}

function ruleHasDeclaration(declarations, property) {
  return new RegExp(`(?:^|[;\\n])\\s*${property.replace(/[.*+?^${}()|[\\]\\\\]/g, '\\$&')}\\s*:`, 'm').test(declarations)
}

describe('task 1 shared responsive shell', () => {
  it('uses one contained mobile header layout with always-visible touch submenus', () => {
    const headerSource = read('SiteHeader.vue')
    const mobileHeaderBlocks = extractMediaBlocks(styleSource, 'max-width: 900px')
      .filter((block) => block.includes('.site-header > nav.open'))
    const narrowHeaderBlocks = extractMediaBlocks(styleSource, 'max-width: 700px')
      .filter((block) => /\.site-header|\.menu-button|\.nav-submenu/.test(block))

    assert.equal(mobileHeaderBlocks.length, 1, '900px should own the only mobile nav layout')
    assert.equal(narrowHeaderBlocks.length, 0, '700px must not redefine the mobile nav layout')

    const mobileHeader = mobileHeaderBlocks[0]
    const headerRule = getRule(mobileHeader, '.site-header')
    const navRule = getRule(mobileHeader, '.site-header > nav')
    const openNavRule = getRule(mobileHeader, '.site-header > nav.open')
    const submenuRule = getRule(styleSource, '.site-header nav .nav-submenu')

    assert.equal(declarationValue(headerRule, 'height'), 'var(--hh-mobile-header-height)')
    assert.equal(declarationValue(headerRule, 'min-height'), 'var(--hh-mobile-header-height)')
    assert.equal(declarationValue(headerRule, 'padding'), '0 16px')
    assert.equal(declarationValue(getRule(mobileHeader, '.site-header .header-brand-mark'), 'width'), 'min(360px, calc(100vw - 96px))')
    assert.equal(declarationValue(navRule, 'position'), 'fixed')
    assert.equal(declarationValue(navRule, 'left'), '0')
    assert.equal(declarationValue(navRule, 'right'), '0')
    assert.equal(declarationValue(navRule, 'top'), 'var(--hh-mobile-header-height)')
    assert.equal(declarationValue(navRule, 'max-height'), 'calc(100svh - var(--hh-mobile-header-height))')
    assert.equal(declarationValue(openNavRule, 'visibility'), 'visible')
    assert.equal(declarationValue(submenuRule, 'position'), 'static')
    assert.equal(declarationValue(submenuRule, 'display'), 'grid')
    assert.equal(declarationValue(submenuRule, 'visibility'), 'visible')
    assert.equal(declarationValue(submenuRule, 'opacity'), '1')
    assert.equal(declarationValue(submenuRule, 'transform'), 'none')
    assert.match(styleSource, /\.site-header > nav \.nav-submenu\.is-mobile-collapsed\s*\{[^}]*display:\s*none/s)
    assert.doesNotMatch(mobileHeader, /nav-item--has-submenu:(?:hover|focus-within)/)
    assert.match(navRule, /overflow-y\s*:\s*auto/)
    assert.match(headerSource, /:aria-current="activeKey === item\.key \? 'page' : undefined"/)
  })

  it('reflows footer columns at every supported narrow viewport without masking footer overflow', () => {
    const footerBaseRule = getRule(styleSource, '.footer-main')
    const footerBrandRule = getRule(styleSource, '.footer-brand')
    const footerMarkRule = getRule(styleSource, '.footer-brand-mark')
    const footerLinksRule = getRule(styleSource, '.footer-links')
    const footerLinkRule = getRule(styleSource, '.footer-links .footer-link-group a')

    assert.equal(declarationValue(footerBaseRule, 'min-width'), '0')
    assert.equal(declarationValue(footerBrandRule, 'min-width'), '0')
    assert.equal(declarationValue(footerMarkRule, 'max-width'), '100%')
    assert.equal(declarationValue(footerLinksRule, 'min-width'), '0')
    assert.equal(declarationValue(footerLinksRule, 'grid-template-columns'), 'repeat(6, minmax(0, 1fr))')
    assert.equal(declarationValue(footerLinkRule, 'display'), 'flex')
    assert.equal(declarationValue(footerLinkRule, 'align-items'), 'center')
    assert.equal(declarationValue(footerLinkRule, 'min-height'), '44px')
    assert.equal(declarationValue(footerLinkRule, 'width'), '100%')

    const footerAt900 = getMediaRule(
      'max-width: 900px',
      (block) => block.includes('.footer-links'),
      '.footer-links',
    )
    const footerAt480 = getMediaRule(
      'max-width: 480px',
      (block) => block.includes('.footer-links'),
      '.footer-links',
    )
    const footerAt360 = getMediaRule(
      'max-width: 360px',
      (block) => block.includes('.footer-links'),
      '.footer-links',
    )

    assert.equal(declarationValue(footerAt900, 'grid-template-columns'), 'repeat(3, minmax(0, 1fr))')
    assert.equal(declarationValue(footerAt480, 'grid-template-columns'), 'repeat(2, minmax(0, 1fr))')
    assert.equal(declarationValue(footerAt360, 'grid-template-columns'), 'repeat(2, minmax(0, 1fr))')
    assert.doesNotMatch(styleSource, /\.footer[^{}]*\{[^}]*overflow-x\s*:\s*hidden/s)
  })

  it('keeps mobile menu controls and inquiry fields at touch-friendly heights', () => {
    const menuButtonRule = getRule(styleSource, '.menu-button')
    const inquiryFieldsRule = getRule(styleSource, '.inquiry-drawer input, .inquiry-drawer textarea')

    assert.equal(declarationValue(menuButtonRule, 'min-width'), '44px')
    assert.equal(declarationValue(menuButtonRule, 'min-height'), '44px')
    assert.equal(declarationValue(inquiryFieldsRule, 'min-height'), '44px')
  })

  it('fits the full navigation across narrow desktop widths without changing layout mode', () => {
    const narrowDesktopBlocks = extractMediaBlocks(
      styleSource,
      '(min-width: 901px) and (max-width: 1200px)',
    ).filter((block) => block.includes('.site-header nav'))

    assert.equal(narrowDesktopBlocks.length, 1, '901–1200px should own one narrow desktop header rule')

    const narrowDesktop = narrowDesktopBlocks[0]
    const headerRule = getRule(narrowDesktop, '.site-header')
    const logoRule = getRule(narrowDesktop, '.site-header .header-brand-mark')
    const navRule = getRule(narrowDesktop, '.site-header nav')
    const navLinkRule = getRule(narrowDesktop, '.site-header nav > a, .site-header nav .nav-item > a')
    const navCtaRule = getRule(narrowDesktop, '.site-header .nav-cta')

    assert.equal(declarationValue(headerRule, 'padding'), '0 24px')
    assert.equal(declarationValue(logoRule, 'width'), 'clamp(250px, 26vw, 290px)')
    assert.equal(declarationValue(navRule, 'gap'), 'clamp(2px, 0.45vw, 6px)')
    assert.equal(declarationValue(navRule, 'font-size'), 'clamp(13px, 1.2vw, 14px)')
    assert.equal(declarationValue(navLinkRule, 'padding'), '10px clamp(3px, 0.45vw, 6px)')
    assert.equal(declarationValue(navCtaRule, 'min-height'), '44px')
    assert.equal(declarationValue(navCtaRule, 'max-height'), '44px')
    assert.equal(declarationValue(navCtaRule, 'padding'), '10px 10px')
    assert.doesNotMatch(narrowDesktop, /transform\s*:\s*scale/)

    const shellRule = getRule(styleSource, '.site-header')
    const logoFlexRule = getRule(styleSource, '.logo')
    const navFlexRule = getRule(styleSource, '.site-header nav')
    assert.equal(declarationValue(shellRule, 'min-width'), '0')
    assert.equal(declarationValue(logoFlexRule, 'min-width'), '0')
    assert.equal(declarationValue(logoFlexRule, 'flex'), '0 1 auto')
    assert.equal(declarationValue(navFlexRule, 'min-width'), '0')
    assert.equal(declarationValue(navFlexRule, 'flex'), '1 1 auto')
    assert.equal(declarationValue(navFlexRule, 'justify-content'), 'flex-end')
  })

  it('keeps desktop navigation labels readable and limits height only on the nav CTA', () => {
    const navLinkRule = getRule(styleSource, '.site-header nav > a, .site-header nav .nav-item > a')
    const navCtaRules = extractCssRules(styleSource)
      .filter(({ selector }) => selector.split(',').some((part) => part.trim() === '.nav-cta'))
    const nonNavButtonRulesWithMaxHeight = extractCssRules(styleSource)
      .filter(({ selector, declarations }) => {
        const isNonNavButton = selector.split(',').some((part) =>
          ['.button-fill', '.button-ghost', '.button-outline'].includes(part.trim()),
        )
        return isNonNavButton && ruleHasDeclaration(declarations, 'max-height')
    })

    assert.equal(declarationValue(navLinkRule, 'white-space'), 'nowrap')
    assert.equal(declarationValue(getRule(styleSource, '.nav-submenu a'), 'min-height'), '44px')
    assert.ok(
      navCtaRules.some(({ declarations }) => declarationValue(declarations, 'max-height') === '60px'),
      'nav CTA must retain a bounded height',
    )
    assert.deepEqual(nonNavButtonRulesWithMaxHeight, [])
  })
})

describe('task 1 iPhone 15 Pro mobile adaptation', () => {
  const mediaBlock = (query, predicate) => {
    const block = extractMediaBlocks(styleSource, query).find(predicate)
    assert.ok(block, `Missing @media (${query}) block`)
    return block
  }

  it('accounts for the notch while keeping the mobile header and touch rows compact', () => {
    assert.match(indexSource, /<meta name="viewport" content="width=device-width, initial-scale=1\.0, viewport-fit=cover" \/>/)

    const mobileHeader = mediaBlock('max-width: 900px', (block) =>
      block.includes('--hh-mobile-header-height:') && block.includes('.site-header .header-brand-mark'),
    )
    const headerRule = getRule(mobileHeader, '.site-header')
    const navLinkRule = getRule(
      mobileHeader,
      '.site-header > nav > a, .site-header > nav .nav-item > a, .site-header > nav .nav-submenu a',
    )

    assert.match(mobileHeader, /--hh-mobile-header-height:\s*calc\(76px\s*\+\s*env\(safe-area-inset-top,\s*0px\)\)/)
    assert.equal(declarationValue(headerRule, 'height'), 'var(--hh-mobile-header-height)')
    assert.match(headerRule, /padding-top:\s*env\(safe-area-inset-top,\s*0px\)/)
    assert.equal(declarationValue(getRule(mobileHeader, '.site-header .header-brand-mark'), 'width'), 'min(360px, calc(100vw - 96px))')
    assert.equal(declarationValue(getRule(mobileHeader, '.menu-button'), 'min-width'), '44px')
    assert.equal(declarationValue(getRule(mobileHeader, '.menu-button'), 'min-height'), '44px')
    assert.equal(declarationValue(navLinkRule, 'min-height'), '48px')
    assert.match(mobileHeader, /.site-header > nav \.nav-submenu a\s*\{[\s\S]*min-height:\s*48px/)
  })

  it('locks background scrolling for the full-width mobile drawer and restores it on cleanup', () => {
    assert.match(headerSource, /aria-controls="site-navigation"/)
    assert.match(headerSource, /@keydown\.esc="closeMenu"/)
    assert.match(headerSource, /watch\(\s*menuOpen[\s\S]*syncMenuScrollLock/)
    assert.match(headerSource, /document\.body\.style\.overflow/)
    assert.match(headerSource, /function unlockBodyScroll\(\)/)
    assert.match(headerSource, /onBeforeUnmount\([\s\S]*unlockBodyScroll\(\)/)

    const mobileHeader = mediaBlock('max-width: 900px', (block) =>
      block.includes('.site-header > nav {') && block.includes('position: fixed'),
    )
    const navRule = getRule(mobileHeader, '.site-header > nav')
    const openNavRule = getRule(mobileHeader, '.site-header > nav.open')

    assert.equal(declarationValue(navRule, 'position'), 'fixed')
    assert.equal(declarationValue(navRule, 'width'), '100vw')
    assert.match(navRule, /max-height:\s*calc\(100svh\s*-\s*var\(--hh-mobile-header-height\)\)/)
    assert.equal(declarationValue(navRule, 'visibility'), 'hidden')
    assert.equal(declarationValue(openNavRule, 'visibility'), 'visible')
  })

  it('keeps the phone hero within one viewport with four equal, non-scrolling entries', () => {
    const mobileHero = mediaBlock('max-width: 900px', (block) =>
      block.includes('.hero-stage {') && block.includes('min-height: 100svh') && block.includes('.hero-entries {'),
    )
    const phoneBlock = mediaBlock('max-width: 700px', (block) =>
      block.includes('.hero-stage {') &&
      block.includes('.hero-entries {') &&
      block.includes('font-size: clamp(34px, 10vw, 40px)'),
    )

    assert.match(mobileHero, /.hero-stage\s*\{[\s\S]*min-height:\s*100vh;[\s\S]*min-height:\s*100svh/)
    assert.match(mobileHero, /.hero-entries\s*\{[\s\S]*grid-template-columns:\s*repeat\(4,\s*minmax\(0,\s*1fr\)\)/)
    assert.match(phoneBlock, /.hero-stage\s*\{[\s\S]*min-height:\s*100vh;[\s\S]*min-height:\s*100svh/)
    assert.match(phoneBlock, /.hero-copy h1\s*\{[\s\S]*font-size:\s*clamp\(34px, 10vw, 40px\)/)
    assert.match(phoneBlock, /.hero-actions \.button-fill\s*\{[\s\S]*height:\s*52px[\s\S]*min-height:\s*52px/)
    assert.match(phoneBlock, /.hero-entries\s*\{[\s\S]*grid-template-columns:\s*repeat\(4,\s*minmax\(0,\s*1fr\)\)/)
    assert.match(phoneBlock, /.hero-entries\s*\{[\s\S]*overflow-x:\s*(?:clip|hidden|visible)/)
    assert.match(phoneBlock, /.hero-entry\s*\{[\s\S]*min-width:\s*0/)
    assert.match(phoneBlock, /.hero-entry small\s*\{[\s\S]*display:\s*none/)
    assert.match(appSource, /<strong>\{\{ slide\.label \}\}<\/strong>[\s\S]*<small>\{\{ slide\.navigationText \}\}<\/small>[\s\S]*<i/)
  })

  it('uses natural-height mobile home sections and removes nested rail overflow without hiding actions', () => {
    const mobileHome = mediaBlock('max-width: 900px', (block) =>
      block.includes('.home-main > section:not(.hero-stage) {') && block.includes('.home-main > .brand-stats'),
    )
    const mobileProducts = mediaBlock('max-width: 900px', (block) =>
      block.includes('.products-hero-rail') && block.includes('min-width: 0'),
    )
    const phoneHome = mediaBlock('max-width: 700px', (block) =>
      block.includes('.home-main > .products-hero') && block.includes('.products-hero-rail'),
    )

    assert.match(mobileHome, /\.home-main\s*\{[\s\S]*min-height:\s*0\s*!important/)
    assert.match(mobileHome, /\.home-main > section:not\(\.hero-stage\)\s*\{[\s\S]*min-height:\s*auto/)
    assert.match(mobileHome, /\.home-main > \.brand-stats,[\s\S]*padding:\s*64px 20px/)
    assert.match(mobileHome, /\.home-main > \.products-hero,[\s\S]*padding:\s*64px 20px/)
    assert.match(mobileHome, /\.home-main > \.market-network,[\s\S]*padding:\s*64px 20px/)
    assert.match(mobileHome, /\.home-main > \.news-highlights\s*\{[\s\S]*padding:\s*64px 20px/)
    assert.match(mobileHome, /\.site-footer\s*\{[\s\S]*min-height:\s*auto[\s\S]*padding-bottom:\s*max\(24px,\s*env\(safe-area-inset-bottom,\s*0px\)\)/)
    assert.match(mobileProducts, /\.products-hero-rail\s*\{[\s\S]*min-width:\s*0[\s\S]*overflow-x:\s*(?:clip|hidden|visible)/)
    assert.match(mobileHome, /\.home-main > \.products-hero,[\s\S]*min-height:\s*auto/)
    assert.match(mobileHome, /\.products-hero-entry-content,[\s\S]*transform:\s*none/)
    assert.match(mobileHome, /\.products-hero-entry p\s*\{[\s\S]*opacity:\s*1/)
    assert.match(mobileHome, /\.site-footer\s+\.footer-main\s*\{[\s\S]*min-height:\s*0/)
  })

  it('keeps mobile motion short while retaining the reduced-motion escape hatch', () => {
    const mobileMotion = mediaBlock('max-width: 900px', (block) =>
      block.includes('.hero-image {') && block.includes('300ms'),
    )

    assert.match(mobileMotion, /.hero-image\s*\{[\s\S]*transition:\s*opacity\s*300ms[\s\S]*transform\s*360ms/)
    assert.match(styleSource, /@media\s*\(prefers-reduced-motion:\s*reduce\)/)
  })
})
