import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'

const srcRoot = path.resolve(import.meta.dirname, '..')
const appVuePath = path.join(srcRoot, 'App.vue')
const publicRoot = path.resolve(srcRoot, '..', 'public')
const stylePath = path.join(srcRoot, 'style.css')
const themePath = path.join(srcRoot, 'theme.css')
const brandStatsPath = path.join(import.meta.dirname, 'BrandStats.vue')

const read = (filePath) => readFileSync(filePath, 'utf8')

describe('task 4 homepage refresh', () => {
  it('wires the new BrandStats component into the homepage', () => {
    const appSource = read(appVuePath)
    const statsSource = read(brandStatsPath)

    assert.match(appSource, /BrandStats\.vue/)
    assert.match(appSource, /about: BrandStats/)
    assert.match(appSource, /:is="screen\.component"/)
    assert.match(statsSource, /IntersectionObserver/)
    assert.match(statsSource, /prefersReducedMotion/)
    assert.match(statsSource, /if \(entry\.isIntersecting\) runAnimation\(\)/)
    assert.match(statsSource, /else resetAnimation\(\)/)
    assert.match(statsSource, /animatedValues\.value = normalizedStats\.value\.map\(\(\) => 1\)/)
    assert.match(statsSource, /const precision = item\.value < 10 \? 1 : 0/)
    assert.match(statsSource, /1800 \+ index \* 200/)
    assert.match(statsSource, /\(\) => \{ animatedValues\.value\[index\] = item\.value \}/)
  })

  it('uses only local cable assets for the new homepage visuals', () => {
    const appSource = read(appVuePath)

    assert.match(appSource, /\/cable-assets\/homepage-hero-company\.png/)
    assert.match(appSource, /\/cable-assets\/homepage-hero-products\.png/)
    assert.match(appSource, /\/cable-assets\/power-grid\.jpg/)
    assert.ok(existsSync(path.join(publicRoot, 'cable-assets', 'homepage-hero-company.png')))
    assert.ok(existsSync(path.join(publicRoot, 'cable-assets', 'homepage-hero-products.png')))
    assert.doesNotMatch(appSource, /unsplash|hh1x\.com/)
  })

  it('removes legacy unverified headline numbers from the homepage source', () => {
    const appSource = read(appVuePath)

    for (const legacyNumber of ['3.3', '120', '10亿', '2亿', '30年']) {
      assert.doesNotMatch(appSource, new RegExp(legacyNumber.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')))
    }
  })

  it('keeps the homepage tied to the approved blue tokens', () => {
    const styleSource = read(stylePath)
    const themeSource = read(themePath)

    assert.match(styleSource, /var\(--hh-blue-50\)/)
    assert.match(styleSource, /var\(--hh-blue-100\)/)
    assert.match(styleSource, /var\(--hh-blue-500\)/)
    assert.match(themeSource, /--hh-blue-50/)
    assert.match(themeSource, /--hh-blue-500/)
    assert.match(styleSource, /\.about-stat strong\s*\{[\s\S]*color:\s*#e43835/)
  })
})
