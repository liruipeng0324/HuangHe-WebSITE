import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import path from 'node:path'

const srcRoot = path.resolve(import.meta.dirname, '..')
const themePath = path.join(srcRoot, 'theme.css')
const stylePath = path.join(srcRoot, 'style.css')
const contactStylePath = path.join(srcRoot, 'contact.css')
const appVuePath = path.join(srcRoot, 'App.vue')
const internalPagePath = path.join(srcRoot, 'InternalPage.vue')
const productSystemPath = path.join(import.meta.dirname, 'ProductSystem.vue')
const brandStatsPath = path.join(import.meta.dirname, 'BrandStats.vue')
const homeProductGridPath = path.join(import.meta.dirname, 'HomeProductGrid.vue')
const honorsPagePath = path.join(import.meta.dirname, 'HonorsPage.vue')

const read = (filePath) => readFileSync(filePath, 'utf8')

describe('task 7 motion, responsiveness, and accessibility pass', () => {
  it('defines standardized motion tokens and keeps reduced-motion safeguards in theme.css', () => {
    const themeSource = read(themePath)

    assert.match(themeSource, /--hh-motion-fast:\s*1[6-9]0ms|--hh-motion-fast:\s*200ms/)
    assert.match(themeSource, /--hh-motion-drawer:\s*300ms/)
    assert.match(themeSource, /--hh-motion-reveal:\s*4[0-9]0ms|--hh-motion-reveal:\s*5[0-5]0ms/)
    assert.match(themeSource, /@media\s*\(prefers-reduced-motion:\s*reduce\)[\s\S]*transition-duration:\s*0\.01ms\s*!important/)
    assert.match(themeSource, /@media\s*\(prefers-reduced-motion:\s*reduce\)[\s\S]*animation-duration:\s*0\.01ms\s*!important/)
  })

  it('adds broad focus-visible coverage and mobile overflow protection in shared styles', () => {
    const styleSource = read(stylePath)

    assert.match(styleSource, /overflow-x:\s*(clip|hidden)/)
    assert.match(styleSource, /\.site-header nav > a:focus-visible/)
    assert.match(styleSource, /\.scenario-entry:focus-visible/)
    assert.match(styleSource, /\.product-card:focus-within/)
    assert.match(styleSource, /\.contact-method-item:focus-visible/)
    assert.match(styleSource, /@media\s*\(max-width:\s*700px\)[\s\S]*width:\s*min\(100%,\s*calc\(100vw\s*-\s*48px\)\)/)
  })

  it('limits product image hover motion, keeps overflow clipped, and applies reveal animations', () => {
    const styleSource = read(stylePath)
    const contactSource = read(contactStylePath)
    const combined = `${styleSource}\n${contactSource}`

    assert.match(combined, /\.product-card-media\s*\{[\s\S]*overflow:\s*hidden/)
    assert.match(combined, /\.product-card-media img\s*\{[\s\S]*transition:[\s\S]*transform/)
    assert.match(combined, /\.product-card:hover[\s\S]*scale\(1\.0[0-3]\)/)
    assert.doesNotMatch(styleSource, /\.product-card:hover[^}]*scale\(1\.0[4-9]\)/)
    assert.doesNotMatch(styleSource, /\.product-card:hover[^}]*scale\(1\.[1-9]/)
    assert.match(combined, /animation:\s*hh-(card|reveal)-/)
  })

  it('keeps the homepage product grid compact and removes ordinal prefixes', () => {
    const styleSource = read(stylePath)
    const productGridSource = read(homeProductGridPath)

    assert.doesNotMatch(productGridSource, /String\(index \+ 1\)|padStart/)
    assert.match(productGridSource, /<small>\{\{ product\.use \}\}<\/small>/)
    assert.match(styleSource, /\.home-product-grid\s*\{[^}]*max-width:\s*1520px;[^}]*margin:\s*0 auto;/s)
    assert.match(styleSource, /\.home-product-card-copy small\s*\{[^}]*color:\s*var\(--hh-text-secondary\)/s)
    assert.match(styleSource, /\.home-product-card-copy span\s*\{[^}]*color:\s*var\(--hh-text-primary\)/s)
    assert.match(styleSource, /\.home-product-card:hover \.home-product-card-copy::after[\s\S]*transform:\s*scaleY\(1\)/)
    assert.match(styleSource, /\.home-product-card:hover \.home-product-card-copy-content[\s\S]*text-align:\s*center/)
    assert.doesNotMatch(styleSource, /\.home-product-card:hover img\s*\{[^}]*scale\(1\.0[4-9]\)/s)
  })

  it('keeps the audited image alt patterns explicit in the Vue templates', () => {
    const appSource = read(appVuePath)
    const internalSource = read(internalPagePath)
    const productSystemSource = read(productSystemPath)
    const brandStatsSource = read(brandStatsPath)
    const honorsPageSource = read(honorsPagePath)

    assert.match(productSystemSource, /<img\s+:src="product\.image"\s+:alt="product\.title"/)
    assert.match(appSource, /class="hero-image"/)
    assert.match(appSource, /:alt="`\$\{slide\.label\}背景`"/)
    assert.match(brandStatsSource, /<img alt="[^"]+" class="brand-stats-image"/)
    assert.match(internalSource, /<img v-for="image in page\.gallery" :key="image" :src="image" alt="" loading="lazy" decoding="async" \/>/)
    assert.match(honorsPageSource, /:alt="item\.title"/)
    assert.equal((honorsPageSource.match(/:alt="item\.title"/g) || []).length, 2)
  })
})
