<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import equipmentData from '../data/equipmentData.js'

const props = defineProps({
  items: {
    type: Array,
    default: () => equipmentData,
  },
  eyebrow: {
    type: String,
    default: 'PRODUCTION EQUIPMENT',
  },
  title: {
    type: String,
    default: '生产设备',
  },
})

// 两类设备统一沿用 PC 端分页：每页最多六张。
const pageSize = 6
const currentPage = ref(0)
const isMobileViewport = ref(
  typeof window !== 'undefined' && window.matchMedia('(max-width: 900px)').matches,
)
const mobileVisibleCount = ref(pageSize)
const mobileEquipmentGrid = ref(null)
const mobileDisclosureButton = ref(null)
const touchStartX = ref(0)
const wheelLocked = ref(false)
const isLightboxOpen = ref(false)
const activeLightboxIndex = ref(0)
const activeLightboxTrigger = ref(null)
const lightboxCloseButton = ref(null)
const lightboxPanel = ref(null)
const bodyOverflowBeforeLightbox = ref('')
const bodyScrollLockApplied = ref(false)
const lightboxTouchStartX = ref(0)
const lightboxTouchStartY = ref(0)
let mobileMediaQuery

const equipmentPages = computed(() => {
  const pages = []
  for (let index = 0; index < props.items.length; index += pageSize) {
    pages.push(props.items.slice(index, index + pageSize))
  }
  return pages
})

const canGoPrevious = computed(() => currentPage.value > 0)
const canGoNext = computed(() => currentPage.value < equipmentPages.value.length - 1)
const mobileVisibleItems = computed(() => props.items.slice(0, mobileVisibleCount.value))
const mobileRemainingCount = computed(() => Math.max(props.items.length - mobileVisibleCount.value, 0))
const hasMoreMobileItems = computed(() => mobileRemainingCount.value > 0)
const lightboxItems = computed(() => props.items)
const activeLightboxItem = computed(() => lightboxItems.value[activeLightboxIndex.value] ?? null)

function goToPage(page) {
  currentPage.value = Math.max(0, Math.min(page, equipmentPages.value.length - 1))
}

function syncMobileViewport(event) {
  isMobileViewport.value = event?.matches ?? mobileMediaQuery?.matches ?? false
}

