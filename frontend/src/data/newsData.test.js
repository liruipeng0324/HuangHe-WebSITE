import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { newsItems } from './siteContent.js'
import {
  fetchNewsList,
  getFallbackNewsItems,
  normaliseNewsItem,
} from './newsData.js'

describe('shared news data', () => {
  it('normalises backend fields into the archive shape', () => {
    assert.deepEqual(normaliseNewsItem({
      id: 8,
      publishedAt: '2026-08-01T03:00:00Z',
      title: '  新标题  ',
      tag: '',
      summary: null,
    }), {
      id: 8,
      date: '2026-08-01',
      tag: '新闻资讯',
      title: '新标题',
      summary: '',
      image: '',
      content: '',
      author: '',
      publishedAt: '2026-08-01T03:00:00Z',
      isFeatured: false,
    })
  })

  it('prefers a non-empty API list', async () => {
    const items = await fetchNewsList({
      fetchImpl: async () => ({
        ok: true,
        json: async () => ({ items: [{ id: 9, date: '2026-08-02', title: '接口新闻' }] }),
      }),
    })

    assert.equal(items.length, 1)
    assert.equal(items[0].id, 9)
    assert.equal(items[0].title, '接口新闻')
  })

  it('falls back to confirmed local news when the API list is empty', async () => {
    const items = await fetchNewsList({
      fetchImpl: async () => ({ ok: true, json: async () => ({ items: [] }) }),
    })

    assert.deepEqual(items, getFallbackNewsItems())
    assert.deepEqual(items, newsItems)
  })
})
