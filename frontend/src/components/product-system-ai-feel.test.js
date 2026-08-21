import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import path from 'node:path'

const componentsRoot = import.meta.dirname
const productSystemSource = readFileSync(path.join(componentsRoot, 'ProductSystem.vue'), 'utf8')
const siteContentSource = readFileSync(path.join(componentsRoot, '..', 'data', 'siteContent.js'), 'utf8')

describe('PC product center intelligent selection presentation', () => {
  it('keeps product cards lean and routes full technical content to the drawer', () => {
    assert.match(productSystemSource, /class="product-catalog-card"/)
    assert.match(productSystemSource, /@click="openProductDetail\(product\)"/)
    assert.match(productSystemSource, /ProductDetailDrawer/)
    assert.doesNotMatch(productSystemSource, /class="product-catalog-specs"/)
    assert.doesNotMatch(productSystemSource, /class="product-catalog-feature-list"/)
    assert.doesNotMatch(productSystemSource, /class="product-catalog-selection-reason"/)
    assert.doesNotMatch(productSystemSource, /class="product-catalog-detail-wrap"/)
    assert.doesNotMatch(productSystemSource, /class="product-catalog-action"/)
    assert.doesNotMatch(productSystemSource, /查看技术参数|技术咨询/)
    assert.match(siteContentSource, /insulation:/)
    assert.match(siteContentSource, /applicableScene:/)
    assert.match(siteContentSource, /selectionReason:/)
  })

  it('derives safe semantic fallbacks when the CMS record has only the legacy fields', () => {
    assert.match(productSystemSource, /function semanticOrFallback\(/)
    assert.match(productSystemSource, /semanticOrFallback\(record\.insulation/)
    assert.match(productSystemSource, /insulationFallback\s*=\s*tags\[0\]/)
    assert.match(productSystemSource, /applicableSceneFallback\s*=\s*tags\[1\]/)
    assert.match(productSystemSource, /selectionReasonFallback\s*=\s*featureList\[0\]/)
    assert.match(productSystemSource, /specificationFallback\s*=\s*record\.voltage/)
    assert.match(productSystemSource, /insulationLabel/)
    assert.match(productSystemSource, /产品标签/)
    assert.match(productSystemSource, /应用标签/)
    assert.match(productSystemSource, /选型参考/)
  })

  it('uses a stable line-icon data hook and keeps the PC enhancement scoped above mobile', () => {
    assert.match(productSystemSource, /product-scenario-nav-icon-svg/)
    assert.match(productSystemSource, /@media \(min-width:\s*901px\)/)
    assert.match(productSystemSource, /@media \(max-width:\s*900px\)/)
  })
})