function prefersReducedMotion() {
  return typeof window !== 'undefined'
    && window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

function showMoreMobileEquipment() {
  mobileVisibleCount.value = Math.min(
    mobileVisibleCount.value + pageSize,
    props.items.length,
  )
}

function collapseMobileEquipment() {
  mobileVisibleCount.value = pageSize

  nextTick(() => {
    mobileDisclosureButton.value?.focus({ preventScroll: true })
    mobileEquipmentGrid.value?.scrollIntoView({
      behavior: prefersReducedMotion() ? 'auto' : 'smooth',
      block: 'start',
    })
  })
}

function handleWheel(event) {
  if (window.matchMedia('(max-width: 900px)').matches) return

  if (Math.abs(event.deltaY) < Math.abs(event.deltaX)) return

  if (wheelLocked.value) {
    event.preventDefault()
    event.stopPropagation()
    return
  }

  const nextPage = event.deltaY > 0 ? currentPage.value + 1 : currentPage.value - 1
  const pageChanged = nextPage >= 0 && nextPage < equipmentPages.value.length

  if (!pageChanged) return

  event.preventDefault()
  event.stopPropagation()
  wheelLocked.value = true
  goToPage(nextPage)
  window.setTimeout(() => {
    wheelLocked.value = false
  }, 520)
}

function handleTouchStart(event) {
  if (window.matchMedia('(max-width: 900px)').matches) return

  touchStartX.value = event.changedTouches[0]?.clientX ?? 0
}

function handleTouchEnd(event) {
  if (window.matchMedia('(max-width: 900px)').matches) return

  const endX = event.changedTouches[0]?.clientX ?? touchStartX.value
  const distance = endX - touchStartX.value

  if (Math.abs(distance) < 45) return
  goToPage(currentPage.value + (distance < 0 ? 1 : -1))
}

function lockBodyScroll() {
  if (bodyScrollLockApplied.value) return

  bodyOverflowBeforeLightbox.value = document.body.style.overflow
  document.body.style.overflow = 'hidden'
  bodyScrollLockApplied.value = true
}

function restoreBodyScrollLock() {
  if (!bodyScrollLockApplied.value) return

  document.body.style.overflow = bodyOverflowBeforeLightbox.value
  bodyScrollLockApplied.value = false
}

function openLightbox(item, index, event) {
  if (!item?.image || !lightboxItems.value.length) return

  activeLightboxIndex.value = Math.max(0, Math.min(index, lightboxItems.value.length - 1))
  activeLightboxTrigger.value = event?.currentTarget ?? null
  isLightboxOpen.value = true
  lockBodyScroll()

  nextTick(() => {
    lightboxCloseButton.value?.focus()
  })
}

function closeLightbox(restoreFocus = true) {
  if (!isLightboxOpen.value && !bodyScrollLockApplied.value) return

  isLightboxOpen.value = false
  restoreBodyScrollLock()

  const trigger = activeLightboxTrigger.value
  activeLightboxTrigger.value = null
  if (restoreFocus) {
    nextTick(() => {
      if (trigger?.isConnected) trigger.focus()
    })
  }
}

function showAdjacentImage(direction) {
  if (!lightboxItems.value.length) return

  activeLightboxIndex.value = (
    (activeLightboxIndex.value + direction) % lightboxItems.value.length
    + lightboxItems.value.length
  ) % lightboxItems.value.length
}

function trapLightboxFocus(event) {
  if (event.key !== 'Tab') return

  const focusableElements = [...(lightboxPanel.value?.querySelectorAll(
    'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
  ) ?? [])]
  const firstFocusableElement = focusableElements[0]
  const lastFocusableElement = focusableElements.at(-1)

  if (!firstFocusableElement || !lastFocusableElement) {
    event.preventDefault()
    lightboxPanel.value?.focus()
    return
  }

  if (event.shiftKey && document.activeElement === firstFocusableElement) {
    event.preventDefault()
    lastFocusableElement.focus()
    return
  }

  if (!event.shiftKey && document.activeElement === lastFocusableElement) {
    event.preventDefault()
    firstFocusableElement.focus()
  }
}

function handleLightboxKeydown(event) {
  if (!isLightboxOpen.value) return

  if (event.key === 'Tab') {
    trapLightboxFocus(event)
    return
  }

  if (event.key === 'Escape') {
    event.preventDefault()
    closeLightbox()
    return
  }

  if (event.key === 'ArrowLeft') {
    event.preventDefault()
    showAdjacentImage(-1)
    return
  }

  if (event.key === 'ArrowRight') {
    event.preventDefault()
    showAdjacentImage(1)
  }
}

function handleLightboxBackdropClick(event) {
  if (event.target === event.currentTarget) closeLightbox()
}

function handleLightboxTouchStart(event) {
  lightboxTouchStartX.value = event.changedTouches[0]?.clientX ?? 0
  lightboxTouchStartY.value = event.changedTouches[0]?.clientY ?? 0
}

function handleLightboxTouchEnd(event) {
  const touch = event.changedTouches[0]
  const endX = touch?.clientX ?? lightboxTouchStartX.value
  const endY = touch?.clientY ?? lightboxTouchStartY.value
  const distance = endX - lightboxTouchStartX.value
  const verticalDistance = endY - lightboxTouchStartY.value

  if (Math.abs(distance) < 48 || Math.abs(distance) <= Math.abs(verticalDistance)) return
  showAdjacentImage(distance < 0 ? 1 : -1)
}

onMounted(() => {
  mobileMediaQuery = window.matchMedia('(max-width: 900px)')
  syncMobileViewport()
  if (mobileMediaQuery.addEventListener) {
    mobileMediaQuery.addEventListener('change', syncMobileViewport)
  } else {
    mobileMediaQuery.addListener(syncMobileViewport)
  }
  window.addEventListener('keydown', handleLightboxKeydown)
})

onBeforeUnmount(() => {
  if (mobileMediaQuery?.removeEventListener) {
    mobileMediaQuery.removeEventListener('change', syncMobileViewport)
  } else {
    mobileMediaQuery?.removeListener(syncMobileViewport)
  }
  window.removeEventListener('keydown', handleLightboxKeydown)
  closeLightbox(false)
  restoreBodyScrollLock()
})
</script>

<template>
  <div class="production-equipment">
    <header class="production-equipment-heading" data-about-reveal>
      <div>
        <span class="kicker">{{ props.eyebrow }}</span>
        <h2>{{ props.title }}</h2>
      </div>
    </header>

    <div class="production-equipment-toolbar" data-about-reveal>
      <span>设备目录 <b>{{ String(currentPage + 1).padStart(2, '0') }}</b> / {{ String(equipmentPages.length).padStart(2, '0') }}</span>
      <div class="production-equipment-controls">
        <button type="button" aria-label="上一页设备" :disabled="!canGoPrevious" @click="goToPage(currentPage - 1)">←</button>
        <button type="button" aria-label="下一页设备" :disabled="!canGoNext" @click="goToPage(currentPage + 1)">→</button>
      </div>
    </div>

    <div
      class="production-equipment-stage"
      tabindex="0"
      aria-label="生产设备翻页区域"
      @wheel.capture="handleWheel"
      @keydown.left.prevent="goToPage(currentPage - 1)"
      @keydown.right.prevent="goToPage(currentPage + 1)"
      @touchstart.passive="handleTouchStart"
      @touchend.passive="handleTouchEnd"
    >
      <div
        class="production-equipment-track"
        :style="{ transform: `translate3d(-${currentPage * 100}%, 0, 0)` }"
      >
        <section
          v-for="(page, pageIndex) in equipmentPages"
          :key="`equipment-page-${pageIndex}`"
          class="production-equipment-page"
          :aria-hidden="currentPage !== pageIndex"
        >
          <figure
            v-for="(item, itemIndex) in page"
            :key="item.id"
            class="production-equipment-card"
            :style="{ '--card-order': itemIndex }"
            data-about-reveal
          >
            <div class="production-equipment-image">
              <button
                v-if="item.image"
                type="button"
                class="production-equipment-image-trigger"
                :tabindex="currentPage === pageIndex ? 0 : -1"
                :title="item.title"
                :aria-label="`查看${item.title}大图`"
                @click="openLightbox(item, pageIndex * pageSize + itemIndex, $event)"
              >
                <img v-if="item.image" :src="item.image" :alt="item.title" loading="lazy">
              </button>
              <div v-else class="production-equipment-placeholder" aria-label="待补充设备图片">
                <span class="production-equipment-placeholder-index">{{ String(pageIndex * pageSize + itemIndex + 1).padStart(2, '0') }}</span>
                <span>待补充设备图片</span>
              </div>
              <span class="production-equipment-code">{{ item.code }}</span>
            </div>
            <figcaption>
              <span class="production-equipment-index">{{ String(pageIndex * pageSize + itemIndex + 1).padStart(2, '0') }}</span>
              <strong>{{ item.title }}</strong>
            </figcaption>
          </figure>
        </section>
      </div>
    </div>

    <div class="production-equipment-dots" aria-label="设备页码">
      <button
        v-for="(_, pageIndex) in equipmentPages"
        :key="`equipment-dot-${pageIndex}`"
        type="button"
        :class="{ 'is-active': currentPage === pageIndex }"
        :aria-label="`跳转到第 ${pageIndex + 1} 页设备`"
        :aria-current="currentPage === pageIndex ? 'page' : undefined"
        @click="goToPage(pageIndex)"
      ></button>
    </div>

    <div v-if="false" class="production-equipment-mobile" data-about-reveal>
      <div ref="mobileEquipmentGrid" class="production-equipment-mobile-grid">
        <figure
          v-for="(item, itemIndex) in mobileVisibleItems"
          :key="item.id"
          class="production-equipment-card"
          :style="{ '--card-order': itemIndex }"
        >
          <div class="production-equipment-image">
            <button
              v-if="item.image"
              type="button"
              class="production-equipment-image-trigger"
              :title="item.title"
              :aria-label="`查看${item.title}大图`"
              @click="openLightbox(item, itemIndex, $event)"
            >
              <img v-if="item.image" :src="item.image" :alt="item.title" loading="lazy">
            </button>
            <div v-else class="production-equipment-placeholder" aria-label="待补充设备图片">
              <span class="production-equipment-placeholder-index">{{ String(itemIndex + 1).padStart(2, '0') }}</span>
              <span>待补充设备图片</span>
            </div>
            <span class="production-equipment-code">{{ item.code }}</span>
          </div>
          <figcaption>
            <span class="production-equipment-index">{{ String(itemIndex + 1).padStart(2, '0') }}</span>
            <strong>{{ item.title }}</strong>
          </figcaption>
        </figure>
      </div>

      <button
        v-if="hasMoreMobileItems"
        ref="mobileDisclosureButton"
        type="button"
        class="production-equipment-mobile-disclosure"
        :aria-label="`加载更多设备，剩余 ${mobileRemainingCount} 台`"
        @click="showMoreMobileEquipment"
      >
        加载更多设备（剩余 {{ mobileRemainingCount }} 台）
      </button>
      <button
        v-else-if="props.items.length > pageSize"
        ref="mobileDisclosureButton"
        type="button"
        class="production-equipment-mobile-disclosure"
        @click="collapseMobileEquipment"
      >
        收起设备
      </button>
    </div>

    <Transition name="equipment-lightbox">
      <div
        v-if="isLightboxOpen"
        class="equipment-lightbox"
        role="dialog"
        aria-modal="true"
        aria-labelledby="equipment-lightbox-title"
        aria-describedby="equipment-lightbox-caption"
        @click="handleLightboxBackdropClick"
      >
        <div ref="lightboxPanel" class="equipment-lightbox-panel" tabindex="-1" @click.stop>
          <header class="equipment-lightbox-header">
            <h2 id="equipment-lightbox-title">{{ activeLightboxItem.title }}</h2>
            <button
              ref="lightboxCloseButton"
              type="button"
              class="equipment-lightbox-close"
              aria-label="关闭大图"
              @click="closeLightbox"
            >
              ×
            </button>
          </header>

          <div
            class="equipment-lightbox-media"
            @touchstart.passive="handleLightboxTouchStart"
            @touchend.passive="handleLightboxTouchEnd"
          >
            <button
              type="button"
              class="equipment-lightbox-nav equipment-lightbox-nav--previous"
              aria-label="上一张设备图片"
              @click="showAdjacentImage(-1)"
            >
              ←
            </button>
            <img
              v-if="activeLightboxItem.image"
              :src="activeLightboxItem.image"
              :title="activeLightboxItem.title"
              :alt="activeLightboxItem.title"
            >
            <div v-else class="equipment-lightbox-placeholder" aria-label="该设备暂无大图">
              <span>该设备暂无大图</span>
            </div>
            <button
              type="button"
              class="equipment-lightbox-nav equipment-lightbox-nav--next"
              aria-label="下一张设备图片"
              @click="showAdjacentImage(1)"
            >
              →
            </button>
          </div>

          <p id="equipment-lightbox-caption" class="equipment-lightbox-caption">
            {{ activeLightboxItem.title }}
          </p>
        </div>
      </div>
    </Transition>
  </div>
</template>

<style scoped>
.production-equipment {
  width: min(100%, 1080px);
  margin: 0 auto;
  color: #10324f;
}

.production-equipment-heading {
  display: flex;
  align-items: end;
  justify-content: space-between;
  gap: 32px;
  margin-bottom: 18px;
}

.production-equipment-heading h2 {
  margin: 8px 0 0;
  color: #10324f;
  font-size: clamp(2rem, 4vw, 3.4rem);
  letter-spacing: -.045em;
  line-height: 1.05;
}

.production-equipment-heading p {
  max-width: 410px;
  margin: 0 0 4px;
  color: #5c7890;
  font-size: 14px;
  line-height: 1.7;
  text-align: right;
}

.production-equipment-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 12px;
  color: #6f8da5;
  font: 11px/1.2 'DM Mono', monospace;
  letter-spacing: .08em;
  text-transform: uppercase;
}

