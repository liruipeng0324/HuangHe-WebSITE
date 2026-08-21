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
const openTimelineId = ref(sortedTimeline.value[0]?.id || null)

function toggleTimelineItem(itemId) {
  openTimelineId.value = openTimelineId.value === itemId ? null : itemId
}

const MIN_READABLE_SCALE = 0.7
const TIMELINE_DESIGNS = Object.freeze({
  wide: Object.freeze({
    width: 1548,
    cardWidth: 220,
    cardHeight: 180,
    horizontalStep: 166,
    upperY: 10,
    lowerY: 118,
    trackHeight: 320,
    markerHeight: 104,
  }),
  compact: Object.freeze({
    width: 1220,
    cardWidth: 180,
    cardHeight: 156,
    horizontalStep: 130,
    upperY: 10,
    lowerY: 104,
    trackHeight: 280,
    markerHeight: 104,
  }),
})

const timelineFit = ref({
  layout: 'wide',
  mode: 'fit',
  scale: 1,
  designWidth: TIMELINE_DESIGNS.wide.width,
  designHeight: TIMELINE_DESIGNS.wide.markerHeight + TIMELINE_DESIGNS.wide.trackHeight + TIMELINE_DESIGNS.wide.markerHeight,
  designTrackHeight: TIMELINE_DESIGNS.wide.trackHeight,
  designMarkerHeight: TIMELINE_DESIGNS.wide.markerHeight,
  frameWidth: TIMELINE_DESIGNS.wide.width,
  frameHeight: TIMELINE_DESIGNS.wide.markerHeight + TIMELINE_DESIGNS.wide.trackHeight + TIMELINE_DESIGNS.wide.markerHeight,
})

const timelineDesign = computed(() => TIMELINE_DESIGNS[timelineFit.value.layout])
const timelineRootStyle = computed(() => ({
  '--timeline-card-width': `${timelineDesign.value.cardWidth}px`,
  '--timeline-card-height': `${timelineDesign.value.cardHeight}px`,
  '--timeline-horizontal-step': `${timelineDesign.value.horizontalStep}px`,
  '--timeline-list-width': `${timelineDesign.value.width}px`,
  '--timeline-upper-y': `${timelineDesign.value.upperY}px`,
  '--timeline-lower-y': `${timelineDesign.value.lowerY}px`,
  '--timeline-track-height': `${timelineDesign.value.trackHeight}px`,
  '--timeline-marker-height': `${timelineDesign.value.markerHeight}px`,
}))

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

function cardRectInTrack(card, rootRect, scale = 1) {
  const rect = card.getBoundingClientRect()
  const normalizedScale = Math.max(scale || 1, Number.EPSILON)
  return {
    left: (rect.left - rootRect.left) / normalizedScale,
    right: (rect.right - rootRect.left) / normalizedScale,
    top: (rect.top - rootRect.top) / normalizedScale,
    bottom: (rect.bottom - rootRect.top) / normalizedScale,
    width: rect.width / normalizedScale,
    height: rect.height / normalizedScale,
  }
}

function innerHexPath(card, index, rootRect, scale) {
  const rect = cardRectInTrack(card, rootRect, scale)
  const leftMidY = rect.top + rect.height / 2
  const rightMidY = leftMidY
  const leftCornerX = rect.left + rect.width * 0.25
  const rightCornerX = rect.left + rect.width * 0.75
  const edgeY = index % 2 === 0 ? rect.bottom : rect.top

  return `M ${rect.left} ${leftMidY} L ${leftCornerX} ${edgeY} L ${rightCornerX} ${edgeY} L ${rect.right} ${rightMidY}`
}

