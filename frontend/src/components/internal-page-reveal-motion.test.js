import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import path from 'node:path'

const srcRoot = path.resolve(import.meta.dirname, '..')
const internalPage = readFileSync(path.join(srcRoot, 'InternalPage.vue'), 'utf8')
const productSystem = readFileSync(path.join(srcRoot, 'components', 'ProductSystem.vue'), 'utf8')

describe('internal page reveal motion', () => {
  it('initializes a scoped scroll reveal for the current internal routes', () => {
    assert.match(internalPage, /function setupInternalPageReveal\(scope\)/)
    assert.match(internalPage, /setupInternalPageReveal\(scope\)/)
    assert.doesNotMatch(
      internalPage,
      /if \(key === 'about' \|\| key === 'products' \|\| key === 'market' \|\| key === 'honors' \|\| key === 'contact'\) return/,
    )
    assert.match(internalPage, /start = 'top 82%'/)
    assert.match(internalPage, /scrollTrigger:\s*\{[\s\S]*trigger,[\s\S]*start,[\s\S]*once: true/)
    assert.match(internalPage, /prefersReducedMotion\(\)/)
  })

  it('covers the previously static internal page sections', () => {
    for (const selector of [
      'product-catalog-card',
      'market-partner-wall-heading',
      'market-project-featured',
      'news-archive-featured',
      'news-detail-body',
      'contact-method-card',
      'contact-message-form',
    ]) {
      const source = selector === 'product-catalog-card' ? productSystem : internalPage
      assert.match(source, new RegExp(selector), `Expected reveal coverage for .${selector}`)
    }
  })

  it('keeps product catalog reveal ownership inside ProductSystem', () => {
    assert.match(productSystem, /ref="rootEl"[^>]*class="product-center[^>]*product-system/)
    assert.match(productSystem, /createGsapContext\(rootEl\.value/)
    assert.match(productSystem, /reveal\('\.product-catalog-card'/)
    assert.match(productSystem, /onBeforeUnmount\(\(\) => \{[\s\S]*ctx\?\.revert\(\)/)
  })

  it('does not make the shared reveal own the protected application or map motion', () => {
    const setup = internalPage.match(/function setupInternalPageReveal\(scope\)[\s\S]*?(?=\n\nonMounted)/)?.[0] || ''
    assert.doesNotMatch(setup, /application-scenarios/)
    assert.doesNotMatch(setup, /market-network/)
  })
})