.production-equipment-toolbar b {
  color: #1687d9;
  font-weight: 600;
}

.production-equipment-controls {
  display: flex;
  gap: 8px;
}

.production-equipment-controls button {
  display: grid;
  width: 30px;
  height: 30px;
  padding: 0;
  place-items: center;
  border: 1px solid rgba(22, 135, 217, .25);
  border-radius: 50%;
  color: #1687d9;
  background: #fff;
  cursor: pointer;
  font-size: 16px;
  transition: color 180ms ease, background 180ms ease, transform 180ms ease;
}

.production-equipment-controls button:hover:not(:disabled) {
  color: #fff;
  background: #1687d9;
  transform: translateY(-2px);
}

.production-equipment-controls button:disabled {
  cursor: not-allowed;
  opacity: .3;
}

.production-equipment-stage {
  overflow: hidden;
  outline: none;
  overscroll-behavior: contain;
}

.production-equipment-stage:focus-visible {
  border-radius: 8px;
  box-shadow: 0 0 0 3px rgba(22, 135, 217, .2);
}

.production-equipment-track {
  display: flex;
  transition: none;
  will-change: transform;
}

.production-equipment-page {
  display: grid;
  flex: 0 0 100%;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 14px 24px;
  min-width: 0;
}

.production-equipment-card {
  min-width: 0;
  margin: 0;
  border-top: 1px solid rgba(22, 135, 217, .18);
  padding-top: 12px;
  transform-origin: left center;
  backface-visibility: hidden;
  perspective: 900px;
}