function sidePoint(card, index, side, y, rootRect, scale) {
  const rect = cardRectInTrack(card, rootRect, scale)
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

function connectionY(card, nextCard, index, rootRect, scale) {
  const current = cardRectInTrack(card, rootRect, scale)
  const next = cardRectInTrack(nextCard, rootRect, scale)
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
  const scale = timelineFit.value.scale || 1
  const width = timelineFit.value.designWidth || trackEl.value.clientWidth
  const height = timelineFit.value.designTrackHeight || trackEl.value.clientHeight
  svgSize.value = { width, height }

  const cards = cardEls.value
    .slice(0, sortedTimeline.value.length)
    .filter(Boolean)

  segments.value = cards.flatMap((card, index) => {
    const item = sortedTimeline.value[index]
    const result = [{
      id: `${item.id}-inner-edge`,
      color: item.color,
      path: innerHexPath(card, index, rootRect, scale),
    }]

    const nextCard = cards[index + 1]
    if (nextCard) {
      const y = connectionY(card, nextCard, index, rootRect, scale)
      const currentEdge = sidePoint(card, index, 'right', y, rootRect, scale)
      const nextEdge = sidePoint(nextCard, index + 1, 'left', y, rootRect, scale)
      result.push({
        id: `${item.id}-${sortedTimeline.value[index + 1].id}-gap`,
        color: item.color,
        path: `M ${currentEdge.x} ${currentEdge.y} L ${nextEdge.x} ${nextEdge.y}`,
      })
    }

    return result
  })
}

function updateTimelineFit() {
  if (!timelineViewportEl.value) return

  const measuredWidth = timelineViewportEl.value.clientWidth
  const viewportWidth = Math.min(measuredWidth, timelineViewportEl.value.getBoundingClientRect().width)
  const layout = viewportWidth > 760 && viewportWidth <= 1100 ? 'compact' : 'wide'
  const design = TIMELINE_DESIGNS[layout]
  const naturalScale = viewportWidth > 0 ? Math.min(1, viewportWidth / design.width) : 1
  const mode = naturalScale >= MIN_READABLE_SCALE ? 'fit' : 'scroll'
  const scale = mode === 'fit' ? naturalScale : 1
  const designHeight = design.markerHeight + design.trackHeight + design.markerHeight
  const wasScrollable = timelineFit.value.mode === 'scroll'

  timelineFit.value = {
    layout,
    mode,
    scale,
    designWidth: design.width,
    designHeight,
    designTrackHeight: design.trackHeight,
    designMarkerHeight: design.markerHeight,
    frameWidth: design.width * scale,
    frameHeight: designHeight * scale,
  }

  if (mode === 'scroll' && !wasScrollable) timelineViewportEl.value.scrollLeft = 0
}

async function refreshLayout() {
  await nextTick()
  updateTimelineFit()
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
    if (window.matchMedia('(max-width: 900px)').matches || prefersReducedMotion()) {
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
  window.addEventListener('resize', refreshLayout)

  if (typeof IntersectionObserver !== 'undefined' && rootEl.value) {
    timelineObserver = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) playIntroAnimation()
    }, { threshold: 0.4 })
    timelineObserver.observe(rootEl.value)
  } else {
    await playIntroAnimation()
  }

  if (typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(() => refreshLayout())
    resizeObserver.observe(timelineViewportEl.value)
    resizeObserver.observe(trackEl.value)
    cardEls.value.forEach((card) => card && resizeObserver.observe(card))
  }
})

watch(sortedTimeline, refreshLayout, { deep: true })

onBeforeUnmount(() => {
  window.removeEventListener('resize', refreshLayout)
  resizeObserver?.disconnect()
  timelineObserver?.disconnect()
  gsapContext?.revert()
})
</script>

<template>
  <section
    ref="rootEl"
    class="company-timeline"
    :data-diagram-layout="timelineFit.layout"
    :data-diagram-mode="timelineFit.mode"
    :style="timelineRootStyle"
    aria-labelledby="company-timeline-title"
  >
    <header class="company-timeline-heading" data-about-reveal>
      <span class="kicker">COMPANY HISTORY</span>
      <h2 id="company-timeline-title">发展历程</h2>
      <p>从扎根武汉，到连接更广阔的能源网络。</p>
    </header>

    <p
      v-if="timelineFit.mode === 'scroll'"
      id="company-timeline-scroll-hint"
      class="company-timeline-scroll-hint"
    >横向滚动查看完整发展历程</p>

    <div class="company-timeline-mobile">
    <ol class="company-timeline-mobile-list">
      <li
        v-for="(item, index) in sortedTimeline"
        :key="`mobile-${item.id}`"
        class="company-timeline-mobile-item"
        :class="{ 'is-open': openTimelineId === item.id }"
        :style="{ '--timeline-node-color': item.color }"
      >
        <button
          :id="`company-timeline-trigger-${item.id}`"
          class="company-timeline-mobile-trigger"
          type="button"
          :aria-expanded="openTimelineId === item.id"
          :aria-controls="`company-timeline-panel-${item.id}`"
          @click="toggleTimelineItem(item.id)"
        >
          <span class="company-timeline-mobile-year">{{ item.year }}</span>
          <strong>{{ item.title }}</strong>
          <span class="company-timeline-mobile-indicator" aria-hidden="true">{{ openTimelineId === item.id ? '−' : '+' }}</span>
        </button>
        <div
          :id="`company-timeline-panel-${item.id}`"
          class="company-timeline-mobile-panel"
          role="region"
          :aria-labelledby="`company-timeline-trigger-${item.id}`"
          :hidden="openTimelineId !== item.id"
          :inert="openTimelineId !== item.id || undefined"
        >
          <p>{{ item.description }}</p>
          <span v-if="item.markerText">{{ item.markerText }}</span>
        </div>
      </li>
    </ol>
    </div>

    <div
      ref="timelineViewportEl"
      class="company-timeline-viewport"
      :aria-describedby="timelineFit.mode === 'scroll' ? 'company-timeline-scroll-hint' : undefined"
    >
      <div
        class="company-timeline-fit-frame"
        :style="{ width: `${timelineFit.frameWidth}px`, height: `${timelineFit.frameHeight}px` }"
      >
        <div
          class="company-timeline-stage"
          :style="{
            width: `${timelineFit.designWidth}px`,
            height: `${timelineFit.designHeight}px`,
            transform: `scale(${timelineFit.scale})`,
          }"
        >
          <div
            ref="trackEl"
            class="company-timeline-track"
            :style="{
              width: `${timelineFit.designWidth}px`,
              height: `${timelineFit.designTrackHeight}px`,
              top: `${timelineFit.designMarkerHeight}px`,
            }"
          >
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
      </div>
    </div>
  </section>
</template>
