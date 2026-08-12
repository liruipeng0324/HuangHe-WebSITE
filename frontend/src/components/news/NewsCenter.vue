<script setup>
const fallbackImage = '/cable-assets/power-grid.jpg'

defineProps({
  items: {
    type: Array,
    default: () => [],
  },
  loading: {
    type: Boolean,
    default: false,
  },
  status: {
    type: Object,
    default: () => ({ phase: 'idle', message: '' }),
  },
})

const emit = defineEmits(['retry'])

function formatNewsDate(value) {
  if (!value) return '日期待定'
  return String(value).slice(0, 10).replaceAll('-', '.')
}

function handleImageError(event) {
  if (event.target.dataset.fallbackApplied) return
  event.target.dataset.fallbackApplied = 'true'
  event.target.src = fallbackImage
}
</script>

<template>
  <section class="news-archive-content" aria-labelledby="news-archive-title">
    <div class="news-archive-tabs" role="tablist" aria-label="新闻分类">
      <button id="news-archive-title" class="is-active" type="button" role="tab" aria-selected="true">
        <span aria-hidden="true">●</span> 公司新闻
      </button>
    </div>

    <div
      v-if="status.phase === 'error'"
      class="news-api-status news-api-status--quiet"
      role="status"
      aria-live="polite"
    >
      <span>{{ status.message }}</span>
      <button type="button" @click="emit('retry')">重试</button>
    </div>

    <div v-if="loading && !items.length" class="news-loading-state" role="status" aria-live="polite">
      正在读取新闻内容…
    </div>

    <div v-else class="news-archive-list">
      <article
        v-for="item in items"
        :key="item.id"
        class="news-archive-card"
      >
        <div class="news-archive-copy">
          <time :datetime="item.date || undefined">{{ formatNewsDate(item.date) }}</time>
          <p class="news-archive-tag">{{ item.tag || '新闻资讯' }}</p>
          <h2>{{ item.title }}</h2>
          <p>{{ item.summary || '暂无摘要。' }}</p>
          <a :href="`/news/${item.id}/`">
            查看详情入口 <span aria-hidden="true">→</span>
          </a>
        </div>
        <div class="news-archive-media">
          <img
            :src="item.image || fallbackImage"
            :alt="item.title"
            loading="lazy"
            @error="handleImageError"
          />
        </div>
      </article>

      <div v-if="!items.length" class="news-empty-state news-archive-empty">
        <p class="kicker">EMPTY STATE</p>
        <h2>暂无更多已确认资讯</h2>
        <p>
          当缺少已确认内容时，页面明确给出空状态，而不是补写未经核实的新闻条目。
        </p>
      </div>
    </div>
  </section>
</template>
