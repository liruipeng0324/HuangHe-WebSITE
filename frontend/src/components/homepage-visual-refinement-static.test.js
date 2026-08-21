import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'

const srcRoot = path.resolve(import.meta.dirname, '..')
const styleSource = readFileSync(path.join(srcRoot, 'style.css'), 'utf8')
const appSource = readFileSync(path.join(srcRoot, 'App.vue'), 'utf8')
const productsHeroSource = readFileSync(path.join(import.meta.dirname, 'ProductsHero.vue'), 'utf8')
const scenariosSource = readFileSync(path.join(import.meta.dirname, 'ApplicationScenarios.vue'), 'utf8')
const aboutBackgroundPath = path.join(srcRoot, '..', 'public', 'cable-assets', 'about-background-v1.png')

describe('homepage visual refinement', () => {
  it('uses the approved concise hero copy and restrained type scale', () => {
    const appSource = readFileSync(path.resolve(srcRoot, 'App.vue'), 'utf8')
    assert.match(appSource, /title:\s*'专注电缆制造'/)
    assert.match(appSource, /description:\s*'面向多种用电场景，提供可靠电缆产品。'/)
    assert.match(appSource, /title:\s*'产品匹配工程'/)
    assert.match(appSource, /title:\s*'立足湖北，服务全国'/)
    assert.match(appSource, /title:\s*'关注电缆行业'/)
    assert.match(styleSource, /\.hero-copy\s*\{[^}]*width:\s*min\(560px/s)
    assert.match(styleSource, /\.hero-copy h1\s*\{[^}]*font-size:\s*clamp\(38px,\s*3\.4vw,\s*48px\)/s)
    assert.match(styleSource, /\.hero-description\s*\{[^}]*font-size:\s*15px/s)
  })

  it('keeps the narrow desktop trademark within the navigation width budget', () => {
    assert.match(styleSource, /@media\s*\(min-width:\s*901px\)\s+and\s+\(max-width:\s*1200px\)[\s\S]*?\.site-header:not\(\.site-header--compact\),\s*\.site-header--compact\s*\{[^}]*padding-left:\s*clamp\(24px,\s*2\.7vw,\s*32px\)/s)
    assert.match(styleSource, /@media\s*\(min-width:\s*1201px\)[\s\S]*?\.site-header:not\(\.site-header--compact\)\s*\{[^}]*padding-left:\s*128px/s)
    assert.match(styleSource, /@media\s*\(min-width:\s*1201px\)[\s\S]*?\.site-header:not\(\.site-header--compact\)\s+\.header-brand-mark\s*\{[^}]*width:\s*clamp\(437px,\s*33\.6vw,\s*474px\)/s)
    assert.match(styleSource, /@media\s*\(min-width:\s*901px\)\s+and\s+\(max-width:\s*1200px\)[\s\S]*?\.site-header\s+\.header-brand-mark\s*\{[^}]*width:\s*clamp\(250px,\s*26vw,\s*290px\)/s)
    assert.match(styleSource, /@media\s*\(min-width:\s*901px\)\s+and\s+\(max-width:\s*1200px\)[\s\S]*?\.site-header:not\(\.site-header--compact\),\s*\.site-header--compact\s*\{[^}]*padding-left:\s*clamp\(24px,\s*2\.7vw,\s*32px\)/s)
    assert.match(styleSource, /@media\s*\(min-width:\s*1201px\)[\s\S]*?\.site-header--compact\s*\{[^}]*padding-left:\s*128px/s)
    assert.match(styleSource, /@media\s*\(min-width:\s*1201px\)\s+and\s+\(max-width:\s*1400px\)[\s\S]*?padding-left:\s*clamp\(72px,\s*9vw,\s*110px\)/s)
    assert.doesNotMatch(styleSource, /@media\s*\(min-width:\s*901px\)\s+and\s+\(max-width:\s*1200px\)[\s\S]*?padding-left:\s*clamp\(32px,\s*5vw,\s*64px\)/s)
    assert.match(styleSource, /@media\s*\(max-width:\s*900px\)[\s\S]*?\.site-header\s+\.header-brand-mark\s*\{[^}]*width:\s*min\(360px,\s*calc\(100vw\s*-\s*96px\)\)/s)
  })

  it('uses natural-height homepage sections while preserving the hero as the opening visual', () => {
    assert.match(styleSource, /\.home-main\s*>\s*section:not\(\.hero-stage\)\s*\{[^}]*min-height:\s*auto/s)
    assert.match(styleSource, /\.home-main\s*>\s*\.hero-stage\s*\{[^}]*min-height:\s*100dvh/s)
    assert.match(styleSource, /\.home-main\s*>\s*\.brand-stats,\s*\.home-main\s*>\s*\.news-highlights\s*\{[^}]*min-height:\s*auto/s)
    assert.match(styleSource, /@media\s*\(min-width:\s*1101px\)[\s\S]*?\.home-main\s*>\s*\.market-network\s*\{[^}]*height:\s*100dvh/s)
  })

  it('keeps About Us before Application Scenarios on the homepage', () => {
    assert.match(appSource, /const homepageScreenComponents = \{/)
    assert.match(appSource, /about:\s*BrandStats/)
    assert.match(appSource, /'application-scenarios':\s*ProductsHero/)
    assert.match(appSource, /'market-network':\s*MarketNetwork/)
    assert.match(appSource, /'news-events':\s*NewsHighlights/)
    assert.match(appSource, /sortOrder: 10[\s\S]*sortOrder: 20[\s\S]*sortOrder: 30[\s\S]*sortOrder: 40/)
    assert.match(appSource, /knownScreens[\s\S]*\.map\(\(screen, index\)/)
  })

  it('renders only known visible CMS screens and passes their layout variables to the root', () => {
    assert.match(appSource, /screen\.isVisible !== false/)
    assert.match(appSource, /homepageScreenComponents\[screen\.key\]/)
    assert.match(appSource, /--home-screen-desktop-height/)
    assert.match(appSource, /--home-screen-mobile-height/)
    assert.match(appSource, /home-screen--container-/)
    assert.match(appSource, /<component[\s\S]*:is="screen\.component"/)
  })

  it('does not retain the removed homepage container frame overrides', () => {
    assert.doesNotMatch(styleSource, /\.home-main\s*>\s*\.home-screen--container-full::before/)
    assert.doesNotMatch(styleSource, /\.home-main\s*>\s*\.home-screen--container-full\.application-scenarios--home/)
    assert.doesNotMatch(styleSource, /\.home-main\s*>\s*\.home-screen--container-full\s+\.application-scenarios-shell/)
  })

  it('uses the generated background behind the homepage About Us section only', () => {
    assert.equal(existsSync(aboutBackgroundPath), true)
    assert.match(styleSource, /\.home-main\s*>\s*\.about-section\s*\{[^}]*background-image:[\s\S]*?url\(['"]?\/cable-assets\/about-background-v1\.png/s)
    assert.match(styleSource, /\.home-main\s*>\s*\.about-section\s*\{[^}]*background-position:\s*center/s)
    assert.match(styleSource, /\.home-main\s*>\s*\.about-section\s*\{[^}]*background-size:\s*cover/s)
    assert.match(styleSource, /\.about-editorial-intro\s*\{\s*background:\s*#F8FAFC;/s)
    assert.doesNotMatch(styleSource, /\.about-editorial-intro\s*\{[^}]*url\(['"]?\/cable-assets\/about-background-v1\.png/s)
  })

  it('uses the shared immersive scene visual without restoring decorative cards', () => {
    assert.match(styleSource, /\.home-main\s*>\s*\.brand-stats\s+\.kicker,\s*\.home-main\s*>\s*\.news-highlights\s+\.news-screen5-heading\s+\.kicker\s*\{[^}]*display:\s*none/s)
    assert.match(productsHeroSource, /<ApplicationScenarios/)
    assert.match(scenariosSource, /application-scenarios-background-layer/)
    assert.match(scenariosSource, /grid-template-columns:\s*repeat\(6, minmax\(0, 1fr\)\)/)
    assert.match(scenariosSource, /border-radius:\s*0 !important/)
  })

  it('switches the six-column desktop grid to a six-entry mobile overview', () => {
    assert.match(scenariosSource, /@media \(max-width:\s*900px\)/)
    assert.match(scenariosSource, /grid-template-columns:\s*repeat\(2,\s*minmax\(0,\s*1fr\)\)/)
    assert.match(scenariosSource, /grid-template-rows:\s*repeat\(3,\s*minmax\(0,\s*1fr\)\)/)
    assert.match(scenariosSource, /overflow:\s*hidden/)
    assert.match(scenariosSource, /writing-mode:\s*horizontal-tb/)
  })
})
