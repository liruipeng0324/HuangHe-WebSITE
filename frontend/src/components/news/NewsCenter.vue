<script setup>
import { computed } from 'vue'

const fallbackImage = '/cable-assets/power-grid.jpg'

const props = defineProps({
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

const featuredItem = computed(() => props.items.find((item) => item.isFeatured) || props.items[0] || null)
const latestItems = computed(() => props.items.filter((item) => item.id !== featuredItem.value?.id))

const emit = defineEmits(['retry'])

function formatNewsDate(value) {
  if (!value) return '日期待定'
  return String(value).slice(0, 10).replaceAll('-', '.')
}

function formatShortNewsDate(value) {
  const normalized = String(value || '').slice(0, 10)
  const match = normalized.match(/^\d{4}-(\d{2}-\d{2})$/)
  return match ? match[1].replace('-', '.') : formatNewsDate(value)
}

function handleImageError(event) {
  if (event.target.dataset.fallbackApplied) return
  event.target.dataset.fallbackApplied = 'true'
  event.target.src = fallbackImage
}
</script>

<template>
  <section class="news-archive-content" aria-labelledby="news-archive-title">
    <div class="news-archive-heading">
      <div>
        <p class="kicker">NEWS CENTER</p>
        <h2 id="news-archive-title">公司新闻</h2>
      </div>
      <span v-if="items.length" class="news-archive-count">{{ items.length }} 条已发布内容</span>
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
      <template v-if="featuredItem">
        <article class="news-archive-featured">
          <div class="news-archive-featured-media">
            <img
              :src="featuredItem.image || fallbackImage"
              :alt="featuredItem.title"
              loading="eager"
              @error="handleImageError"
            />
          </div>
          <div class="news-archive-featured-copy">
            <div class="news-archive-meta">
              <time :datetime="featuredItem.date || undefined">{{ formatNewsDate(featuredItem.date) }}</time>
              <span class="news-archive-tag">{{ featuredItem.tag || '新闻资讯' }}</span>
            </div>
            <h2>{{ featuredItem.title }}</h2>
            <p v-if="featuredItem.summary">{{ featuredItem.summary }}</p>
            <a :href="`/news/${featuredItem.id}/`">
              查看详情 <span aria-hidden="true">→</span>
            </a>
          </div>
        </article>

        <div v-if="latestItems.length" class="news-archive-timeline" aria-label="最新资讯">
          <div class="news-archive-subheading">
            <h3>最新资讯</h3>
            <span>RECENT</span>
          </div>
          <a
            v-for="item in latestItems"
            :key="item.id"
            class="news-archive-timeline-item"
            :href="`/news/${item.id}/`"
          >
            <time :datetime="item.date || undefined">
              <span class="news-archive-date-long">{{ formatNewsDate(item.date) }}</span>
              <span class="news-archive-date-short">{{ formatShortNewsDate(item.date) }}</span>
            </time>
            <div class="news-archive-timeline-copy">
              <span class="news-archive-tag">{{ item.tag || '新闻资讯' }}</span>
              <h3>{{ item.title }}</h3>
              <p v-if="item.summary">{{ item.summary }}</p>
            </div>
            <span class="news-archive-arrow" aria-hidden="true">→</span>
          </a>
        </div>
      </template>

      <div v-else class="news-empty-state news-archive-empty">
        <p class="kicker">EMPTY STATE</p>
        <h2>暂无新闻内容</h2>
        <p>已确认的新闻发布后会显示在这里。</p>
      </div>
    </div>
  </section>
</template>
