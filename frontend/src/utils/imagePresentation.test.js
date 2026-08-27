import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

import { applyNaturalImageRatio, getImageFit, getImageRatio } from './imagePresentation.js'

describe('CMS image presentation helpers', () => {
  it('prefers backend image metadata and falls back to the legacy ratio', () => {
    assert.equal(getImageRatio({ imageMeta: { ratio: 1.5 }, ratio: 0.7 }), 1.5)
    assert.equal(getImageRatio({ ratio: 0.7 }), 0.7)
    assert.equal(getImageRatio({}, 1.2), 1.2)
  })

  it('uses contain for content documents and cover only for full-bleed backgrounds', () => {
    assert.equal(getImageFit('document'), 'contain')
    assert.equal(getImageFit('product'), 'contain')
    assert.equal(getImageFit('background'), 'cover')
  })

  it('reads a real image ratio for legacy records without API metadata', () => {
    assert.equal(
      applyNaturalImageRatio({ currentTarget: { naturalWidth: 1200, naturalHeight: 800 } }, 1),
      1.5,
    )
    assert.equal(applyNaturalImageRatio({ currentTarget: { naturalWidth: 0, naturalHeight: 0 } }, 1.2), 1.2)
  })
})
