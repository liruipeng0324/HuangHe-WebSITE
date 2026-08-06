import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { resolveSamePageAnchor } from './navigation-anchor.js'

describe('resolveSamePageAnchor', () => {
  it('returns the hash for an anchor on the current page', () => {
    assert.equal(
      resolveSamePageAnchor('/about/#capacity', 'http://localhost:8001/about/'),
      '#capacity',
    )
  })

  it('does not treat another page anchor as a same-page anchor', () => {
    assert.equal(
      resolveSamePageAnchor('/market/#network', 'http://localhost:8001/about/'),
      '',
    )
  })

  it('ignores links without a hash', () => {
    assert.equal(
      resolveSamePageAnchor('/about/', 'http://localhost:8001/about/'),
      '',
    )
  })

  it('treats trailing-slash variants of the same route as the same page', () => {
    assert.equal(
      resolveSamePageAnchor('/about/#capacity', 'http://localhost:8001/about'),
      '#capacity',
    )
  })
})
