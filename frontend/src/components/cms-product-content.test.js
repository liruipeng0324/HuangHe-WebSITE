import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import path from 'node:path'

const componentsRoot = import.meta.dirname
const read = (fileName) => readFileSync(path.join(componentsRoot, fileName), 'utf8')

const productsHeroSource = read('ProductsHero.vue')
const productSystemSource = read('ProductSystem.vue')
const scenariosSource = read('ApplicationScenarios.vue')
const globalStyleSource = readFileSync(path.join(componentsRoot, '..', 'style.css'), 'utf8')

describe('CMS Task 5A product and application content', () => {
  it('reads application scenarios once through the shared immersive component', () => {
    assert.match(productsHeroSource, /import ApplicationScenarios from '\.\/ApplicationScenarios\.vue'/)
    assert.match(scenariosSource, /import \{ useSiteContent \} from '\.\.\/composables\/useSiteContent\.js'/)
    assert.match(scenariosSource, /\.content\.applicationScenarios/)
    assert.doesNotMatch(scenariosSource, /from '\.\.\/data\/siteContent\.js'/)
    assert.doesNotMatch(scenariosSource, /\bfetch\s*\(|loadSiteContent/)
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
    assert.match(productsHeroSource, /defineEmits\(\['select-scenario', 'overlay-change'\]\)/)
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
    assert.match(scenariosSource, /defineEmits\(\['select-scenario', 'overlay-change'\]\)/)
    assert.match(scenariosSource, /createGsapContext\(sectionRef\.value/)
    assert.match(scenariosSource, /backgroundTimeline = gsap\.timeline/)
    assert.match(scenariosSource, /gsap\.killTweensOf\(backgroundElements\(\)\)/)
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

  it('adapts the product catalog into a readable mobile selection workspace', () => {
    assert.match(productSystemSource, /@media \(max-width:\s*900px\)/)
    assert.match(productSystemSource, /product-scenario-nav-index/)
    assert.match(productSystemSource, /product-category-nav--mobile/)
    assert.match(productSystemSource, /v-for="\(category, categoryIndex\) in productCategories"/)
    assert.doesNotMatch(productSystemSource, /mobileCategoryOpen/)
    assert.doesNotMatch(productSystemSource, /class="product-category-nav-heading"/)
    assert.doesNotMatch(productSystemSource, /product-catalog-feature-list|product-catalog-specs|product-catalog-selection-reason/)
    assert.doesNotMatch(productSystemSource, /查看技术参数|技术咨询/)
    assert.match(productSystemSource, /product-kicker-mobile/)
    assert.match(productSystemSource, /PRODUCT CENTER \/ PRODUCT SERIES/)
    assert.match(productSystemSource, /product-catalog-series-note/)
    assert.match(productSystemSource, /\.product-category-nav--mobile \.product-category-copy small\s*\{\s*display:\s*none\s*;/)
    assert.match(productSystemSource, /\.product-category-nav--mobile \.product-category-item > \.product-category-arrow\s*\{[\s\S]*width:\s*20px[\s\S]*height:\s*20px/)
    assert.match(productSystemSource, /\.product-category-nav--mobile \.product-category-item\.is-active > \.product-category-arrow\s*\{[\s\S]*background:\s*transparent/)
    assert.match(
      productSystemSource,
      /\.product-scenario-nav\s*\{\s*display:\s*none\s*;/,
    )
    assert.match(
      productSystemSource,
      /\.product-category-nav--mobile\s+\.product-category-nav-heading\s*\{\s*display:\s*none\s*;/,
    )
    assert.match(productSystemSource, /\.product-category-nav-list\s*\{[\s\S]*grid-template-columns:\s*repeat\(3,/)
    assert.match(productSystemSource, /@media \(max-width:\s*680px\)[\s\S]*?\.product-category-nav-list\s*\{[\s\S]*grid-template-columns:\s*repeat\(3,/)
    assert.match(
      productSystemSource,
      /@media \(max-width:\s*900px\)[\s\S]*?\.product-catalog-media\s*\{[\s\S]*object-fit:\s*contain/,
    )
    assert.match(productSystemSource, /\.product-catalog-grid\s*\{\s*grid-template-columns:\s*1fr/)
    assert.match(productSystemSource, /\.product-catalog-pagination button\s*\{[\s\S]*min-width:\s*44px[\s\S]*min-height:\s*44px/)
    assert.match(
      globalStyleSource,
      /\.internal-page--products \.product-scenario-nav\s*\{[^}]*display:\s*none/,
    )
    assert.doesNotMatch(globalStyleSource, /\.internal-page--products \.product-scenario-nav\s*\{[^}]*overflow-x:\s*auto/)
  })
})
