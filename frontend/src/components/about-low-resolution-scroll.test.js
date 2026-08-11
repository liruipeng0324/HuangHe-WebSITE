import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import path from 'node:path'

const root = path.resolve(import.meta.dirname, '..')
const appSource = readFileSync(path.join(root, 'App.vue'), 'utf8')

function extractFunction(source, name) {
  const signature = `function ${name}(event)`
  const match = source.match(new RegExp(`${signature.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*\\{[\\s\\S]*?\\r?\\n\\}`))
  assert.ok(match, `could not find ${signature}`)
  return match[0]
}

const handleBranchWheelSource = extractFunction(appSource, 'handleBranchWheel')

function createHarness({ scrollY, innerHeight = 600 }) {
  const calls = {
    prevented: 0,
    scrolledIntoView: [],
    windowScrollTo: [],
  }

  const windowState = {
    scrollY,
    innerHeight,
    setTimeout: () => 1,
    clearTimeout: () => {},
    scrollTo(options) {
      calls.windowScrollTo.push(options)
    },
  }

  const slides = createSlides(windowState, calls)

  const documentState = {
    documentElement: { scrollHeight: 10000 },
  }

  const factory = new Function('slides', 'window', 'document', `
    const isHome = false
    let branchWheelLocked = false
    let branchWheelTimer = null
    function getBranchSlides() {
      return slides
    }
    ${handleBranchWheelSource}
    return { handleBranchWheel }
  `)

  const { handleBranchWheel } = factory(slides, windowState, documentState)

  return {
    calls,
    handle(deltaY) {
      handleBranchWheel({
        deltaY,
        preventDefault() {
          calls.prevented += 1
        },
      })
    },
  }
}

function createSlide({ top, height, windowState, calls }) {
  return {
    offsetHeight: height,
    getBoundingClientRect() {
      return {
        top: top - windowState.scrollY,
        bottom: top + height - windowState.scrollY,
      }
    },
    scrollIntoView(options) {
      calls.scrolledIntoView.push(options)
    },
  }
}

function createSlides(windowState, calls) {
  return [
    createSlide({ top: 0, height: 600, windowState, calls }),
    createSlide({ top: 600, height: 787, windowState, calls }),
    createSlide({ top: 1387, height: 902, windowState, calls }),
  ]
}

describe('about low-resolution branch scrolling', () => {
  it('keeps native downward scrolling while the tall current slide has content below the viewport', () => {
    const scrollY = 650
    const harness = createHarness({ scrollY })

    harness.handle(280)

    assert.equal(harness.calls.prevented, 0)
    assert.deepEqual(harness.calls.scrolledIntoView, [])
    assert.deepEqual(harness.calls.windowScrollTo, [])
  })

  it('keeps native upward scrolling while the tall current slide has content above the viewport', () => {
    const scrollY = 850
    const harness = createHarness({ scrollY })

    harness.handle(-280)

    assert.equal(harness.calls.prevented, 0)
    assert.deepEqual(harness.calls.scrolledIntoView, [])
    assert.deepEqual(harness.calls.windowScrollTo, [])
  })

  it('keeps the existing next-slide transition at the current slide bottom', () => {
    const scrollY = 787
    const harness = createHarness({ scrollY })

    harness.handle(280)

    assert.equal(harness.calls.prevented, 1)
    assert.deepEqual(harness.calls.scrolledIntoView, [{ behavior: 'smooth', block: 'start' }])
    assert.deepEqual(harness.calls.windowScrollTo, [])
  })

  it('keeps the existing previous-slide transition at the current slide top', () => {
    const scrollY = 600
    const harness = createHarness({ scrollY })

    harness.handle(-280)

    assert.equal(harness.calls.prevented, 1)
    assert.deepEqual(harness.calls.scrolledIntoView, [])
    assert.deepEqual(harness.calls.windowScrollTo, [{ top: 0, left: 0, behavior: 'smooth' }])
  })
})
