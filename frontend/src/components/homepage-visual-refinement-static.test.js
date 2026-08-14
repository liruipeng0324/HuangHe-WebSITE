import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import path from 'node:path'

const srcRoot = path.resolve(import.meta.dirname, '..')
const styleSource = readFileSync(path.join(srcRoot, 'style.css'), 'utf8')
const productsHeroSource = readFileSync(path.join(import.meta.dirname, 'ProductsHero.vue'), 'utf8')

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

  it('enlarges the normal desktop trademark without changing compact or phone sizing', () => {
    assert.match(styleSource, /@media\s*\(min-width:\s*901px\)\s+and\s+\(max-width:\s*1200px\)[\s\S]*?\.site-header:not\(\.site-header--compact\)\s*\{[^}]*padding-left:\s*128px/s)
    assert.match(styleSource, /@media\s*\(min-width:\s*1201px\)[\s\S]*?\.site-header:not\(\.site-header--compact\)\s*\{[^}]*padding-left:\s*128px/s)
    assert.match(styleSource, /@media\s*\(min-width:\s*1201px\)[\s\S]*?\.site-header:not\(\.site-header--compact\)\s+\.header-brand-mark\s*\{[^}]*width:\s*clamp\(437px,\s*33\.6vw,\s*474px\)/s)
    assert.match(styleSource, /@media\s*\(min-width:\s*901px\)\s+and\s+\(max-width:\s*1200px\)[\s\S]*?\.site-header\s+\.header-brand-mark\s*\{[^}]*width:\s*361px/s)
    assert.match(styleSource, /@media\s*\(min-width:\s*901px\)\s+and\s+\(max-width:\s*1200px\)[\s\S]*?\.site-header--compact\s*\{[^}]*padding-left:\s*128px/s)
    assert.match(styleSource, /@media\s*\(min-width:\s*1201px\)[\s\S]*?\.site-header--compact\s*\{[^}]*padding-left:\s*128px/s)
    assert.match(styleSource, /@media\s*\(min-width:\s*1201px\)\s+and\s+\(max-width:\s*1400px\)[\s\S]*?padding-left:\s*clamp\(72px,\s*9vw,\s*110px\)/s)
    assert.match(styleSource, /@media\s*\(min-width:\s*901px\)\s+and\s+\(max-width:\s*1200px\)[\s\S]*?padding-left:\s*clamp\(32px,\s*5vw,\s*64px\)/s)
    assert.match(styleSource, /@media\s*\(min-width:\s*901px\)\s+and\s+\(max-width:\s*1200px\)[\s\S]*?\.site-header\s+\.header-brand-mark\s*\{[^}]*width:\s*clamp\(242px,\s*26\.25vw,\s*305px\)/s)
    assert.match(styleSource, /@media\s*\(max-width:\s*900px\)[\s\S]*?\.site-header\s+\.header-brand-mark\s*\{[^}]*width:\s*min\(360px,\s*calc\(100vw\s*-\s*96px\)\)/s)
  })

  it('uses natural-height homepage sections while preserving the hero as the opening visual', () => {
    assert.match(styleSource, /\.home-main\s*>\s*section:not\(\.hero-stage\)\s*\{[^}]*min-height:\s*auto/s)
    assert.match(styleSource, /\.home-main\s*>\s*\.hero-stage\s*\{[^}]*min-height:\s*100dvh/s)
    assert.match(styleSource, /\.home-main\s*>\s*\.brand-stats,\s*\.home-main\s*>\s*\.market-network,\s*\.home-main\s*>\s*\.news-highlights\s*\{[^}]*min-height:\s*auto/s)
  })

  it('reduces homepage decorative density without removing real business imagery', () => {
    assert.match(styleSource, /\.home-main\s*>\s*\.brand-stats\s+\.kicker,\s*\.home-main\s*>\s*\.news-highlights\s+\.news-screen5-heading\s+\.kicker\s*\{[^}]*display:\s*none/s)
    assert.match(styleSource, /\.home-main\s*>\s*\.products-hero\s+\.products-hero-entry:hover\s+\.products-hero-entry-content[^}]*transform:\s*none/s)
    assert.match(styleSource, /\.home-main\s*>\s*\.products-hero\s+\.products-hero-entry::before[^}]*transform:\s*none/s)
    assert.match(styleSource, /\.home-main\s*>\s*\.products-hero\s+\.products-hero-backdrop\s*\{[^}]*background:\s*var\(--hh-blue-50\)/s)
    assert.match(productsHeroSource, /var\(--scenario-image\)/)
  })

  it('adapts the homepage product rail for compact desktop widths', () => {
    assert.match(productsHeroSource, /@media \(min-width:\s*761px\) and \(max-width:\s*1100px\)/)
    assert.match(productsHeroSource, /\.products-hero--home \.products-hero-rail[\s\S]*grid-template-columns:\s*repeat\(6,/)
    assert.match(productsHeroSource, /\.products-hero--home \.products-hero-rail[\s\S]*min-width:\s*1320px/)
    assert.match(productsHeroSource, /@media \(min-width:\s*901px\) and \(max-width:\s*1100px\)/)
    assert.match(productsHeroSource, /\.products-hero--home \.products-hero-entry[\s\S]*min-height:\s*300px/)
    assert.match(productsHeroSource, /@media \(min-width:\s*1101px\) and \(max-width:\s*1400px\)/)
    assert.match(productsHeroSource, /grid-template-columns:\s*repeat\(6,/)
  })
})
