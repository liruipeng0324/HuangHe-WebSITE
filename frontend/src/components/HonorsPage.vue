<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { createGsapContext, gsap, prefersReducedMotion } from '../animations/gsap.js'
import { useSiteContent } from '../composables/useSiteContent.js'
import { honorGallery } from '../data/honorGallery.js'
import { applyNaturalImageRatio, getImageRatio } from '../utils/imagePresentation.js'

defineEmits(['open-inquiry'])
const siteContent = useSiteContent()
const root = ref(null)
const carouselStage = ref(null)
const activeIndex = ref(0)
const technologyStage = ref(null)
const activeTechnologyIndex = ref(0)
const mobileGalleryMode = ref(window.matchMedia('(max-width: 900px)').matches)
const reducedMotion = prefersReducedMotion()
const HONORS_AUTOPLAY_DELAY = 4500
const honorAutoplayPaused = ref(false)
const technologyAutoplayPaused = ref(false)
const honorStageVisible = ref(false)
const technologyStageVisible = ref(false)
const honorAutoplayProgress = ref(0)
const technologyAutoplayProgress = ref(0)
let ctx
let carouselTimeline
let technologyTimeline
let stageResizeObserver
let technologyResizeObserver
let mobileGalleryMedia
let honorAutoplayTimer
let technologyAutoplayTimer
let honorAutoplayStartedAt = 0
let technologyAutoplayStartedAt = 0
let honorProgressFrame
let technologyProgressFrame
let stageVisibilityObserver

const honorPresentationById = new Map(honorGallery.map((item) => [item.id, item]))

function normaliseCmsHonor(item, index) {
  const record = item && typeof item === 'object' ? item : {}
  const id = String(record.key || record.id || `cms-honor-${index + 1}`)
  const title = typeof record.title === 'string' ? record.title.trim() : ''
  const image = typeof record.image === 'string' ? record.image.trim() : ''
  if (!title || !image) return null

  const legacyPresentation = honorPresentationById.get(id)
  const ratio = getImageRatio(record, 1)
  return {
    ...record,
    id,
    title,
    image,
    orientation: record.orientation || legacyPresentation?.orientation || (ratio > 1 ? 'landscape' : 'portrait'),
    ratio,
  }
}

const filteredHonors = computed(() => {
  const honors = siteContent.content.honors
  return Array.isArray(honors)
    ? honors.map(normaliseCmsHonor).filter(Boolean)
    : []
})

function normaliseCmsTechnology(item, index) {
  const record = item && typeof item === 'object' ? item : {}
  const id = String(record.key || record.id || `cms-technology-${index + 1}`)
  const title = typeof record.title === 'string' ? record.title.trim() : ''
  const image = typeof record.image === 'string' ? record.image.trim() : ''
  if (!title || !image) return null

  const ratio = getImageRatio(record, 1)
  return {
    ...record,
    id,
    title,
    image,
    ratio: Number.isFinite(ratio) && ratio > 0 ? ratio : 1,
  }
}

function syncImageRatio(event, item) {
  const ratio = applyNaturalImageRatio(event, item.ratio)
  item.ratio = ratio
  event.currentTarget.parentElement?.style.setProperty('--honor-ratio', String(ratio))
}

const filteredTechnicalAchievements = computed(() => {
  const achievements = siteContent.content.technicalAchievements
  return Array.isArray(achievements)
    ? achievements.map(normaliseCmsTechnology).filter(Boolean)
    : []
})

function stagePosition(index) {
  const length = filteredHonors.value.length
  if (!length) return 'hidden'
  if (index === activeIndex.value) return 'active'
  if (index === (activeIndex.value - 1 + length) % length) return 'prev'
  if (index === (activeIndex.value + 1) % length) return 'next'
  return 'hidden'
}

function stageDistance(stage) {
  const width = stage?.clientWidth || window.innerWidth
  return mobileGalleryMode.value
    ? Math.min(150, Math.max(78, width * 0.23))
    : Math.min(430, Math.max(190, width * 0.285))
}

function targetFor(index) {
  const distance = stageDistance(carouselStage.value)
  const position = stagePosition(index)

  if (position === 'active') return { x: 0, scale: 1, autoAlpha: 1, zIndex: 3, pointerEvents: 'auto' }
  if (position === 'prev') return { x: -distance, scale: 0.66, autoAlpha: 0.54, zIndex: 2, pointerEvents: 'auto' }
  if (position === 'next') return { x: distance, scale: 0.66, autoAlpha: 0.54, zIndex: 2, pointerEvents: 'auto' }

  const length = filteredHonors.value.length
  const forward = (index - activeIndex.value + length) % length
  const direction = forward < length / 2 ? 1 : -1
  return { x: direction * distance * 1.45, scale: 0.48, autoAlpha: 0, zIndex: 1, pointerEvents: 'none' }
}