.production-equipment-page[aria-hidden='false'] .production-equipment-card {
  animation: equipment-card-flip-in 620ms cubic-bezier(.2, .75, .2, 1) both;
  animation-delay: calc(var(--card-order) * 80ms);
}

@keyframes equipment-card-flip-in {
  from {
    opacity: 0;
    transform: perspective(900px) rotateY(-88deg) translateX(-10px);
  }

  to {
    opacity: 1;
    transform: perspective(900px) rotateY(0) translateX(0);
  }
}

.production-equipment-image {
  position: relative;
  overflow: hidden;
  aspect-ratio: 4 / 3;
  background: linear-gradient(135deg, #eef7fd, #dbeef9);
}

.production-equipment-image-trigger {
  display: block;
  width: 100%;
  height: 100%;
  padding: 0;
  border: 0;
  background: transparent;
  cursor: zoom-in;
  text-align: left;
}

.production-equipment-image-trigger:focus-visible {
  outline: 3px solid rgba(22, 135, 217, .72);
  outline-offset: -3px;
}

.production-equipment-image::after {
  position: absolute;
  inset: auto 0 0;
  height: 38%;
  background: linear-gradient(180deg, transparent, rgba(9, 46, 76, .4));
  content: '';
  pointer-events: none;
}

.production-equipment-image img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 420ms cubic-bezier(.2, .7, .2, 1), filter 420ms ease;
}

