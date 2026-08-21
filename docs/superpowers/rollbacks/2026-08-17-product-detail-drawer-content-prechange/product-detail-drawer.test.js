import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import path from 'node:path'

const componentsRoot = import.meta.dirname
const drawerSource = readFileSync(path.join(componentsRoot, 'ProductDetailDrawer.vue'), 'utf8')
const productSystemSource = readFileSync(path.join(componentsRoot, 'ProductSystem.vue'), 'utf8')
const siteContentSource = readFileSync(path.join(componentsRoot, '..', 'data', 'siteContent.js'), 'utf8')
const cmsContentSource = readFileSync(path.join(componentsRoot, '..', 'data', 'cmsContent.js'), 'utf8')

describe('product detail side drawer', () => {
  it('renders an accessible right-side dialog with overlay and close paths', () => {
    assert.match(drawerSource, /role="dialog"/)
    assert.match(drawerSource, /aria-modal="true"/)
    assert.match(drawerSource, /product-detail-drawer-overlay/)
    assert.match(drawerSource, /product-detail-drawer-panel/)
    assert.match(drawerSource, /@click\.self="closeDrawer"/)
    assert.match(drawerSource, /@keydown\.escape="closeDrawer"/)
    assert.match(drawerSource, /emit\('close'\)/)
  })

  it('does not block Escape from the focused close button inside the dialog', () => {
    assert.doesNotMatch(
      drawerSource,
      /if \(event\.target\?\.closest\?\.\('\.product-detail-drawer-overlay'\)\) return/,
    )
  })

  it('connects product cards to the selected product drawer', () => {
    assert.match(productSystemSource, /ProductDetailDrawer/)
    assert.match(productSystemSource, /selectedProduct/)
    assert.match(productSystemSource, /openProductDetail/)
    assert.match(productSystemSource, /@click="openProductDetail\(product\)"/)
    assert.match(productSystemSource, /@close="closeProductDetail"/)
  })

  it('stores concrete technical detail groups for the extracted product content', () => {
    assert.ok((siteContentSource.match(/detail:/g) || []).length >= 8)
    assert.match(siteContentSource, /productDetailFallbacks/)
    assert.match(siteContentSource, /standards:/)
    assert.match(siteContentSource, /models:/)
    assert.match(siteContentSource, /conductorRange:/)
    assert.match(siteContentSource, /coreOptions:/)
  })

  it('merges local DOCX detail when the CMS record omits technical fields', () => {
    assert.match(cmsContentSource, /productDetailFallbacks/)
    assert.match(cmsContentSource, /localDetail/)
    assert.match(cmsContentSource, /const detail = \{ \.\.\.localDetail/)
  })

  it('keeps the drawer desktop-first while defining a near-full-width mobile boundary', () => {
    assert.match(drawerSource, /@media \(min-width:\s*901px\)/)
    assert.match(drawerSource, /@media \(max-width:\s*900px\)/)
    assert.match(drawerSource, /width:\s*min\(50vw,\s*760px\)/)
    assert.match(drawerSource, /width:\s*calc\(100vw - 16px\)/)
  })
})