function layoutStage({ instant = false, intro = false } = {}) {
  if (!carouselStage.value) return
  carouselTimeline?.kill()
  const items = carouselStage.value.querySelectorAll('[data-honor-index]')

  if (instant || reducedMotion) {
    items.forEach((item) => {
      gsap.set(item, { ...targetFor(Number(item.dataset.honorIndex)), xPercent: -50 })
    })
    return
  }

  carouselTimeline = gsap.timeline({ defaults: { duration: 0.68, ease: 'power3.inOut', overwrite: true } })
  items.forEach((item) => {
    const index = Number(item.dataset.honorIndex)
    const target = { ...targetFor(index), xPercent: -50, y: 0 }
    if (stagePosition(index) === 'hidden') {
      gsap.set(item, target)
      return
    }
    if (intro) gsap.set(item, { y: 16, autoAlpha: 0 })
    carouselTimeline.to(item, target, 0)
  })
}

function selectHonor(index) {
  if (index === activeIndex.value || !filteredHonors.value.length) return
  activeIndex.value = index
  restartAutoplay('honors')
  nextTick(() => layoutStage())
}

function stepHonor(direction) {
  const length = filteredHonors.value.length
  if (length < 2) return
  selectHonor((activeIndex.value + direction + length) % length)
}

watch(filteredHonors, () => {
  activeIndex.value = Math.min(activeIndex.value, Math.max(filteredHonors.value.length - 1, 0))
  nextTick(() => {
    layoutStage({ instant: true })
    observeStages()
  })
}, { flush: 'post' })

function technologyStagePosition(index) {
  const length = filteredTechnicalAchievements.value.length
  if (!length) return 'hidden'
  if (index === activeTechnologyIndex.value) return 'active'
  if (index === (activeTechnologyIndex.value - 1 + length) % length) return 'prev'
  if (index === (activeTechnologyIndex.value + 1) % length) return 'next'
  return 'hidden'
}

function technologyTargetFor(index) {
  const distance = stageDistance(technologyStage.value)
  const position = technologyStagePosition(index)

  if (position === 'active') return { x: 0, scale: 1, autoAlpha: 1, zIndex: 3, pointerEvents: 'auto' }
  if (position === 'prev') return { x: -distance, scale: 0.66, autoAlpha: 0.54, zIndex: 2, pointerEvents: 'auto' }
  if (position === 'next') return { x: distance, scale: 0.66, autoAlpha: 0.54, zIndex: 2, pointerEvents: 'auto' }

  const length = filteredTechnicalAchievements.value.length
  const forward = (index - activeTechnologyIndex.value + length) % length
  const direction = forward < length / 2 ? 1 : -1
  return { x: direction * distance * 1.45, scale: 0.48, autoAlpha: 0, zIndex: 1, pointerEvents: 'none' }
}

function layoutTechnologyStage({ instant = false } = {}) {
  if (!technologyStage.value) return
  technologyTimeline?.kill()
  const items = technologyStage.value.querySelectorAll('[data-technology-index]')

  if (instant || reducedMotion) {
    items.forEach((item) => {
      gsap.set(item, { ...technologyTargetFor(Number(item.dataset.technologyIndex)), xPercent: -50 })
    })
    return
  }

  technologyTimeline = gsap.timeline({ defaults: { duration: 0.68, ease: 'power3.inOut', overwrite: true } })
  items.forEach((item) => {
    const index = Number(item.dataset.technologyIndex)
    const target = { ...technologyTargetFor(index), xPercent: -50, y: 0 }
    if (technologyStagePosition(index) === 'hidden') {
      gsap.set(item, target)
      return
    }
    technologyTimeline.to(item, target, 0)
  })
}

function selectTechnology(index) {
  if (index === activeTechnologyIndex.value || !filteredTechnicalAchievements.value.length) return
  activeTechnologyIndex.value = index
  restartAutoplay('technology')
  nextTick(() => layoutTechnologyStage())
}

function stepTechnology(direction) {
  const length = filteredTechnicalAchievements.value.length
  if (length < 2) return
  selectTechnology((activeTechnologyIndex.value + direction + length) % length)
}

watch(filteredTechnicalAchievements, () => {
  activeTechnologyIndex.value = Math.min(
    activeTechnologyIndex.value,
    Math.max(filteredTechnicalAchievements.value.length - 1, 0),
  )
  nextTick(() => {
    layoutTechnologyStage({ instant: true })
    observeStages()
  })
}, { flush: 'post' })

function autoplayNow() {
  return window.performance?.now?.() ?? Date.now()
}

