import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import path from 'node:path'

const srcRoot = path.resolve(import.meta.dirname, '..')
const appSource = readFileSync(path.join(srcRoot, 'App.vue'), 'utf8')
const styleSource = readFileSync(path.join(srcRoot, 'style.css'), 'utf8').replaceAll('\r\n', '\n')

function extractCssBlock(source, marker) {
  const markerIndex = source.indexOf(marker)
  assert.notEqual(markerIndex, -1, `Expected CSS marker: ${marker}`)
  const openBraceIndex = source.indexOf('{', markerIndex)
  assert.notEqual(openBraceIndex, -1, `Expected opening brace after: ${marker}`)

  let depth = 0
  for (let index = openBraceIndex; index < source.length; index += 1) {
    if (source[index] === '{') depth += 1
    if (source[index] !== '}') continue
    depth -= 1
    if (depth === 0) return source.slice(openBraceIndex + 1, index)
  }

  throw new Error(`Unclosed CSS block for: ${marker}`)
}

describe('homepage container scroll snap', () => {
  it('enables and cleans up the snap mode only from the homepage lifecycle', () => {
    assert.match(appSource, /if\s*\(!isHome\)\s*\{[\s\S]*?return\s*\n\s*\}/)
    assert.match(appSource, /document\.documentElement\.classList\.add\(['"]home-scroll-snap['"]\)/)
    assert.match(appSource, /document\.documentElement\.classList\.remove\(['"]home-scroll-snap['"]\)/)
  })

  it('snaps the four homepage content containers without turning home-main into a nested scroller', () => {
    const desktopMediaMarker = '@media (min-width: 901px) {\n  html.home-scroll-snap'
    const desktopMediaBlock = extractCssBlock(styleSource, desktopMediaMarker)
    const desktopMediaIndex = styleSource.indexOf(desktopMediaMarker)
    assert.match(desktopMediaBlock, /html\.home-scroll-snap\s*\{[^}]*scroll-snap-type:\s*y\s+proximity/s)
    assert.match(desktopMediaBlock, /html\.home-scroll-snap\s+\.home-main\s*>\s*\.home-screen:not\(\.hero-stage\)\s*\{[^}]*scroll-snap-align:\s*start/s)
    assert.match(desktopMediaBlock, /html\.home-scroll-snap\s+\.home-main\s*>\s*\.home-screen:not\(\.hero-stage\)\s*\{[^}]*scroll-snap-stop:\s*normal/s)
    assert.doesNotMatch(styleSource.slice(0, desktopMediaIndex), /html\.home-scroll-snap\s*\{/s)
    assert.doesNotMatch(styleSource, /\.home-main\s*\{[^}]*scroll-snap-type:/s)
  })

  it('coordinates every desktop content screen from one debounced window scroll listener and skips Hero', () => {
    assert.match(appSource, /HOMEPAGE_SNAP_SELECTOR/)
    assert.match(appSource, /findNearestHomepageScreen/)
    assert.match(appSource, /getHomepageSnapDistance\(window\.innerHeight\)/)
    assert.match(appSource, /isHomepageHeroViewport/)
    assert.match(appSource, /document\.querySelectorAll\(HOMEPAGE_SNAP_SELECTOR\)/)
    assert.match(appSource, /findNearestHomepageScreen\([\s\S]*?maxDistance:\s*getHomepageSnapDistance\(window\.innerHeight\)/)
    assert.match(appSource, /window\.addEventListener\(['"]scroll['"],\s*scheduleHomepageSnap/)
    assert.doesNotMatch(appSource, /document\.addEventListener\(['"]scrollend['"],\s*snapHomepageToNearestScreen/)
    assert.doesNotMatch(appSource, /supportsDocumentScrollEnd/)
    assert.match(appSource, /shouldSnapHomepage\(\{\s*isHome,\s*innerWidth:\s*window\.innerWidth,\s*homepageSnapInFlight\s*\}\)/)
  })
})
