import { reactive } from 'vue'
import { loadSiteContent } from '../data/cmsContent.js'
import { defaultSiteContent } from '../data/siteContent.js'

const siteContentState = reactive({
  content: defaultSiteContent,
  loading: false,
  ready: false,
  error: null,
  source: 'fallback',
})

let loadStarted = false

function normaliseError(error) {
  return error instanceof Error ? error : new Error(String(error))
}

export function useSiteContent() {
  if (loadStarted) return siteContentState

  loadStarted = true
  siteContentState.loading = true

  Promise.resolve()
    .then(() => loadSiteContent())
    .then((result) => {
      siteContentState.content = result.content
      siteContentState.source = result.source
      siteContentState.error = result.error
    })
    .catch((error) => {
      siteContentState.content = defaultSiteContent
      siteContentState.source = 'fallback'
      siteContentState.error = normaliseError(error)
    })
    .finally(() => {
      siteContentState.loading = false
      siteContentState.ready = true
    })

  return siteContentState
}
