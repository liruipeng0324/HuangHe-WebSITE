<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import timelineData from '../data/timelineData.js'
import { gsap, prefersReducedMotion } from '../animations/gsap.js'

const rootEl = ref(null)
const timelineViewportEl = ref(null)
const trackEl = ref(null)
const cardEls = ref([])
const itemEls = ref([])
const markerRingEls = ref([])
const markerTextEls = ref([])
const segmentEls = ref([])
const glowSegmentEls = ref([])
const segments = ref([])
const svgSize = ref({ width: 0, height: 0 })
let gsapContext = null
let timelineObserver = null

const sortedTimeline = computed(() => [...timelineData].sort((a, b) => a.sort_order - b.sort_order))

function setCardRef(element, index) {
  if (element) cardEls.value[index] = element
}

function setItemRef(element, index) {
  if (element) itemEls.value[index] = element
}

function setMarkerRef(element, index, type) {
  if (!element) return
  if (type === 'ring') markerRingEls.value[index] = element
  if (type === 'text') markerTextEls.value[index] = element
}

function setSegmentRef(element, index, type) {
  if (!element) return
  if (type === 'glow') glowSegmentEls.value[index] = element
  if (type === 'line') segmentEls.value[index] = element
}

function cardRectInTrack(card, rootRect) {
  const rect = card.getBoundingClientRect()
  return {
    left: rect.left - rootRect.left,
    right: rect.right - rootRect.left,
    top: rect.top - rootRect.top,
    bottom: rect.bottom - rootRect.top,
    width: rect.width,
    height: rect.height,
  }
}

function innerHexPath(card, index, rootRect) {
  const rect = cardRectInTrack(card, rootRect)
  const leftMidY = rect.top + rect.height / 2
  const rightMidY = leftMidY
  const leftCornerX = rect.left + rect.width * 0.25
  const rightCornerX = rect.left + rect.width * 0.75
  const edgeY = index % 2 === 0 ? rect.bottom : rect.top

  return `M ${rect.left} ${leftMidY} L ${leftCornerX} ${edgeY} L ${rightCornerX} ${edgeY} L ${rect.right} ${rightMidY}`
}

function sidePoint(card, index, side, y, rootRect) {
  const rect = cardRectInTrack(card, rootRect)
  const middleY = rect.top + rect.height / 2
  const isTop = index % 2 === 0
  const progress = isTop
    ? (y - middleY) / (rect.bottom - middleY)
    : (middleY - y) / (middleY - rect.top)
  const inset = rect.width * 0.25 * Math.max(0, Math.min(1, progress))
  return {
    x: side === 'right' ? rect.right - inset : rect.left + inset,
    y,
  }
}

function connectionY(card, nextCard, index, rootRect) {
  const current = cardRectInTrack(card, rootRect)
  const next = cardRectInTrack(nextCard, rootRect)
  const currentMiddle = current.top + current.height / 2
  const nextMiddle = next.top + next.height / 2
  const start = index % 2 === 0
    ? Math.max(currentMiddle, next.top)
    : Math.max(current.top, nextMiddle)
  const end = index % 2 === 0
    ? Math.min(current.bottom, nextMiddle)
    : Math.min(currentMiddle, next.bottom)
  return (start + end) / 2
}

function recalculatePaths() {
  if (!trackEl.value) return

  const rootRect = trackEl.value.getBoundingClientRect()
  const width = trackEl.value.clientWidth
  const height = trackEl.value.clientHeight
  svgSize.value = { width, height }

  const cards = cardEls.value
    .slice(0, sortedTimeline.value.length)
    .filter(Boolean)

  segments.value = cards.flatMap((card, index) => {
    const item = sortedTimeline.value[index]
    const result = [{
      id: `${item.id}-inner-edge`,
      color: item.color,
      path: innerHexPath(card, index, rootRect),
    }]

    const nextCard = cards[index + 1]
    if (nextCard) {
      const y = connectionY(card, nextCard, index, rootRect)
      const currentEdge = sidePoint(card, index, 'right', y, rootRect)
      const nextEdge = sidePoint(nextCard, index + 1, 'left', y, rootRect)
      result.push({
        id: `${item.id}-${sortedTimeline.value[index + 1].id}-gap`,
        color: item.color,
        path: `M ${currentEdge.x} ${currentEdge.y} L ${nextEdge.x} ${nextEdge.y}`,
      })
    }

    return result
  })
}

async function refreshLayout() {
  await nextTick()
  recalculatePaths()
}

