import { newsItems } from './siteContent.js'

export function normaliseNewsItem(item) {
  if (!item || typeof item !== 'object' || item.id === undefined || item.id === null) return null
  const title = String(item.title || '').trim()
  if (!title) return null
  return {
    id: item.id,
    date: String(item.date || item.publishedAt || '').slice(0, 10),
    tag: String(item.tag || '新闻资讯'),
    title,
    summary: String(item.summary || ''),
    image: typeof item.image === 'string' ? item.image : '',
    content: typeof item.content === 'string' ? item.content : '',
    author: String(item.author || ''),
    publishedAt: item.publishedAt || item.date || '',
    isFeatured: Boolean(item.isFeatured),
  }
}

export function normaliseNewsItems(items) {
  return Array.isArray(items) ? items.map(normaliseNewsItem).filter(Boolean) : []
}

export function getFallbackNewsItems() {
  return newsItems.slice()
}

export async function fetchNewsList({ signal, fetchImpl = fetch } = {}) {
  const response = await fetchImpl('/api/news/', { credentials: 'same-origin', signal })
  if (!response.ok) throw new Error(`News list request failed: ${response.status}`)

  const result = await response.json()
  const apiItems = normaliseNewsItems(result?.items)
  return apiItems.length > 0 ? apiItems : getFallbackNewsItems()
}