.production-equipment-card:hover img {
  filter: saturate(1.05);
  transform: scale(1.035);
}

.production-equipment-placeholder {
  display: grid;
  place-items: center;
  align-content: center;
  gap: 8px;
  height: 100%;
  color: #6091b0;
  font-size: 12px;
  letter-spacing: .08em;
}

.production-equipment-placeholder-index {
  color: rgba(22, 135, 217, .22);
  font: 600 clamp(2.5rem, 5vw, 4.6rem)/1 'DM Mono', monospace;
  letter-spacing: -.08em;
}

.production-equipment-code {
  position: absolute;
  right: 14px;
  bottom: 12px;
  z-index: 1;
  color: rgba(255, 255, 255, .88);
  font: 10px/1.2 'DM Mono', monospace;
  letter-spacing: .12em;
}

.production-equipment-card figcaption {
  display: flex;
  align-items: baseline;
  gap: 12px;
  padding-top: 10px;
}

.production-equipment-index {
  color: #1687d9;
  font: 11px/1 'DM Mono', monospace;
  letter-spacing: .08em;
}

.production-equipment-card figcaption strong {
  color: #164d72;
  font-size: clamp(15px, 1.3vw, 18px);
  font-weight: 600;
}

.production-equipment-dots {
  display: flex;
  justify-content: center;
  gap: 7px;
  margin-top: 16px;
}

