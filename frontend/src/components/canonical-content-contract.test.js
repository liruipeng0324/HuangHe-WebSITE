import { describe, it } from 'node:test'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'

const srcRoot = path.resolve(import.meta.dirname, '..')
const internalPageSource = readFileSync(path.join(srcRoot, 'InternalPage.vue'), 'utf8')
const siteContentSource = readFileSync(path.join(srcRoot, 'data', 'siteContent.js'), 'utf8')

describe('canonical content contract', () => {
  it('keeps the verified contact email as the internal-page fallback and shared content value', () => {
    assert.match(internalPageSource, /value:\s*['"]1084697549@qq\.com['"]/, 'InternalPage must expose the verified fallback email')
    assert.match(siteContentSource, /email:\s*['"]1084697549@qq\.com['"]/, 'siteContent must expose the verified email')
  })
})
