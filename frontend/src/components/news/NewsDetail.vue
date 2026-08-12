<script setup>
import { computed } from 'vue'

const fallbackImage = '/cable-assets/power-grid.jpg'

const props = defineProps({
  article: {
    type: Object,
    default: null,
  },
  loading: {
    type: Boolean,
    default: false,
  },
  notFound: {
    type: Boolean,
    default: false,
  },
  status: {
    type: Object,
    default: () => ({ phase: 'idle', message: '' }),
  },
  previous: {
    type: Object,
    default: null,
  },
  next: {
    type: Object,
    default: null,
  },
})

const emit = defineEmits(['retry'])

const contentParagraphs = computed(() => {
  const content = String(props.article?.content || '')
  return content.split(/\r?\n\r?\n|\r?\n/).map((paragraph) => paragraph.trim()).filter(Boolean)
})

function formatNewsDate(value) {
  if (!value) return '日期待定'
  return String(value).slice(0, 10).replaceAll('-', '.')
}

function newsHref(item) {
  return item ? `/news/${item.id}/` : '/news/'
}

function handleImageError(event) {
  if (event.target.dataset.fallbackApplied) return
  event.target.dataset.fallbackApplied = 'true'
  event.target.src = fallbackImage
}
</script>

<template>
  <article
    class="news-detail-view"
    :aria-labelledby="article || notFound ? 'news-detail-title' : undefined"
  >
    <div v-if="loading && !article && !notFound" class="news-detail-state" role="status" aria-live="polite">
      正在读取新闻内容…
    </div>

    <div v-else-if="notFound || !article" class="news-detail-state news-detail-state--empty" role="status">
      <p class="kicker">NEWS NOT FOUND</p>
      <h1 id="news-detail-title">找不到这条新闻</h1>
      <p>这条新闻可能已经下线，或链接中的编号不正确。</p>
      <a class="news-detail-back button-fill" href="/news/">返回新闻中心</a>
    </div>

    <template v-else>
      <header class="news-detail-header">
        <a class="news-detail-back" href="/news/">← 返回新闻中心</a>
        <div class="news-detail-meta">
          <span class="news-archive-tag">{{ article.tag || '新闻资讯' }}</span>
          <time :datetime="article.date || undefined">{{ formatNewsDate(article.date) }}</time>
        </div>
        <h1 id="news-detail-title">{{ article.title }}</h1>
        <p v-if="article.summary" class="news-detail-summary">{{ article.summary }}</p>
        <p v-if="article.author" class="news-detail-author">作者：{{ article.author }}</p>
      </header>

      <figure class="news-detail-cover">
        <img
          :src="article.image || fallbackImage"
          :alt="article.title"
          @error="handleImageError"
        />
      </figure>

      <div class="news-detail-body" aria-label="新闻正文">
        <p v-for="(paragraph, index) in contentParagraphs" :key="`${index}-${paragraph}`">{{ paragraph }}</p>
        <p v-if="!contentParagraphs.length" class="news-detail-missing-content">
          正文内容暂未提供，欢迎返回新闻中心查看其他资讯。
        </p>
      </div>

      <nav class="news-detail-navigation" aria-label="新闻文章导航">
        <a v-if="previous" :href="newsHref(previous)" class="news-detail-neighbor">
          <span>上一篇</span>
          <strong>{{ previous.title }}</strong>
        </a>
        <a v-if="next" :href="newsHref(next)" class="news-detail-neighbor news-detail-neighbor--next">
          <span>下一篇</span>
          <strong>{{ next.title }}</strong>
        </a>
        <a v-if="!previous && !next" href="/news/" class="news-detail-neighbor news-detail-neighbor--return">
          <span>继续阅读</span>
          <strong>返回新闻中心</strong>
        </a>
      </nav>
    </template>

    <div
      v-if="status.phase === 'error' && article"
      class="news-api-status news-api-status--quiet news-detail-status"
      role="status"
      aria-live="polite"
    >
      <span>{{ status.message }}</span>
      <button type="button" @click="emit('retry')">重试</button>
    </div>
  </article>
</template>
