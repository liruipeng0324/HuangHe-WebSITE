import { after, beforeEach, describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { isReactive } from 'vue'
import { useSiteContent } from '../composables/useSiteContent.js'
import {
  applicationScenarios,
  companyProfile,
  defaultSiteContent,
  honorItems,
  partners,
  productCatalog,
} from './siteContent.js'
import { loadSiteContent, resetSiteContentCache } from './cmsContent.js'

const contentKeys = [
  'companyProfile',
  'productCatalog',
  'applicationScenarios',
  'productCategories',
  'honors',
  'technicalAchievements',
  'pageSections',
  'homepageScreens',
  'partners',
]

function createPayload(overrides = {}) {
  return {
    schemaVersion: 1,
    updatedAt: '2026-08-11T06:00:00+00:00',
    companyProfile: { name: '后台公司', highlights: ['后台亮点'] },
    productCatalog: [{ key: 'cms-product', title: '后台产品', scenarioKeys: [], categoryKeys: [] }],
    applicationScenarios: [{ key: 'cms-scenario', title: '后台场景', relatedProductKeys: [] }],
    productCategories: [{ key: 'cms-category', title: '后台分类', productKeys: [] }],
    honors: [{ key: 'cms-honor', title: '后台荣誉' }],
    technicalAchievements: [{
      key: 'cms-technical',
      title: '后台技术成果',
      category: '企业标准',
      description: '后台说明',
      image: '/media/technology/cms.png',
      ratio: 0.707,
    }],
    pageSections: { about: {}, market: {}, contact: {} },
    homepageScreens: [
      {
        key: 'about',
        title: '关于我们',
        isVisible: true,
        backgroundImage: '/media/homepage/about.png',
        desktopHeightVh: 100,
        mobileHeightVh: 100,
        containerMode: 'frame',
        sortOrder: 10,
      },
    ],
    partners: [{
      key: 'cms-partner',
      name: '后台合作企业',
      description: '合作伙伴说明',
      image: '/media/partners/cms.png',
      imageMeta: null,
    }],
    ...overrides,
  }
}

function createResponse(payload, overrides = {}) {
  return {
    ok: true,
    status: 200,
    json: async () => payload,
    ...overrides,
  }
}

beforeEach(() => {
  resetSiteContentCache()
})

describe('CMS site content loader', () => {
  it('maps valid CMS content into the six consumer collections', async () => {
    const payload = createPayload()
    const result = await loadSiteContent(async () => createResponse(payload))

    assert.equal(result.source, 'cms')
    assert.equal(result.error, null)
    assert.deepEqual(Object.keys(result.content), contentKeys)
    assert.deepEqual(result.content.companyProfile, payload.companyProfile)
    assert.deepEqual(result.content.productCatalog, payload.productCatalog)
    assert.deepEqual(result.content.applicationScenarios, payload.applicationScenarios)
    assert.deepEqual(result.content.productCategories, payload.productCategories)
    assert.deepEqual(result.content.honors, payload.honors)
    assert.deepEqual(result.content.technicalAchievements, payload.technicalAchievements)
    assert.deepEqual(result.content.pageSections, payload.pageSections)
    assert.deepEqual(result.content.homepageScreens, payload.homepageScreens)
    assert.deepEqual(result.content.partners, payload.partners)
  })

  it('preserves legal CMS empty arrays instead of restoring static collections', async () => {
    const result = await loadSiteContent(async () => createResponse(createPayload({
      companyProfile: { name: '空集合公司', highlights: [] },
      productCatalog: [],
      applicationScenarios: [],
      productCategories: [],
      honors: [],
      technicalAchievements: [],
      partners: [],
    })))

    assert.equal(result.source, 'cms')
    assert.deepEqual(result.content.productCatalog, [])
    assert.deepEqual(result.content.applicationScenarios, [])
    assert.deepEqual(result.content.productCategories, [])
    assert.deepEqual(result.content.honors, [])
    assert.deepEqual(result.content.technicalAchievements, [])
    assert.deepEqual(result.content.partners, [])
    assert.notDeepEqual(result.content.productCatalog, productCatalog)
    assert.notDeepEqual(result.content.applicationScenarios, applicationScenarios)
    assert.notDeepEqual(result.content.honors, honorItems)
    assert.notDeepEqual(result.content.companyProfile, companyProfile)
  })

  it('returns the complete static content shape when a network request fails', async () => {
    const networkError = new Error('offline')
    const result = await loadSiteContent(async () => { throw networkError })

    assert.equal(result.source, 'fallback')
    assert.equal(result.error, networkError)
    assert.deepEqual(Object.keys(result.content), contentKeys)
    assert.deepEqual(result.content.productCatalog, productCatalog)
    assert.deepEqual(result.content.applicationScenarios, applicationScenarios)
    assert.deepEqual(result.content.honors, honorItems)
    assert.deepEqual(result.content.technicalAchievements, defaultSiteContent.technicalAchievements)
    assert.deepEqual(result.content.companyProfile, companyProfile)
    assert.deepEqual(result.content.productCategories, defaultSiteContent.productCategories)
    assert.deepEqual(result.content.pageSections, defaultSiteContent.pageSections)
    assert.deepEqual(result.content.homepageScreens, defaultSiteContent.homepageScreens)
    assert.deepEqual(result.content.partners, partners)
  })

  it('returns the complete static content shape for a non-2xx response', async () => {
    const result = await loadSiteContent(async () => createResponse(null, { ok: false, status: 503 }))

    assert.equal(result.source, 'fallback')
    assert.ok(result.error instanceof Error)
    assert.deepEqual(Object.keys(result.content), contentKeys)
    assert.deepEqual(result.content.productCatalog, productCatalog)
  })

  it('falls back when the CMS JSON is invalid', async () => {
    const error = new SyntaxError('invalid JSON')
    const result = await loadSiteContent(async () => ({
      ok: true,
      status: 200,
      json: async () => { throw error },
    }))

    assert.equal(result.source, 'fallback')
    assert.equal(result.error, error)
    assert.deepEqual(result.content.productCatalog, productCatalog)
  })

  it('falls back when the schema version is unsupported', async () => {
    const result = await loadSiteContent(async () => createResponse(createPayload({ schemaVersion: 2 })))

    assert.equal(result.source, 'fallback')
    assert.ok(result.error instanceof Error)
    assert.match(result.error.message, /schemaVersion/)
    assert.deepEqual(result.content.companyProfile, companyProfile)
  })

  it('falls back when a required collection has the wrong structure', async () => {
    const result = await loadSiteContent(async () => createResponse(createPayload({
      productCatalog: {},
    })))

    assert.equal(result.source, 'fallback')
    assert.ok(result.error instanceof Error)
    assert.deepEqual(result.content.productCatalog, productCatalog)
  })

  it('falls back when a required top-level field is missing', async () => {
    const payload = createPayload()
    delete payload.pageSections
    const result = await loadSiteContent(async () => createResponse(payload))

    assert.equal(result.source, 'fallback')
    assert.ok(result.error instanceof Error)
    assert.deepEqual(result.content.pageSections, { about: {}, market: {}, contact: {} })
  })

  it('keeps the default homepage screen configuration for legacy CMS payloads', async () => {
    const payload = createPayload()
    delete payload.homepageScreens
    const result = await loadSiteContent(async () => createResponse(payload))

    assert.equal(result.source, 'cms')
    assert.deepEqual(result.content.homepageScreens, defaultSiteContent.homepageScreens)
  })

  it('keeps static technology achievements for legacy CMS payloads without the new field', async () => {
    const payload = createPayload()
    delete payload.technicalAchievements

    const result = await loadSiteContent(async () => createResponse(payload))

    assert.equal(result.source, 'cms')
    assert.deepEqual(result.content.technicalAchievements, defaultSiteContent.technicalAchievements)
  })

  it('shares one request promise across concurrent and repeated calls', async () => {
    let requestCount = 0
    let resolveResponse
    const fetchPromise = new Promise((resolve) => { resolveResponse = resolve })
    const fetchImpl = async () => {
      requestCount += 1
      return fetchPromise
    }

    const firstPromise = loadSiteContent(fetchImpl)
    const secondPromise = loadSiteContent(fetchImpl)
    assert.strictEqual(firstPromise, secondPromise)
    assert.equal(requestCount, 1)

    resolveResponse(createResponse(createPayload()))
    const [firstResult, secondResult] = await Promise.all([firstPromise, secondPromise])
    assert.strictEqual(firstResult, secondResult)

    const thirdPromise = loadSiteContent(fetchImpl)
    assert.strictEqual(thirdPromise, firstPromise)
    assert.equal(requestCount, 1)
  })

  it('resetSiteContentCache starts a fresh request for isolated tests', async () => {
    let firstRequestCount = 0
    let secondRequestCount = 0
    await loadSiteContent(async () => {
      firstRequestCount += 1
      return createResponse(createPayload({ companyProfile: { name: '第一次', highlights: [] } }))
    })

    resetSiteContentCache()
    const result = await loadSiteContent(async () => {
      secondRequestCount += 1
      return createResponse(createPayload({ companyProfile: { name: '第二次', highlights: [] } }))
    })

    assert.equal(firstRequestCount, 1)
    assert.equal(secondRequestCount, 1)
    assert.equal(result.content.companyProfile.name, '第二次')
  })
})

describe('useSiteContent', () => {
  const originalFetch = globalThis.fetch

  after(() => {
    globalThis.fetch = originalFetch
  })

  it('exposes one reactive state and starts one default-fetch load', async () => {
    let requestCount = 0
    globalThis.fetch = async () => {
      requestCount += 1
      return createResponse(createPayload({ companyProfile: { name: '响应式公司', highlights: [] } }))
    }
    resetSiteContentCache()

    const firstState = useSiteContent()
    const secondState = useSiteContent()

    assert.strictEqual(firstState, secondState)
    assert.equal(isReactive(firstState), true)
    assert.equal(firstState.loading, true)
    assert.equal(firstState.ready, false)

    await new Promise((resolve) => setTimeout(resolve, 0))

    assert.equal(requestCount, 1)
    assert.equal(firstState.loading, false)
    assert.equal(firstState.ready, true)
    assert.equal(firstState.source, 'cms')
    assert.equal(firstState.error, null)
    assert.equal(firstState.content.companyProfile.name, '响应式公司')
  })
})
