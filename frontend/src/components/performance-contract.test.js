import { describe, it } from 'node:test'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'

const componentsRoot = path.resolve(import.meta.dirname)
const srcRoot = path.resolve(componentsRoot, '..')
const read = (filePath) => readFileSync(filePath, 'utf8')

describe('frontend performance contract', () => {
  it('prioritises only the active homepage hero image and defers the others', () => {
    const appSource = read(path.join(srcRoot, 'App.vue'))

    assert.match(appSource, /:loading="currentSlide === index \? 'eager' : 'lazy'"/)
    assert.match(appSource, /:fetchpriority="currentSlide === index \? 'high' : 'low'"/)
  })

  it('lazy-loads below-the-fold image consumers and keeps the approved optimized map', () => {
    const internalPageSource = read(path.join(srcRoot, 'InternalPage.vue'))
    const homeProductSource = read(path.join(componentsRoot, 'HomeProductGrid.vue'))
    const marketSource = read(path.join(componentsRoot, 'MarketNetwork.vue'))

    assert.match(internalPageSource, /<img v-for="image in page\.gallery"[^>]*loading="lazy"[^>]*decoding="async"/)
    assert.match(homeProductSource, /<img :src="`\/cable-assets\/products\/\$\{image\}`"[^>]*loading="lazy"[^>]*decoding="async"/)
    assert.match(marketSource, /china-standard-map-gs2023-2762-optimized\.jpg/)
    assert.match(marketSource, /loading="lazy"/)
    assert.doesNotMatch(marketSource, /fetchpriority="high"/)
    assert.doesNotMatch(marketSource, /china-standard-map-gs2023-2762\.jpg[^"\s]*/)
  })
})