function progressState(type) {
  return type === 'honors'
    ? { progress: honorAutoplayProgress, get startedAt() { return honorAutoplayStartedAt } }
    : { progress: technologyAutoplayProgress, get startedAt() { return technologyAutoplayStartedAt } }
}

function syncAutoplayProgress(type) {
  const state = progressState(type)
  if (!state.startedAt) return
  state.progress.value = Math.min(1, Math.max(0, (autoplayNow() - state.startedAt) / HONORS_AUTOPLAY_DELAY))
}

function animateAutoplayProgress(type) {
  syncAutoplayProgress(type)
  const state = progressState(type)
  if (state.progress.value >= 1 || !shouldAutoplay(type)) return
  const frame = window.requestAnimationFrame(() => animateAutoplayProgress(type))
  if (type === 'honors') honorProgressFrame = frame
  else technologyProgressFrame = frame
}

function resetAutoplayProgress(type) {
  const state = progressState(type)
  state.progress.value = 0
  if (type === 'honors') honorAutoplayStartedAt = 0
  else technologyAutoplayStartedAt = 0
}

function clearAutoplay(type) {
  if (type === 'honors') {
    window.clearTimeout(honorAutoplayTimer)
    window.cancelAnimationFrame(honorProgressFrame)
    honorAutoplayTimer = undefined
    honorProgressFrame = undefined
    return
  }
  window.clearTimeout(technologyAutoplayTimer)
  window.cancelAnimationFrame(technologyProgressFrame)
  technologyAutoplayTimer = undefined
  technologyProgressFrame = undefined
}

function shouldAutoplay(type) {
  if (reducedMotion) return false
  if (type === 'honors') return honorStageVisible.value && !honorAutoplayPaused.value
  return technologyStageVisible.value && !technologyAutoplayPaused.value
}

function startAutoplay(type, { reset = false } = {}) {
  clearAutoplay(type)
  if (reset) resetAutoplayProgress(type)
  if (!shouldAutoplay(type)) return
  const state = progressState(type)
  const currentProgress = state.progress.value
  const startedAt = autoplayNow() - currentProgress * HONORS_AUTOPLAY_DELAY
  if (type === 'honors') honorAutoplayStartedAt = startedAt
  else technologyAutoplayStartedAt = startedAt
  const advance = () => {
    if (type === 'honors') stepHonor(1)
    else stepTechnology(1)
  }
  const remaining = Math.max(0, HONORS_AUTOPLAY_DELAY * (1 - currentProgress))
  if (type === 'honors') {
    honorAutoplayTimer = window.setTimeout(advance, remaining)
    animateAutoplayProgress(type)
    return
  }
  technologyAutoplayTimer = window.setTimeout(advance, remaining)
  animateAutoplayProgress(type)
}

function restartAutoplay(type) {
  clearAutoplay(type)
  resetAutoplayProgress(type)
  startAutoplay(type)
}

function pauseAutoplay(type) {
  syncAutoplayProgress(type)
  if (type === 'honors') honorAutoplayPaused.value = true
  else technologyAutoplayPaused.value = true
  clearAutoplay(type)
}

function resumeAutoplay(type) {
  if (type === 'honors') honorAutoplayPaused.value = false
  else technologyAutoplayPaused.value = false
  startAutoplay(type)
}

function handleStageVisibility(entries) {
  entries.forEach((entry) => {
    if (entry.target === carouselStage.value) {
      honorStageVisible.value = entry.isIntersecting
      if (entry.isIntersecting) startAutoplay('honors')
      else clearAutoplay('honors')
    }
    if (entry.target === technologyStage.value) {
      technologyStageVisible.value = entry.isIntersecting
      if (entry.isIntersecting) startAutoplay('technology')
      else clearAutoplay('technology')
    }
  })
}

function syncInitialStageVisibility() {
  const isVisible = (stage) => {
    if (!stage) return false
    const rect = stage.getBoundingClientRect()
    return rect.bottom > 0 && rect.top < window.innerHeight
  }
  honorStageVisible.value = isVisible(carouselStage.value)
  technologyStageVisible.value = isVisible(technologyStage.value)
  startAutoplay('honors')
  startAutoplay('technology')
}

function observeStages() {
  if (!stageVisibilityObserver) return
  if (carouselStage.value) stageVisibilityObserver.observe(carouselStage.value)
  if (technologyStage.value) stageVisibilityObserver.observe(technologyStage.value)
  syncInitialStageVisibility()
}

function syncMobileGalleryMode(event) {
  mobileGalleryMode.value = event.matches
  nextTick(() => {
    layoutStage({ instant: true })
    layoutTechnologyStage({ instant: true })
    startAutoplay('honors')
    startAutoplay('technology')
  })
}

