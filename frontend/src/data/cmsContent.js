import { defaultSiteContent } from './siteContent.js'

const contentTypes = {
  companyProfile: 'object',
  productCatalog: 'array',
  applicationScenarios: 'array',
  productCategories: 'array',
  honors: 'array',
  pageSections: 'object',
}

let siteContentPromise = null

function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function createFallbackContent() {
  return {
    companyProfile: {
      ...defaultSiteContent.companyProfile,
      highlights: [...(defaultSiteContent.companyProfile.highlights || [])],
    },
    productCatalog: [...defaultSiteContent.productCatalog],
    applicationScenarios: [...defaultSiteContent.applicationScenarios],
    productCategories: [...defaultSiteContent.productCategories],
    honors: [...defaultSiteContent.honors],
    pageSections: {
      ...defaultSiteContent.pageSections,
      about: { ...defaultSiteContent.pageSections.about },
      market: { ...defaultSiteContent.pageSections.market },
      contact: { ...defaultSiteContent.pageSections.contact },
    },
  }
}

function validateCmsPayload(payload) {
  if (!isRecord(payload)) throw new Error('CMS payload must be an object')
  if (payload.schemaVersion !== 1) throw new Error('Unsupported CMS schemaVersion')

  for (const [key, type] of Object.entries(contentTypes)) {
    const value = payload[key]
    const valid = type === 'array' ? Array.isArray(value) : isRecord(value)
    if (!valid) throw new Error(`Invalid CMS content structure: ${key}`)
  }
}

function mapCmsContent(payload) {
  return {
    companyProfile: payload.companyProfile,
    productCatalog: payload.productCatalog,
    applicationScenarios: payload.applicationScenarios,
    productCategories: payload.productCategories,
    honors: payload.honors,
    pageSections: payload.pageSections,
  }
}

function toError(error) {
  return error instanceof Error ? error : new Error(String(error))
}

function isSuccessfulResponse(response) {
  if (response?.ok !== true) return false
  const status = Number(response.status)
  return !Number.isFinite(status) || (status >= 200 && status < 300)
}

async function requestSiteContent(fetchImpl) {
  try {
    const response = await fetchImpl('/api/site-content/', { credentials: 'same-origin' })
    if (!isSuccessfulResponse(response)) {
      throw new Error(`CMS request failed: ${response?.status ?? 'unknown'}`)
    }

    const payload = await response.json()
    validateCmsPayload(payload)
    return {
      source: 'cms',
      content: mapCmsContent(payload),
      error: null,
    }
  } catch (error) {
    return {
      source: 'fallback',
      content: createFallbackContent(),
      error: toError(error),
    }
  }
}

export function loadSiteContent(fetchImpl = fetch) {
  if (!siteContentPromise) siteContentPromise = requestSiteContent(fetchImpl)
  return siteContentPromise
}

// Test-only cache reset; production callers should use the singleton loader.
export function resetSiteContentCache() {
  siteContentPromise = null
}
