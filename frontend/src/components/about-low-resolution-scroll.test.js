import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import path from 'node:path'

const root = path.resolve(import.meta.dirname, '..')
const appSource = readFileSync(path.join(root, 'App.vue'), 'utf8')

describe('about low-resolution branch scrolling', () => {
  it('does not install a branch wheel interceptor', () => {
    assert.doesNotMatch(appSource, /handleBranchWheel/)
    assert.doesNotMatch(appSource, /scrollIntoView\(\{ behavior: 'smooth', block: 'start' \}\)/)
    assert.doesNotMatch(appSource, /addEventListener\(['"]wheel['"]/)
  })
})