onMounted(() => {
  mobileGalleryMedia = window.matchMedia('(max-width: 900px)')
  mobileGalleryMode.value = mobileGalleryMedia.matches
  mobileGalleryMedia.addEventListener('change', syncMobileGalleryMode)
  nextTick(() => layoutStage({ instant: true }))
  nextTick(() => layoutTechnologyStage({ instant: true }))

  if (carouselStage.value && 'ResizeObserver' in window) {
    stageResizeObserver = new ResizeObserver(() => layoutStage({ instant: true }))
    stageResizeObserver.observe(carouselStage.value)
  }

  if (technologyStage.value && 'ResizeObserver' in window) {
    technologyResizeObserver = new ResizeObserver(() => layoutTechnologyStage({ instant: true }))
    technologyResizeObserver.observe(technologyStage.value)
  }

  if ('IntersectionObserver' in window) {
    stageVisibilityObserver = new IntersectionObserver(handleStageVisibility, { threshold: 0.2 })
    nextTick(observeStages)
  } else {
    honorStageVisible.value = true
    technologyStageVisible.value = true
    startAutoplay('honors')
    startAutoplay('technology')
  }

  if (!root.value || reducedMotion) return
  ctx = createGsapContext(root.value, () => {
    gsap.utils.toArray('.honors-screen').forEach((screen) => {
      const items = screen.querySelectorAll('[data-honors-reveal]')
      gsap.fromTo(items, { autoAlpha: 0, y: 18 }, {
        autoAlpha: 1,
        y: 0,
        duration: 0.5,
        stagger: 0.055,
        ease: 'power3.out',
        scrollTrigger: {
          trigger: screen,
          start: 'top 72%',
          toggleActions: 'play none none reverse',
        },
      })
    })
  })
})

onBeforeUnmount(() => {
  carouselTimeline?.kill()
  technologyTimeline?.kill()
  clearAutoplay('honors')
  clearAutoplay('technology')
  stageResizeObserver?.disconnect()
  technologyResizeObserver?.disconnect()
  stageVisibilityObserver?.disconnect()
  mobileGalleryMedia?.removeEventListener('change', syncMobileGalleryMode)
  ctx?.revert()
})
</script>

