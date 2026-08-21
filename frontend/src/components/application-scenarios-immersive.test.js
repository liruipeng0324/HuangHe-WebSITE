import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'

const srcRoot = path.resolve(import.meta.dirname, '..')
const publicRoot = path.resolve(srcRoot, '..', 'public')
const scenariosSource = readFileSync(path.join(import.meta.dirname, 'ApplicationScenarios.vue'), 'utf8')
const productsHeroSource = readFileSync(path.join(import.meta.dirname, 'ProductsHero.vue'), 'utf8')
const appSource = readFileSync(path.join(srcRoot, 'App.vue'), 'utf8')
const internalPageSource = readFileSync(path.join(srcRoot, 'InternalPage.vue'), 'utf8')
const headerSource = readFileSync(path.join(import.meta.dirname, 'SiteHeader.vue'), 'utf8')
const presentationSource = readFileSync(path.join(srcRoot, 'data', 'applicationScenarios.js'), 'utf8')
const globalStyleSource = readFileSync(path.join(srcRoot, 'style.css'), 'utf8')

const stableScenarioAssets = [
  '01-power-transmission.png',
  '02-building-distribution.png',
  '03-industrial-control.png',
  '04-overhead-transmission.png',
  '05-fire-special-use.png',
  '06-new-energy-application.png',
]

