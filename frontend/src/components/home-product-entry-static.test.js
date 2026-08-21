import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import path from 'node:path'

const srcRoot = path.resolve(import.meta.dirname, '..')
const appSource = readFileSync(path.join(srcRoot, 'App.vue'), 'utf8')
const source = readFileSync(path.join(import.meta.dirname, 'ProductsHero.vue'), 'utf8')
const productSystemSource = readFileSync(path.join(import.meta.dirname, 'ProductSystem.vue'), 'utf8')

describe('homepage application scenario screen', () => {
  it('reuses the exact product-center hero on homepage screen 3', () => {
    assert.match(appSource, /import ProductsHero from '\.\/components\/ProductsHero\.vue'/)
    assert.match(appSource, /'application-scenarios': ProductsHero/)
    assert.match(appSource, /homepageScreenProps\(screen\)/)
    assert.match(source, /v-for="\(scenario, index\) in applicationScenarios"/)
    assert.match(source, /class="products-hero-entry"/)
  })

  it('keeps the six product-center scenario visuals and interaction contract', () => {
    assert.match(source, /scenario\.image/)
    assert.match(source, /products-hero-entry-arrow/)
    assert.match(source, /products-hero--home/)
    assert.match(source, /\/products\/\?scenario=\$\{key\}#product-system/)
  })

  it('removes the duplicate homepage product center while keeping the CMS product page', () => {
    assert.doesNotMatch(appSource, /import HomeProductGrid from '\.\/components\/HomeProductGrid\.vue'/)
    assert.doesNotMatch(appSource, /<HomeProductGrid\s*\/>/)
    assert.match(productSystemSource, /useSiteContent/)
    assert.match(productSystemSource, /\.content\.productCatalog/)
    assert.match(productSystemSource, /id="product-system"/)
  })
})