<template>
  <div ref="root" class="honors-page">
    <section
      v-if="filteredHonors.length"
      id="qualifications"
      class="honors-screen honors-screen--archive section-pad"
      aria-labelledby="honors-qualifications-title"
    >
      <div class="honors-shell honors-gallery-shell">
        <header class="honors-gallery-heading" data-honors-reveal>
          <h2 id="honors-qualifications-title">资质及荣誉</h2>
        </header>

        <div
          ref="carouselStage"
          class="honors-stage"
          role="region"
          tabindex="0"
          aria-roledescription="轮播图"
          aria-label="资质及荣誉展台"
          @pointerenter="pauseAutoplay('honors')"
          @pointerleave="resumeAutoplay('honors')"
          @focusin="pauseAutoplay('honors')"
          @focusout="resumeAutoplay('honors')"
          @keydown.left.prevent="stepHonor(-1)"
          @keydown.right.prevent="stepHonor(1)"
        >
          <div class="honors-stage-light" aria-hidden="true"></div>

          <button
            v-for="(item, index) in filteredHonors"
            :key="item.id"
            type="button"
            class="honors-stage-item"
            :class="[`honors-stage-item--${item.orientation}`, `is-${stagePosition(index)}`]"
            :style="{ '--honor-ratio': item.ratio }"
            :data-honor-index="index"
            :aria-label="stagePosition(index) === 'active' ? `${item.title}，当前展品` : `切换到${item.title}`"
            :aria-hidden="!mobileGalleryMode && stagePosition(index) !== 'active' ? 'true' : undefined"
            :inert="!mobileGalleryMode && stagePosition(index) !== 'active' || undefined"
            :tabindex="mobileGalleryMode || stagePosition(index) === 'active' ? 0 : -1"
            :aria-current="stagePosition(index) === 'active' ? 'true' : undefined"
            :aria-posinset="index + 1"
            :aria-setsize="filteredHonors.length"
            @click="selectHonor(index)"
          >
            <span class="honors-stage-frame">
              <img
                v-if="stagePosition(index) !== 'hidden'"
                :src="item.image"
                :alt="item.title"
                @load="syncImageRatio($event, item)"
                :loading="stagePosition(index) === 'active' ? 'eager' : 'lazy'"
              />
            </span>
            <strong class="honors-stage-name" :aria-hidden="!mobileGalleryMode && stagePosition(index) !== 'active'">
              {{ item.title }}
            </strong>
          </button>

          <button class="honors-stage-arrow honors-stage-arrow--prev" type="button" aria-label="上一项资质" @click="stepHonor(-1)">
            <span aria-hidden="true">←</span>
          </button>
          <button class="honors-stage-arrow honors-stage-arrow--next" type="button" aria-label="下一项资质" @click="stepHonor(1)">
            <span aria-hidden="true">→</span>
          </button>

          <div
            :key="activeIndex"
            class="honors-autoplay-progress"
            :class="{ 'is-paused': honorAutoplayPaused || !honorStageVisible }"
            :style="{ '--honors-autoplay-progress': honorAutoplayProgress }"
            aria-hidden="true"
          >
            <span class="honors-autoplay-progress-track">
              <span class="honors-autoplay-progress-bar"></span>
            </span>
          </div>

          <div class="honors-stage-platform" aria-hidden="true"></div>
        </div>
      </div>
    </section>

    <section
      v-if="filteredTechnicalAchievements.length"
      id="technology"
      class="honors-screen honors-screen--technology section-pad"
      aria-labelledby="honors-technology-title"
    >
      <div class="honors-shell honors-gallery-shell">
        <header class="honors-gallery-heading honors-technology-heading" data-honors-reveal>
          <h2 id="honors-technology-title">技术实力</h2>
        </header>

        <div
          ref="technologyStage"
          class="honors-stage honors-technology-stage"
          role="region"
          tabindex="0"
          aria-roledescription="轮播图"
          aria-label="技术实力展台"
          @pointerenter="pauseAutoplay('technology')"
          @pointerleave="resumeAutoplay('technology')"
          @focusin="pauseAutoplay('technology')"
          @focusout="resumeAutoplay('technology')"
          @keydown.left.prevent="stepTechnology(-1)"
          @keydown.right.prevent="stepTechnology(1)"
        >
          <div class="honors-stage-light" aria-hidden="true"></div>

          <button
            v-for="(item, index) in filteredTechnicalAchievements"
            :key="item.id"
            type="button"
            class="honors-stage-item technology-stage-item"
            :class="`is-${technologyStagePosition(index)}`"
            :style="{ '--honor-ratio': item.ratio }"
            :data-technology-index="index"
            :aria-label="technologyStagePosition(index) === 'active' ? `${item.title}，当前展品` : `切换到${item.title}`"
            :aria-hidden="!mobileGalleryMode && technologyStagePosition(index) !== 'active' ? 'true' : undefined"
            :inert="!mobileGalleryMode && technologyStagePosition(index) !== 'active' || undefined"
            :tabindex="mobileGalleryMode || technologyStagePosition(index) === 'active' ? 0 : -1"
            :aria-current="technologyStagePosition(index) === 'active' ? 'true' : undefined"
            :aria-posinset="index + 1"
            :aria-setsize="filteredTechnicalAchievements.length"
            @click="selectTechnology(index)"
          >
            <span class="honors-stage-frame technology-stage-frame">
              <img
                v-if="technologyStagePosition(index) !== 'hidden'"
                :src="item.image"
                :alt="item.title"
                @load="syncImageRatio($event, item)"
                :loading="technologyStagePosition(index) === 'active' ? 'eager' : 'lazy'"
              />
            </span>
            <strong class="honors-stage-name" :aria-hidden="!mobileGalleryMode && technologyStagePosition(index) !== 'active'">
              {{ item.title }}
            </strong>
          </button>

          <button
            class="honors-stage-arrow honors-stage-arrow--prev"
            type="button"
            aria-label="上一项技术成果"
            @click="stepTechnology(-1)"
          >
            <span aria-hidden="true">←</span>
          </button>
          <button
            class="honors-stage-arrow honors-stage-arrow--next"
            type="button"
            aria-label="下一项技术成果"
            @click="stepTechnology(1)"
          >
            <span aria-hidden="true">→</span>
          </button>

          <div
            :key="activeTechnologyIndex"
            class="honors-autoplay-progress honors-autoplay-progress--technology"
            :class="{ 'is-paused': technologyAutoplayPaused || !technologyStageVisible }"
            :style="{ '--honors-autoplay-progress': technologyAutoplayProgress }"
            aria-hidden="true"
          >
            <span class="honors-autoplay-progress-track">
              <span class="honors-autoplay-progress-bar"></span>
            </span>
          </div>

          <div class="honors-stage-platform honors-technology-platform" aria-hidden="true"></div>
        </div>
      </div>
    </section>
  </div>
</template>

<style scoped>
.honors-page {
  --honors-navy: #0b2d49;
  --honors-blue: #1687d9;
  --honors-cyan: #57c2de;
  color: var(--honors-navy);
}

