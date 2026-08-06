<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { createGsapContext, gsap, prefersReducedMotion } from '../animations/gsap.js'

const root = ref(null)
const isActive = ref(false)
const items = []
let ctx
let observer
let timeline
onMounted(() => {
  if (prefersReducedMotion()) { isActive.value = true; return }
  ctx = createGsapContext(root.value, () => {
    timeline = gsap.timeline({ paused: true, defaults: { ease: 'power3.out' } })
      .fromTo('.news-screen5-heading', { autoAlpha: 0, x: -16 }, { autoAlpha: 1, x: 0, duration: 0.4 })
      .fromTo('.news-desk-lead, .news-desk-timeline', { autoAlpha: 0, y: 20 }, { autoAlpha: 1, y: 0, duration: 0.42, stagger: 0.08 }, '-=0.16')
      .fromTo('.news-desk-empty', { autoAlpha: 0, y: 10 }, { autoAlpha: 1, y: 0, duration: 0.28 }, '-=0.14')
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
})
onBeforeUnmount(() => { ctx?.revert(); observer?.disconnect(); timeline = null })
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
      <article class="news-feature-card news-desk-lead">
        <div class="news-desk-empty">重点活动内容待接入</div>
        <div v-if="items[0]" class="news-feature-overlay">
          <p class="news-card-meta">{{ items[0].tag }} · {{ items[0].date }}</p>
          <h3>{{ items[0].title }}</h3>
          <p>{{ items[0].summary }}</p>
        </div>
      </article>
      <div class="news-list-card news-desk-timeline">
        <div class="news-desk-timeline-head"><p class="kicker">LATEST NEWS</p><span>2026</span></div>
        <a v-for="item in items.slice(2)" :key="`latest-${item.date}-${item.title}`" href="/news/">
          <time>{{ item.date.slice(5) }}</time><span><b>{{ item.tag }}</b>{{ item.title }}</span>
        </a>
        <p v-if="!items.length" class="news-desk-empty news-desk-empty--timeline">最新新闻内容待接入</p>
      </div>
      <a v-if="items[1]" class="news-desk-event-strip" href="/news/">
        <span class="news-desk-event-label">NEXT EVENT</span>
        <strong>{{ items[1].title }}</strong>
        <span>{{ items[1].location }} · {{ items[1].date }} →</span>
      </a>
    </div>
  </section>
</template>