.production-equipment-dots button {
  width: 6px;
  height: 6px;
  padding: 0;
  border: 0;
  border-radius: 50%;
  background: transparent;
  cursor: pointer;
  transition: none;
}

.production-equipment-dots button::before {
  content: '';
  display: block;
  width: 22px;
  height: 6px;
  border-radius: 6px;
  background: rgba(22, 135, 217, .22);
  transform: scaleX(.2727);
  transform-origin: center;
  transition: transform 180ms ease, background 180ms ease;
}

.production-equipment-dots button.is-active::before {
  transform: scaleX(1);
  background: #1687d9;
}

.equipment-lightbox {
  position: fixed;
  inset: 0;
  z-index: 1000;
  display: grid;
  padding: clamp(10px, 3vw, 36px);
  place-items: center;
  background: rgba(7, 35, 59, .78);
  overscroll-behavior: contain;
}

.equipment-lightbox-panel {
  display: flex;
  flex-direction: column;
  width: min(100%, 1000px);
  max-height: min(900px, calc(100dvh - 20px));
  overflow: hidden;
  border: 1px solid rgba(22, 135, 217, .2);
  border-radius: 16px;
  background: #fff;
  box-shadow: 0 24px 80px rgba(3, 31, 54, .34);
}

.equipment-lightbox-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 14px 16px 14px 20px;
  border-bottom: 1px solid rgba(22, 135, 217, .14);
}

.equipment-lightbox-header h2 {
  margin: 0;
  color: #10324f;
  font-size: clamp(16px, 2vw, 22px);
  line-height: 1.3;
}

.equipment-lightbox-close,
.equipment-lightbox-nav {
  display: grid;
  min-width: 44px;
  min-height: 44px;
  padding: 0;
  place-items: center;
  border: 1px solid rgba(22, 135, 217, .25);
  border-radius: 50%;
  color: #1687d9;
  background: #fff;
  cursor: pointer;
  font-size: 22px;
  line-height: 1;
  transition: color 180ms ease, background 180ms ease, transform 180ms ease;
}

.equipment-lightbox-close:hover,
.equipment-lightbox-nav:hover {
  color: #fff;
  background: #1687d9;
}

.equipment-lightbox-close:focus-visible,
.equipment-lightbox-nav:focus-visible {
  outline: 3px solid rgba(22, 135, 217, .32);
  outline-offset: 2px;
}

