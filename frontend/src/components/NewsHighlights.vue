<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { createGsapContext, gsap, prefersReducedMotion } from '../animations/gsap.js'
import { fetchNewsList, getFallbackNewsItems } from '../data/newsData.js'

const root = ref(null)
const fallbackImage = '/cable-assets/power-grid.jpg'
const isActive = ref(false)
const items = ref(getFallbackNewsItems())
const featuredItem = computed(() => items.value.find((item) => item.isFeatured) || items.value[0] || null)
const latestItems = computed(() => items.value.filter((item) => item.id !== featuredItem.value?.id))
const newsLoading = ref(false)
let ctx
let observer
let timeline
let newsAbortController

async function loadNewsHighlights() {
  newsAbortController?.abort()
  const controller = new AbortController()
  newsAbortController = controller
  newsLoading.value = true
  try {
    items.value = await fetchNewsList({ signal: controller.signal })
  } catch (error) {
    if (error?.name !== 'AbortError') items.value = getFallbackNewsItems()
  } finally {
    newsLoading.value = false
    if (newsAbortController === controller) newsAbortController = null
  }
}

function handleNewsImageError(event) {
  if (event.target.dataset.fallbackApplied) return
  event.target.dataset.fallbackApplied = 'true'
  event.target.src = fallbackImage
}

onMounted(() => {
  if (prefersReducedMotion()) {
    isActive.value = true
  } else {
    ctx = createGsapContext(root.value, () => {
      timeline = gsap.timeline({ paused: true, defaults: { ease: 'power3.out' } })
        .fromTo('.news-screen5-heading', { autoAlpha: 0, x: -16 }, { autoAlpha: 1, x: 0, duration: 0.4 })
        .fromTo('.news-desk-lead, .news-desk-timeline', { autoAlpha: 0, y: 20 }, { autoAlpha: 1, y: 0, duration: 0.42, stagger: 0.08 }, '-=0.16')
        .fromTo('.news-desk-event-row', { autoAlpha: 0, y: 16 }, { autoAlpha: 1, y: 0, duration: 0.42, stagger: 0.08 }, '-=0.12')
    })
    observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        isActive.value = true
        timeline?.restart()
      } else {
        isActive.value = false
        timeline?.pause(0)
      }
    }, { threshold: 0.25 })
    observer.observe(root.value)
  }
  loadNewsHighlights()
})
onBeforeUnmount(() => {
  ctx?.revert()
  observer?.disconnect()
  newsAbortController?.abort()
  timeline = null
})
</script>

<template>
  <section ref="root" :class="['news-highlights', 'news-screen5', 'section-pad', { 'news-desk--active': isActive }]" aria-labelledby="news-highlights-title">
    <div class="section-heading-row news-screen5-heading">
      <div>
        <p class="kicker">NEWS & EVENTS</p>
        <h2 id="news-highlights-title">新闻与活动</h2>
      </div>
      <a class="text-link" href="/news/">查看全部新闻 →</a>
    </div>
    <div class="news-desk-layout">
      <a v-if="featuredItem" class="news-feature-card news-desk-lead" :href="`/news/${featuredItem.id}/`">
        <img
          class="news-feature-image"
          :src="featuredItem.image || fallbackImage"
          :alt="featuredItem.title"
          loading="lazy"
          decoding="async"
          @error="handleNewsImageError"
        >
        <div class="news-feature-overlay">
          <p class="news-card-meta">{{ featuredItem.tag }} · {{ featuredItem.date }}</p>
          <h3>{{ featuredItem.title }}</h3>
          <p>{{ featuredItem.summary }}</p>
        </div>
      </a>
      <article v-else class="news-feature-card news-desk-lead">
        <div class="news-desk-empty">{{ newsLoading ? '正在读取新闻内容…' : '重点活动内容待接入' }}</div>
      </article>
      <div class="news-list-card news-desk-timeline">
        <div class="news-desk-timeline-head"><p class="kicker">LATEST NEWS</p><span>{{ latestItems[0]?.date?.slice(0, 4) || items[0]?.date?.slice(0, 4) || '—' }}</span></div>
        <a
          v-for="item in latestItems"
          :key="`latest-${item.date}-${item.title}`"
          class="news-desk-event-row"
          :href="`/news/${item.id}/`"
        >
          <time>{{ item.date.slice(5) }}</time>
          <img
            class="news-desk-event-image"
            :src="item.image || fallbackImage"
            :alt="item.title"
            loading="lazy"
            decoding="async"
            @error="handleNewsImageError"
          >
          <span class="news-desk-event-copy">
            <b>{{ item.tag }}</b>
            <strong>{{ item.title }}</strong>
            <small>{{ item.tag }} · {{ item.date }} →</small>
          </span>
        </a>
        <div v-if="!latestItems.length" class="news-desk-empty news-desk-empty--timeline">
          {{ newsLoading ? '正在读取更多新闻…' : items.length ? '暂无更多新闻' : '最新新闻内容待接入' }}
          <a class="news-desk-empty-link" href="/news/">查看全部新闻 →</a>
        </div>
      </div>
    </div>
  </section>
</template>
