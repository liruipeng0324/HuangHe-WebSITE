<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'

const props = defineProps({
  id: {
    type: String,
    default: undefined,
  },
  imageSrc: {
    type: String,
    required: true,
  },
  stats: {
    type: Array,
    default: () => [],
  },
})

const rootEl = ref(null)
const hasAnimated = ref(false)
const animatedValues = ref([])
let observer
let reducedMotionQuery
let cleanupTimers = []

const normalizedStats = computed(() =>
  props.stats.map((item, index) => ({
    ...item,
    duration: Math.min(Math.max(item.duration ?? 900 + index * 160, 900), 1400),
  })),
)

function clearTimers() {
  cleanupTimers.forEach((timer) => window.clearTimeout(timer))
  cleanupTimers = []
}

function animateValue(index, target, duration) {
  const start = performance.now()

  const tick = (now) => {
    const progress = Math.min((now - start) / duration, 1)
    const eased = 1 - Math.pow(1 - progress, 3)
    animatedValues.value[index] = Math.round(target * eased)

    if (progress < 1) {
      window.requestAnimationFrame(tick)
    }
  }

  window.requestAnimationFrame(tick)
}

function runAnimation() {
  if (hasAnimated.value) return
  hasAnimated.value = true

  const reduceMotion = reducedMotionQuery?.matches

  normalizedStats.value.forEach((item, index) => {
    if (reduceMotion) {
      animatedValues.value[index] = item.value
      return
    }

    const timer = window.setTimeout(() => {
      animateValue(index, item.value, item.duration)
    }, index * 80)

    cleanupTimers.push(timer)
  })
}

onMounted(() => {
  animatedValues.value = normalizedStats.value.map(() => 0)
  reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')

  observer = new IntersectionObserver(
    (entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        runAnimation()
        observer?.disconnect()
      }
    },
    {
      threshold: 0.35,
    },
  )

  if (rootEl.value) {
    observer.observe(rootEl.value)
  }
})

onBeforeUnmount(() => {
  observer?.disconnect()
  clearTimers()
})
</script>

<template>
  <section :id="id" ref="rootEl" class="brand-stats section-pad">
    <div class="brand-stats-media">
      <img alt="" class="brand-stats-image" :src="imageSrc" />
      <div class="brand-stats-overlay"></div>
      <div class="brand-stats-note">
        <span>WORKSHOP VIEW</span>
        <strong>以本地车间素材承接“数据模块”</strong>
        <small>强调制造场景与铜线主体，而非夸张的数字化叙事。</small>
      </div>
    </div>

    <div class="brand-stats-panel">
      <p class="kicker">BRAND STATS</p>
      <h2>只展示当前页面里可验证、可解释的品牌数据。</h2>
      <p class="brand-stats-intro">
        数值来自现有前端目录、场景配置与服务条目；进入视区后只播放一次，且遵循“减少动态效果”设置。
      </p>

      <div class="brand-stats-grid">
        <article v-for="(item, index) in normalizedStats" :key="item.label" class="brand-stat-card">
          <strong>{{ animatedValues[index] ?? 0 }}<span>{{ item.suffix }}</span></strong>
          <h3>{{ item.label }}</h3>
          <p>{{ item.description }}</p>
        </article>
      </div>
    </div>
  </section>
</template>