.equipment-lightbox-media {
  position: relative;
  display: grid;
  min-height: 0;
  flex: 1 1 auto;
  padding: clamp(16px, 4vw, 42px);
  place-items: center;
  background: linear-gradient(135deg, #eef7fd, #dbeef9);
  touch-action: pan-y;
}

.equipment-lightbox-media img {
  display: block;
  max-width: 100%;
  max-height: min(72vh, 720px);
  width: auto;
  height: auto;
  object-fit: contain;
  user-select: none;
}

.equipment-lightbox-placeholder {
  display: grid;
  min-height: 220px;
  place-items: center;
  color: #6091b0;
  font-size: 14px;
}

.equipment-lightbox-nav {
  position: absolute;
  top: 50%;
  z-index: 1;
  transform: translateY(-50%);
}

.equipment-lightbox-nav--previous {
  left: 12px;
}

.equipment-lightbox-nav--next {
  right: 12px;
}

.equipment-lightbox-caption {
  margin: 0;
  padding: 12px 20px 16px;
  color: #164d72;
  font-size: 15px;
  line-height: 1.5;
  text-align: center;
}

.equipment-lightbox-enter-active,
.equipment-lightbox-leave-active {
  transition: opacity 180ms ease;
}

.equipment-lightbox-enter-active .equipment-lightbox-panel,
.equipment-lightbox-leave-active .equipment-lightbox-panel {
  transition: transform 220ms ease;
}

.equipment-lightbox-enter-from,
.equipment-lightbox-leave-to {
  opacity: 0;
}

.equipment-lightbox-enter-from .equipment-lightbox-panel,
.equipment-lightbox-leave-to .equipment-lightbox-panel {
  transform: translateY(12px) scale(.98);
}

@media (max-width: 900px) {
  .production-equipment-toolbar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin: 0 0 10px;
    font-size: 12px;
  }

  .production-equipment-dots {
    display: flex;
    justify-content: center;
    margin-top: 12px;
  }

  .production-equipment-stage {
    overflow: hidden;
  }

  .production-equipment-heading {
    align-items: start;
    flex-direction: column;
    gap: 12px;
  }

  .production-equipment-heading p {
    max-width: 520px;
    text-align: left;
  }

  .production-equipment-mobile {
    display: grid;
    gap: 12px;
  }

  .production-equipment-mobile-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 12px;
  }

  .production-equipment-mobile .production-equipment-card {
    min-width: 0;
  }

  .production-equipment-mobile .production-equipment-image {
    min-height: 0;
    aspect-ratio: 4 / 3;
  }

  .production-equipment-mobile-disclosure {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 100%;
    min-height: 48px;
    padding: 10px 16px;
    border: 1px solid rgba(22, 135, 217, .3);
    border-radius: 4px;
    background: #fff;
    color: #0c6fb8;
    cursor: pointer;
    font: 650 14px/1.35 inherit;
  }

  .production-equipment-mobile-disclosure:focus-visible {
    outline: 3px solid rgba(22, 135, 217, .28);
    outline-offset: 2px;
  }
}

@media (max-width: 640px) {
  .production-equipment-page {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 16px 14px;
  }

  .production-equipment-card figcaption {
    align-items: flex-start;
    flex-direction: column;
    gap: 5px;
  }

  .production-equipment-card figcaption strong {
    font-size: 14px;
  }

  .equipment-lightbox-media {
    padding: 48px 44px;
  }

  .equipment-lightbox-media img {
    max-height: calc(100dvh - 170px);
  }

  .equipment-lightbox-nav--previous {
    left: 6px;
  }

  .equipment-lightbox-nav--next {
    right: 6px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .production-equipment-track,
  .production-equipment-image img,
  .production-equipment-controls button,
  .production-equipment-dots button::before {
    transition: none;
  }

  .equipment-lightbox-enter-active,
  .equipment-lightbox-leave-active,
  .equipment-lightbox-enter-active .equipment-lightbox-panel,
  .equipment-lightbox-leave-active .equipment-lightbox-panel {
    transition: none;
  }

  .production-equipment-page[aria-hidden='false'] .production-equipment-card {
    animation: none;
  }
}
</style>