describe('immersive application scenarios', () => {
  it('uses one shared full-screen component with two cross-fading background layers', () => {
    assert.match(scenariosSource, /application-scenarios-background/)
    assert.match(scenariosSource, /background-layer/)
    assert.match(scenariosSource, /backgroundLayers/)
    assert.match(scenariosSource, /\.to\(incoming, \{ opacity:/)
    assert.match(scenariosSource, /duration:\s*0\.[5-8]/)
    assert.match(appSource, /'application-scenarios': ProductsHero/)
    assert.match(appSource, /:is="screen\.component"[\s\S]*@overlay-change="scenarioHeaderOverlay = \$event"/)
    assert.match(productsHeroSource, /ApplicationScenarios/)
    assert.match(internalPageSource, /ApplicationScenarios/)
  })

  it('exposes six keyboard-operable scenario entries with local white line icons', () => {
    assert.match(scenariosSource, /v-for="scenario in applicationScenarios"/)
    assert.match(scenariosSource, /@pointerenter="activateScenario/)
    assert.match(scenariosSource, /@focusin="activateScenario/)
    assert.match(scenariosSource, /@pointerleave="clearScenario/)
    assert.match(scenariosSource, /<svg[\s\S]*stroke="currentColor"/)
    assert.match(scenariosSource, /aria-pressed/)
    assert.doesNotMatch(scenariosSource, /emoji|⚡|🏢|🛠|🗼|🛡|☀/u)
    assert.match(scenariosSource, /\.application-scenarios-entry:hover[\s\S]*background:\s*(?:#0|var\(--hh-)/)
    assert.match(scenariosSource, /\.application-scenarios-entry:focus-visible/)
  })

  it('cleans interaction tweens, component context, and reduced-motion paths', () => {
    assert.match(scenariosSource, /gsap\.killTweensOf/)
    assert.match(scenariosSource, /backgroundTimeline\?\.kill\(\)/)
    assert.match(scenariosSource, /requestId !== backgroundRequestId/)
    assert.match(scenariosSource, /ctx\?\.revert\(\)/)
    assert.match(scenariosSource, /prefersReducedMotion/)
    assert.match(scenariosSource, /@media \(prefers-reduced-motion: reduce\)/)
  })

  it('uses an accessible six-entry mobile overview below 901px', () => {
    assert.match(scenariosSource, /@media \(max-width:\s*900px\)/)
    assert.match(scenariosSource, /grid-template-columns:\s*repeat\(2,\s*minmax\(0,\s*1fr\)\)/)
    assert.match(scenariosSource, /grid-template-rows:\s*repeat\(3,\s*minmax\(0,\s*1fr\)\)/)
    assert.match(scenariosSource, /overflow:\s*hidden/)
    assert.match(scenariosSource, /:aria-expanded="selectedScenarioKey === scenario\.key"/)
    assert.match(scenariosSource, /handleScenarioEntryClick/)
    assert.match(scenariosSource, /min-height:\s*100vh/)
  })

  it('keeps the mobile active panel transparent so the scenario image remains visible', () => {
    assert.match(
      scenariosSource,
      /@media \(max-width:\s*900px\)[\s\S]*?\.application-scenarios-entry\.is-active\s*\{[^}]*background:\s*transparent;/,
    )
    assert.match(
      scenariosSource,
      /@media \(max-width:\s*900px\)[\s\S]*?\.application-scenarios-entry\.is-active::before\s*\{[^}]*display:\s*none;/,
    )
  })

  it('shows all six mobile scenario entries in a two-column overview', () => {
    assert.match(
      scenariosSource,
      /@media \(max-width:\s*900px\)[\s\S]*?\.application-scenarios-grid\s*\{[^}]*grid-template-columns:\s*repeat\(2,\s*minmax\(0,\s*1fr\)\)/,
    )
    assert.match(
      scenariosSource,
      /@media \(max-width:\s*900px\)[\s\S]*?\.application-scenarios-grid\s*\{[^}]*grid-template-rows:\s*repeat\(3,\s*minmax\(0,\s*1fr\)\)/,
    )
    assert.match(
      scenariosSource,
      /@media \(max-width:\s*900px\)[\s\S]*?\.application-scenarios-entry:not\(\.is-active\) \.application-scenarios-entry-content strong\s*\{[^}]*writing-mode:\s*horizontal-tb;/,
    )
  })

  it('switches the immersive mobile header brand mark to white', () => {
    assert.match(
      headerSource,
      /\.site-header--immersive:not\(\.site-header--menu-open\) :deep\(\.header-brand-mark img\)\s*\{[^}]*filter:\s*brightness\(0\) invert\(1\)/,
    )
  })

  it('uses the immersive header color for the mobile menu bars', () => {
    assert.match(
      headerSource,
      /\.site-header--immersive:not\(\.site-header--menu-open\) \.menu-button i\s*\{[^}]*background:\s*currentColor/,
    )
  })

  it('binds the menu-open state so the mobile button can morph into a close icon', () => {
    assert.match(
      headerSource,
      /class="menu-button"\s*:class="\{\s*open:\s*menuOpen\s*\}"/,
    )
  })

  it('centers desktop scenario content on each grid column and lifts active content to the viewport center', () => {
    assert.match(scenariosSource, /\.application-scenarios-entry\s*\{[\s\S]*?align-items:\s*center[\s\S]*?text-align:\s*center/)
    assert.match(scenariosSource, /transform:\s*translateY\(clamp\(-430px,\s*-42vh,\s*-300px\)\)/)
    assert.match(scenariosSource, /\.application-scenarios-entry-content\s*\{[\s\S]*?align-items:\s*center/)
    assert.match(scenariosSource, /\.application-scenarios-entry-description\s*\{[\s\S]*?left:\s*50%[\s\S]*?translate\(-50%,\s*12px\)/)
  })

  it('keeps the homepage scenario heading container centered after global style overrides', () => {
    assert.match(
      globalStyleSource,
      /\.application-scenarios--home\s+\.application-scenarios-heading\s*\{[^}]*margin:\s*0\s+auto;/,
    )
  })

  it('leaves homepage-wide scroll alignment to the root app controller', () => {
    assert.doesNotMatch(scenariosSource, /function\s+alignHomeViewport\s*\(\)/)
    assert.doesNotMatch(scenariosSource, /addEventListener\(['"]scrollend['"]\)/)
    assert.match(appSource, /function\s+snapHomepageToNearestScreen\s*\(\)/)
  })

  it('preserves home navigation and product selection-to-catalog continuity', () => {
    assert.match(scenariosSource, /\/products\/\?scenario=\$\{key\}#product-system/)
    assert.match(scenariosSource, /querySelector\('#product-system'\)/)
    assert.match(internalPageSource, /:active-scenario="activeProductScenario"/)
    assert.match(internalPageSource, /:selected-scenario="activeProductScenario"/)
    assert.match(internalPageSource, /@select-scenario="activeProductScenario = \$event"/)
    assert.match(internalPageSource, /:transparent-overlay="scenarioHeaderOverlay"/)
  })

  it('uses stable local image targets for all six scenario presentations', () => {
    for (const asset of stableScenarioAssets) {
      assert.match(presentationSource, new RegExp(`application-scenarios/${asset}`))
      assert.ok(existsSync(path.join(publicRoot, 'cable-assets', 'application-scenarios', asset)), `missing ${asset}`)
    }
  })

  it('marks the shared header as an immersive transparent overlay state', () => {
    assert.match(headerSource, /transparentOverlay/) 
    assert.match(headerSource, /site-header--immersive/)
    assert.match(scenariosSource, /emit\('overlay-change', nextActive\)/)
    assert.match(headerSource, /site-header--immersive:not\(\.site-header--menu-open\)/)
  })

  it('keeps the products scenario overlay transparent across desktop header states', () => {
    const desktopNavigationLayer = globalStyleSource.slice(globalStyleSource.indexOf('/* Desktop page-hero navigation: reuse the homepage Hero treatment. */'))

    assert.match(
      desktopNavigationLayer,
      /\.site-header--page-hero\.site-header--immersive,\s*\.site-header--page-hero\.site-header--immersive\.site-header--compact,\s*\.site-header--page-hero\.site-header--immersive:hover,\s*\.site-header--page-hero\.site-header--immersive:focus-within\s*\{[\s\S]*?background:\s*transparent;/,
    )
    assert.match(
      desktopNavigationLayer,
      /\.site-header--page-hero\.site-header--immersive\.site-header--compact[\s\S]*?\.hh-shell-menu \.nav-item > a[\s\S]*?color:\s*#ffffff;/,
    )
    assert.match(
      desktopNavigationLayer,
      /\.site-header--page-hero\.site-header--immersive\.site-header--compact[\s\S]*?\.header-brand-mark img[\s\S]*?filter:\s*brightness\(0\) invert\(1\);/,
    )
  })

  it('supports Space activation and clears delayed product scrolling', () => {
    assert.match(scenariosSource, /@keydown\.space\.prevent="chooseScenario/)
    assert.match(scenariosSource, /window\.clearTimeout\(productScrollTimer\)/)
  })
})