async function playIntroAnimation() {
  await nextTick()

  gsapContext?.revert()
  gsapContext = null

  const cards = cardEls.value.filter(Boolean)
  const items = itemEls.value.filter(Boolean)
  const rings = markerRingEls.value.filter(Boolean)
  const markerTexts = markerTextEls.value.filter(Boolean)
  const paths = [...glowSegmentEls.value, ...segmentEls.value].filter(Boolean)

  if (!cards.length || !items.length) return

  gsapContext = gsap.context(() => {
    if (prefersReducedMotion()) {
      gsap.set([...items, ...rings, ...markerTexts], { clearProps: 'all' })
      gsap.set(paths, { clearProps: 'strokeDasharray,strokeDashoffset' })
      return
    }

    const pathLengths = paths.map((path) => {
      const length = path.getTotalLength()
      gsap.set(path, { strokeDasharray: length, strokeDashoffset: length })
      return length
    })

    gsap.set(items, { opacity: 0, y: (index) => (index % 2 === 0 ? 18 : -18), scale: 0.96 })
    gsap.set(rings, { opacity: 0, scale: 0.6 })
    gsap.set(markerTexts, { opacity: 0, y: (index) => (index % 2 === 0 ? 6 : -6) })

    const timeline = gsap.timeline({ defaults: { ease: 'power3.out' } })

    timeline.to(paths, {
      strokeDashoffset: 0,
      duration: 0.95,
      ease: 'power2.inOut',
      stagger: 0.025,
    })
      .to(items, {
        opacity: 1,
        y: 0,
        scale: 1,
        duration: 0.42,
        stagger: 0.07,
      }, '-=0.68')
      .to(rings, {
        opacity: 1,
        scale: 1,
        duration: 0.28,
        stagger: 0.07,
        ease: 'back.out(1.6)',
      }, '-=0.22')
      .to(markerTexts, {
        opacity: 1,
        y: 0,
        duration: 0.22,
        stagger: 0.07,
      }, '<0.08')

    // Keep the computed lengths referenced so the path setup remains explicit.
    void pathLengths
  }, rootEl.value)
}

let resizeObserver = null

onMounted(async () => {
  await refreshLayout()
  window.addEventListener('resize', recalculatePaths)

  if (typeof IntersectionObserver !== 'undefined' && rootEl.value) {
    timelineObserver = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) playIntroAnimation()
    }, { threshold: 0.4 })
    timelineObserver.observe(rootEl.value)
  } else {
    await playIntroAnimation()
  }

  if (typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(recalculatePaths)
    resizeObserver.observe(trackEl.value)
    cardEls.value.forEach((card) => card && resizeObserver.observe(card))
  }
})

watch(sortedTimeline, refreshLayout, { deep: true })

onBeforeUnmount(() => {
  window.removeEventListener('resize', recalculatePaths)
  resizeObserver?.disconnect()
  timelineObserver?.disconnect()
  gsapContext?.revert()
})
</script>

<template>
  <section ref="rootEl" class="company-timeline" aria-labelledby="company-timeline-title">
    <header class="company-timeline-heading">
      <span class="kicker">COMPANY HISTORY</span>
      <h2 id="company-timeline-title">发展历程</h2>
      <p>从扎根武汉，到连接更广阔的能源网络。</p>
    </header>

    <div ref="timelineViewportEl" class="company-timeline-viewport">
      <div ref="trackEl" class="company-timeline-track">
        <svg
          class="company-timeline-svg"
          :viewBox="`0 0 ${svgSize.width || 1} ${svgSize.height || 1}`"
          preserveAspectRatio="none"
          aria-hidden="true"
          focusable="false"
        >
          <path
            v-for="segment in segments"
            :key="segment.id"
            :ref="(element) => setSegmentRef(element, segments.indexOf(segment), 'glow')"
            class="company-timeline-segment company-timeline-segment--glow"
            :d="segment.path"
            :stroke="segment.color"
          />
          <path
            v-for="segment in segments"
            :key="`${segment.id}-line`"
            :ref="(element) => setSegmentRef(element, segments.indexOf(segment), 'line')"
            class="company-timeline-segment"
            :d="segment.path"
            :stroke="segment.color"
          />
        </svg>

        <ol class="company-timeline-list">
          <li
            v-for="(item, index) in sortedTimeline"
            :key="item.id"
            :ref="(element) => setItemRef(element, index)"
            class="company-timeline-item"
            :class="index % 2 === 0 ? 'is-top' : 'is-bottom'"
            :style="{ '--timeline-index': index, '--timeline-node-color': item.color }"
          >
            <button
              :ref="(element) => setCardRef(element, index)"
              class="company-timeline-card"
              type="button"
              :aria-label="`查看${item.year}${item.title}详情`"
            >
              <span class="company-timeline-year">{{ item.year }}</span>
              <strong>{{ item.title }}</strong>
              <span class="company-timeline-description">{{ item.description }}</span>
            </button>
            <div class="company-timeline-marker" aria-hidden="true">
              <span
                :ref="(element) => setMarkerRef(element, index, 'text')"
                class="company-timeline-marker-text"
              >{{ item.markerText }}</span>
              <span
                :ref="(element) => setMarkerRef(element, index, 'ring')"
                class="company-timeline-marker-ring"
              ></span>
              <span class="company-timeline-marker-connector"></span>
            </div>
          </li>
        </ol>
      </div>
    </div>
  </section>
</template>
