import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, it } from 'node:test'

const stylePath = path.resolve(import.meta.dirname, '..', 'style.css')
const styleSource = readFileSync(stylePath, 'utf8').replaceAll('\r\n', '\n')

describe('homepage about mobile layout', () => {
  it('lets the About section grow with its image instead of clipping into the next screen', () => {
    const marker = '/* Mobile about flow guard */'
    const markerIndex = styleSource.lastIndexOf(marker)
    assert.notEqual(markerIndex, -1, 'missing the authoritative mobile about flow guard')

    const mobileRule = styleSource.slice(markerIndex)
    assert.match(mobileRule, /@media \(max-width:\s*900px\)/)
    assert.match(mobileRule, /\.home-main\s*>\s*\.about-section\s*\{[\s\S]*height:\s*auto;/)
    assert.match(mobileRule, /\.home-main\s*>\s*\.about-section\s*\{[\s\S]*min-height:\s*0;/)
    assert.match(mobileRule, /\.home-main\s*>\s*\.about-section\s*\{[\s\S]*overflow:\s*visible;/)
  })
})
