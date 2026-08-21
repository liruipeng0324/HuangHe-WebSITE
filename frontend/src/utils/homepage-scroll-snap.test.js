import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import {
  findNearestHomepageScreen,
  isHomepageHeroViewport,
  shouldSnapHomepage,
} from './homepage-scroll-snap.js'

function fakeElement(top, key) {
  return {
    dataset: { key },
    getBoundingClientRect: () => ({ top }),
  }
}

describe('homepage scroll snap helpers', () => {
  it('selects the content screen nearest to the viewport top', () => {
    const nearest = findNearestHomepageScreen([
      fakeElement(-460, 'about'),
      fakeElement(180, 'application-scenarios'),
      fakeElement(820, 'market-network'),
    ])

    assert.equal(nearest.dataset.key, 'application-scenarios')
  })

  it('recognizes when the viewport is still inside Hero', () => {
    assert.equal(isHomepageHeroViewport({
      getBoundingClientRect: () => ({ top: -120, bottom: 420 }),
    }), true)
    assert.equal(isHomepageHeroViewport({
      getBoundingClientRect: () => ({ top: -920, bottom: -10 }),
    }), false)
  })

  it('only permits the scheduler on desktop homepage content screens', () => {
    assert.equal(shouldSnapHomepage({ isHome: true, innerWidth: 1280, homepageSnapInFlight: false }), true)
    assert.equal(shouldSnapHomepage({ isHome: true, innerWidth: 900, homepageSnapInFlight: false }), false)
    assert.equal(shouldSnapHomepage({ isHome: false, innerWidth: 1280, homepageSnapInFlight: false }), false)
    assert.equal(shouldSnapHomepage({ isHome: true, innerWidth: 1280, homepageSnapInFlight: true }), false)
  })
})
