import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import path from 'node:path'

const componentsRoot = import.meta.dirname
const read = (fileName) => readFileSync(path.join(componentsRoot, fileName), 'utf8')

const productsHeroSource = read('ProductsHero.vue')
const productSystemSource = read('ProductSystem.vue')
const scenariosSource = read('ApplicationScenarios.vue')

describe('CMS Task 5A product and application content', () => {
  it('reads application scenarios through useSiteContent in both scenario components', () => {
    for (const source of [productsHeroSource, scenariosSource]) {
      assert.match(source, /import \{ useSiteContent \} from '\.\.\/composables\/useSiteContent\.js'/)
      assert.match(source, /\.content\.applicationScenarios/)
      assert.doesNotMatch(source, /from '\.\.\/data\/siteContent\.js'/)
      assert.doesNotMatch(source, /\bfetch\s*\(|loadSiteContent/)
    }
  })

  it('reads the catalog, scenarios, and categories through useSiteContent in ProductSystem', () => {
    assert.match(productSystemSource, /import \{ useSiteContent \} from '\.\.\/composables\/useSiteContent\.js'/)
    assert.match(productSystemSource, /\.content\.productCatalog/)
    assert.match(productSystemSource, /\.content\.applicationScenarios/)
    assert.match(productSystemSource, /\.content\.productCategories/)
    assert.doesNotMatch(productSystemSource, /from '\.\.\/data\/siteContent\.js'/)
    assert.doesNotMatch(productSystemSource, /\bfetch\s*\(|loadSiteContent/)
    assert.doesNotMatch(productSystemSource, /fallbackProduct/)
  })

  it('keeps the existing props, events, query navigation, filtering, and DOM anchors', () => {
    assert.match(productsHeroSource, /activeScenario/)
    assert.match(productsHeroSource, /defineEmits\(\['select-scenario'\]\)/)
    assert.match(productsHeroSource, /\/products\/\?scenario=\$\{key\}#product-system/)

    assert.match(productSystemSource, /selectedScenario/)
    assert.match(productSystemSource, /defineEmits\(\['open-inquiry', 'select-scenario'\]\)/)
    assert.match(productSystemSource, /scenarioCategoryMap/)
    assert.match(productSystemSource, /changeCatalogPage/)
    assert.match(productSystemSource, /id="product-system"/)
    assert.match(productSystemSource, /class="product-catalog-grid"/)
    assert.match(productSystemSource, /class="product-catalog-card"/)
  })

  it('keeps ApplicationScenarios GSAP setup and teardown intact', () => {
    assert.match(scenariosSource, /context: \{ type: String, default: 'home' \}/)
    assert.match(scenariosSource, /defineEmits\(\['select-scenario'\]\)/)
    assert.match(scenariosSource, /createGsapContext\(gridRef\.value/)
    assert.match(scenariosSource, /scrollStagger\(cards/)
    assert.match(scenariosSource, /onBeforeUnmount/)
    assert.match(scenariosSource, /ctx\?\.revert\(\)/)
    assert.match(scenariosSource, /class="application-scenarios-grid"/)
  })

  it('uses local presentation defaults without restoring a legacy product catalog', () => {
    assert.match(productSystemSource, /DEFAULT_PRODUCT_PRESENTATION/)
    assert.match(productSystemSource, /DEFAULT_CATEGORY_PRESENTATION/)
    assert.match(productSystemSource, /Array\.isArray\(product\?\.tags\)/)
    assert.match(productSystemSource, /Array\.isArray\(product\?\.featureList\)/)
  })
})