.honors-screen {
  position: relative;
  display: flex;
  align-items: center;
  min-height: calc(100dvh - 75px);
  scroll-margin-top: 75px;
  overflow: hidden;
}

.honors-shell {
  width: min(1480px, 100%);
  margin: 0 auto;
}

.honors-screen--archive {
  align-items: flex-start;
  padding-top: 96px;
  padding-bottom: 14px;
  background:
    radial-gradient(ellipse at 50% 42%, rgba(255, 255, 255, .96) 0 24%, rgba(222, 237, 243, .58) 58%, transparent 78%),
    linear-gradient(135deg, #edf3f6 0%, #f8fafb 48%, #e5eef2 100%);
}

.honors-screen--archive::before,
.honors-screen--archive::after {
  content: '';
  position: absolute;
  pointer-events: none;
}

.honors-screen--archive::before {
  inset: 0;
  background: linear-gradient(90deg, rgba(8, 48, 78, .035), transparent 22%, transparent 78%, rgba(8, 48, 78, .035));
}

.honors-screen--archive::after {
  right: 0;
  bottom: 0;
  left: 0;
  height: 3px;
  background: linear-gradient(90deg, var(--honors-blue), var(--honors-cyan) 54%, transparent 86%);
}

.honors-gallery-shell {
  position: relative;
  z-index: 1;
}

.honors-gallery-heading {
  display: grid;
  min-height: 70px;
  place-items: center;
  position: relative;
  z-index: 8;
}

.honors-gallery-heading h1,
.honors-gallery-heading h2,
.honors-technology-heading h2 {
  margin: 0;
  font-size: clamp(36px, 4vw, 56px);
  line-height: 1;
  letter-spacing: -.055em;
  text-align: center;
}

.honors-stage-item:focus-visible,
.honors-stage-arrow:focus-visible,
.honors-stage:focus-visible {
  outline: 2px solid var(--honors-blue);
  outline-offset: 3px;
}

.honors-stage {
  position: relative;
  height: clamp(500px, calc(100dvh - 205px), 720px);
  overflow: hidden;
  outline: none;
  isolation: isolate;
}

.honors-stage-light {
  position: absolute;
  z-index: -1;
  top: 0;
  left: 50%;
  width: min(520px, 48vw);
  height: 82%;
  transform: translateX(-50%);
  background: radial-gradient(
    ellipse at 50% 48%,
    rgba(198, 226, 235, .24) 0 22%,
    rgba(215, 235, 241, .14) 46%,
    transparent 72%
  );
  filter: blur(18px);
  opacity: .82;
}

.honors-stage-item {
  position: absolute;
  top: 28px;
  left: 50%;
  width: min(460px, 34vw);
  height: calc(100% - 142px);
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 0;
  border: 0;
  background: transparent;
  cursor: pointer;
  will-change: transform, opacity;
}

.honors-stage-frame {
  position: relative;
  width: auto;
  height: calc(100% - 44px);
  flex: 0 0 auto;
  aspect-ratio: var(--honor-ratio);
  display: grid;
  place-items: center;
  overflow: hidden;
  padding: 6px;
  background: linear-gradient(145deg, rgba(255, 255, 255, .99), rgba(216, 228, 236, .96) 48%, rgba(250, 253, 255, .99));
  border: 1px solid rgba(69, 111, 138, .36);
  border-radius: 12px;
  box-shadow:
    inset 0 0 0 2px rgba(255, 255, 255, .78),
    inset 0 0 0 3px rgba(92, 137, 164, .18),
    0 1px 3px rgba(30, 70, 90, .08),
    0 8px 16px rgba(36, 78, 96, .10),
    0 18px 28px rgba(44, 86, 104, .06);
}

.honors-stage-frame::before {
  content: '';
  position: absolute;
  inset: 2px;
  border: 1px solid rgba(22, 135, 217, .42);
  border-radius: 9px;
  box-shadow:
    inset 0 0 0 2px rgba(255, 255, 255, .72),
    0 0 0 1px rgba(55, 94, 120, .12);
  pointer-events: none;
}

.honors-stage-frame::after {
  content: '';
  position: absolute;
  inset: 5px;
  border: 1px solid rgba(78, 119, 145, .2);
  border-radius: 7px;
  pointer-events: none;
}

.honors-stage-item img {
  position: relative;
  z-index: 1;
  min-width: 0;
  min-height: 0;
  width: 100%;
  height: 100%;
  display: block;
  object-fit: contain;
  max-width: 100%;
  max-height: 100%;
  background: #fdfefe;
  border-radius: 7px;
  box-shadow: 0 2px 7px rgba(20, 55, 78, .12);
}

.honors-stage-name {
  align-self: center;
  width: 100%;
  max-width: 100%;
  margin-top: 10px;
  margin-right: auto;
  margin-left: auto;
  overflow: hidden;
  color: var(--honors-navy);
  font-size: clamp(14px, 1.3vw, 18px);
  font-weight: 700;
  line-height: 1.35;
  text-align: center;
  text-overflow: ellipsis;
  white-space: nowrap;
  opacity: 0;
  transform: translateY(6px);
  transition: opacity 220ms ease, transform 220ms ease;
}

.honors-stage-item.is-active {
  cursor: default;
}

.honors-stage-item.is-active .honors-stage-name {
  opacity: 1;
  transform: translateY(0);
}

.honors-stage-item.is-active .honors-stage-frame {
  border-color: rgba(22, 135, 217, .34);
  box-shadow:
    0 1px 3px rgba(30, 70, 90, .1),
    0 8px 16px rgba(36, 78, 96, .115),
    0 18px 28px rgba(44, 86, 104, .07),
    0 0 0 1px rgba(255, 255, 255, .9);
}

.honors-autoplay-progress {
  position: absolute;
  z-index: 6;
  right: 15%;
  bottom: 18px;
  left: 15%;
  height: 3px;
  overflow: hidden;
  border-radius: 999px;
  background: rgba(11, 45, 73, .14);
  pointer-events: none;
}

.honors-autoplay-progress-track {
  display: block;
  width: 100%;
  height: 100%;
  overflow: hidden;
  border-radius: inherit;
}

.honors-autoplay-progress-bar {
  display: block;
  width: 100%;
  height: 100%;
  transform: scaleX(var(--honors-autoplay-progress, 0));
  transform-origin: left center;
  border-radius: inherit;
  background: linear-gradient(90deg, var(--honors-blue), var(--honors-cyan));
  transition: transform 80ms linear;
  will-change: transform;
}

.honors-autoplay-progress.is-paused .honors-autoplay-progress-bar {
  opacity: .82;
}

.honors-stage-item--landscape {
  width: min(570px, 44vw);
}

.honors-stage-arrow {
  position: absolute;
  z-index: 6;
  top: 42%;
  width: 44px;
  height: 44px;
  display: grid;
  place-items: center;
  border: 1px solid rgba(22, 105, 170, .24);
  border-radius: 50%;
  background: rgba(255, 255, 255, .86);
  color: var(--honors-navy);
  font: 18px 'DM Mono', monospace;
  cursor: pointer;
  backdrop-filter: blur(8px);
  transition: background-color 180ms ease, color 180ms ease, transform 180ms ease;
}

.honors-stage-arrow:hover {
  background: var(--honors-blue);
  color: #fff;
  transform: scale(1.06);
}

.honors-stage-arrow--prev { left: 1.5%; }
.honors-stage-arrow--next { right: 1.5%; }

.honors-stage-platform {
  position: absolute;
  z-index: 0;
  right: 15%;
  bottom: 34px;
  left: 15%;
  height: 54px;
  transform: perspective(720px) rotateX(62deg);
  transform-origin: bottom;
  border: 1px solid rgba(65, 107, 134, .36);
  border-radius: 16px;
  background:
    linear-gradient(145deg, rgba(255, 255, 255, .98), rgba(225, 239, 246, .94) 48%, rgba(156, 187, 204, .86));
  box-shadow:
    0 13px 18px rgba(39, 78, 98, .13),
    0 3px 7px rgba(39, 78, 98, .09),
    inset 0 2px 0 rgba(255, 255, 255, .92),
    inset 0 -2px 0 rgba(65, 107, 134, .17);
}

.honors-stage-platform::before {
  content: '';
  position: absolute;
  right: 5%;
  bottom: -18px;
  left: 5%;
  height: 20px;
  border: 1px solid rgba(53, 94, 121, .34);
  border-top: 0;
  border-radius: 0 0 14px 14px;
  background: linear-gradient(180deg, rgba(165, 193, 207, .82), rgba(103, 137, 155, .68));
  box-shadow: 0 4px 7px rgba(43, 84, 103, .1);
  transform: translateY(4px) scaleY(.78);
  transform-origin: top;
}

.honors-stage-platform::after {
  content: '';
  position: absolute;
  top: 7px;
  right: 6%;
  left: 6%;
  height: 6px;
  border-radius: 50%;
  background: rgba(255, 255, 255, .4);
  filter: blur(3px);
}

.honors-screen--technology {
  align-items: flex-start;
  padding-top: 96px;
  padding-bottom: 14px;
  background:
    radial-gradient(ellipse at 50% 42%, rgba(255, 255, 255, .96) 0 24%, rgba(214, 235, 242, .62) 58%, transparent 78%),
    linear-gradient(135deg, #eaf3f6 0%, #f8fcfe 48%, #dfeef3 100%);
}

.honors-screen--technology::before,
.honors-screen--technology::after {
  content: '';
  position: absolute;
  pointer-events: none;
}

.honors-screen--technology::before {
  inset: 0;
  background: linear-gradient(90deg, rgba(8, 48, 78, .045), transparent 24%, transparent 76%, rgba(8, 48, 78, .045));
}

.honors-screen--technology::after {
  right: 0;
  bottom: 0;
  left: 0;
  height: 3px;
  background: linear-gradient(90deg, transparent 12%, var(--honors-cyan) 44%, var(--honors-blue) 72%, transparent);
}

.honors-technology-heading,
.honors-technology-stage {
  position: relative;
  z-index: 1;
}

.honors-technology-stage .honors-stage-light {
  background: radial-gradient(ellipse, rgba(255, 255, 255, .99) 0 15%, rgba(87, 194, 222, .24) 47%, transparent 72%);
}

.technology-stage-frame {
  border-color: rgba(26, 125, 170, .4);
  background: linear-gradient(145deg, rgba(255, 255, 255, .99), rgba(204, 224, 234, .96) 50%, rgba(248, 253, 255, .99));
}

.technology-stage-item.is-active .technology-stage-frame {
  border-color: rgba(22, 135, 217, .5);
  box-shadow:
    0 1px 3px rgba(30, 76, 96, .1),
    0 8px 16px rgba(36, 82, 100, .115),
    0 18px 28px rgba(44, 90, 108, .07),
    0 0 0 1px rgba(255, 255, 255, .94);
}

.honors-technology-platform {
  background: linear-gradient(145deg, rgba(255, 255, 255, .98), rgba(207, 233, 241, .95) 48%, rgba(116, 175, 197, .9));
  border-color: rgba(35, 129, 168, .38);
}

.honors-technology-platform::before {
  background: linear-gradient(180deg, rgba(125, 181, 199, .84), rgba(70, 128, 150, .72));
}

.honors-technology-platform::after {
  background: rgba(255, 255, 255, .64);
}

@media (min-width: 901px) and (max-height: 780px) {
  .honors-gallery-heading h1,
  .honors-technology-heading h2 { font-size: 42px; }
  .honors-stage { height: calc(100dvh - 205px); min-height: 500px; }
  .honors-stage-item { top: 24px; height: calc(100% - 122px); }
  .honors-stage-platform { bottom: 34px; }
}

@media (max-width: 900px) {
  .honors-screen { min-height: auto; padding-top: 68px; padding-bottom: 68px; }
  .honors-screen--archive { padding-top: 116px; }
  .honors-stage { height: 620px; }
  .honors-stage-item { width: min(430px, 54vw); }
  .honors-stage-item--landscape { width: min(560px, 66vw); }
  .honors-stage-item--landscape .honors-stage-frame { width: 100%; height: auto; }
  .honors-stage-platform { right: 10%; left: 10%; }
  .honors-screen--technology { padding-top: 116px; }
}

@media (max-width: 640px) {
  .honors-screen { padding-top: 54px; padding-bottom: 54px; }
  .honors-screen--archive { padding-top: 94px; }
  .honors-gallery-heading h1,
  .honors-technology-heading h2 { font-size: 40px; }
  .honors-stage { height: 560px; }
  .honors-stage-item { top: 30px; width: min(350px, 76vw); height: calc(100% - 92px); }
  .honors-stage-item--landscape { width: min(440px, 90vw); }
  .honors-stage-frame { width: 100%; height: auto; }
  .honors-stage-item.is-prev,
  .honors-stage-item.is-next { pointer-events: none !important; }
  .honors-stage-arrow { top: 40%; width: 40px; height: 40px; }
  .honors-stage-arrow--prev { left: 0; }
  .honors-stage-arrow--next { right: 0; }
  .honors-stage-platform { right: 4%; bottom: 24px; left: 4%; }
  .honors-screen--technology { padding-top: 94px; }
}

@media (max-width: 900px) {
  .honors-autoplay-progress {
    display: block;
    right: 12%;
    bottom: 12px;
    left: 12%;
    height: 3px;
    background: rgba(11, 45, 73, .2);
  }

  .honors-autoplay-progress-bar {
    box-shadow: 0 0 8px rgba(22, 135, 217, .3);
  }

  .honors-stage-arrow {
    display: none !important;
  }
}

@media (prefers-reduced-motion: reduce) {
  .honors-autoplay-progress-bar {
    transform: scaleX(0);
    will-change: auto;
  }

  .honors-stage-arrow { transition: none; }
}
</style>
