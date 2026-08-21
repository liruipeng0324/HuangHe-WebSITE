import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'

const projectRoot = path.resolve(import.meta.dirname, '../../..')
const publicRoot = path.join(projectRoot, 'frontend', 'public')
const styleSource = readFileSync(path.join(publicRoot, '..', 'src', 'style.css'), 'utf8')
const marketNetworkSource = readFileSync(path.join(publicRoot, '..', 'src', 'components', 'MarketNetwork.vue'), 'utf8')
const settingsSource = readFileSync(path.join(projectRoot, 'config', 'settings.py'), 'utf8')
const urlsSource = readFileSync(path.join(projectRoot, 'config', 'urls.py'), 'utf8')

describe('homepage market network background asset', () => {
  it('keeps the generated background in the frontend public asset pipeline', () => {
    assert.equal(
      existsSync(path.join(publicRoot, 'cable-assets', 'market-network-background-v2.png')),
      true,
      'generated market network background must exist in frontend/public/cable-assets',
    )
    assert.match(settingsSource, /STATICFILES_DIRS\s*=\s*\[BASE_DIR\s*\/\s*'frontend'\s*\/\s*'dist'\]/)
    assert.match(urlsSource, /cable-assets\/\(\?P<path>\.\*\)\$[\s\S]*?document_root/s)
  })

  it('scopes the background to the homepage and adapts its crop for narrow layouts', () => {
    assert.match(
      styleSource,
      /\.home-main\s*>\s*\.market-network\s*\{[\s\S]*?background-image:\s*[^;]*url\(['"]?\/cable-assets\/market-network-background-v2\.png['"]?\)/s,
    )
    assert.match(
      styleSource,
      /\.home-main\s*>\s*\.market-network\s*\{[\s\S]*?background-size:\s*cover/s,
    )
    assert.match(
      styleSource,
      /@media\s*\(max-width:\s*900px\)[\s\S]*?\.home-main\s*>\s*\.market-network\s*\{[\s\S]*?background-position:/s,
    )
    assert.doesNotMatch(styleSource, /\.market-network--page[^\{]*\{[^\}]*market-network-background-v2\.png/s)
  })

  it('gives the wide homepage market section one viewport while keeping narrower layouts content-driven', () => {
    assert.match(
      styleSource,
      /@media\s*\(min-width:\s*1101px\)[\s\S]*?\.home-main\s*>\s*\.market-network\s*\{[^}]*height:\s*100dvh[^}]*min-height:\s*100dvh/s,
    )
    assert.match(
      styleSource,
      /@media\s*\(max-width:\s*1100px\)[\s\S]*?\.home-main\s*>\s*\.market-network\s*\{[^}]*height:\s*auto[^}]*min-height:\s*100svh[^}]*overflow:\s*visible/s,
    )
    assert.match(styleSource, /\.home-main\s*>\s*\.market-network\s*\{[^}]*align-items:\s*center/s)
  })

  it('provides a visible homepage shell around the map and network copy', () => {
    assert.match(marketNetworkSource, /<div class="market-network-shell">[\s\S]*<div class="market-network-layout">/s)
    assert.match(
      styleSource,
      /\.home-main\s*>\s*\.market-network\s+\.market-network-shell\s*\{[^}]*border:\s*1px\s+solid[^}]*background:[^}]*box-shadow:/s,
    )
    assert.match(
      styleSource,
      /\.home-main\s*>\s*\.market-network\s+\.market-network-shell::before\s*\{[^}]*display:\s*none/s,
    )
  })

  it('uses content-driven tablet and phone geometry inside the homepage shell', () => {
    assert.match(
      styleSource,
      /@media\s*\(max-width:\s*1100px\)[\s\S]*?\.home-main\s*>\s*\.market-network\s+\.market-network-layout\s*\{[^}]*grid-template-columns:\s*1fr/s,
    )
    assert.match(
      styleSource,
      /@media\s*\(max-width:\s*1023px\)[\s\S]*?\.home-main\s*>\s*\.market-network\s+\.market-map-canvas\s*\{[^}]*height:\s*auto[^}]*aspect-ratio:\s*6849\s*\/\s*8073[^}]*max-width:/s,
    )
    assert.match(
      styleSource,
      /@media\s*\(max-width:\s*1023px\)[\s\S]*?\.home-main\s*>\s*\.market-network\s+\.market-network-heading\s+h2\s*\{[^}]*font-size:\s*clamp\(/s,
    )
  })
})
