<script setup>
import { computed, ref } from 'vue'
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
  description: {
    type: String,
    default: '从导体加工到成缆装配，设备阵列记录黄鹤线缆稳定、连续的制造能力。',
  },
})

const pageSize = 6
const currentPage = ref(0)
const touchStartX = ref(0)
const wheelLocked = ref(false)

const equipmentPages = computed(() => {
  const pages = []
  for (let index = 0; index < props.items.length; index += pageSize) {
    pages.push(props.items.slice(index, index + pageSize))
  }
  return pages
})

const canGoPrevious = computed(() => currentPage.value > 0)
const canGoNext = computed(() => currentPage.value < equipmentPages.value.length - 1)

function goToPage(page) {
  currentPage.value = Math.max(0, Math.min(page, equipmentPages.value.length - 1))
}

function handleWheel(event) {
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
  touchStartX.value = event.changedTouches[0]?.clientX ?? 0
}

function handleTouchEnd(event) {
  const endX = event.changedTouches[0]?.clientX ?? touchStartX.value
  const distance = endX - touchStartX.value

  if (Math.abs(distance) < 45) return
  goToPage(currentPage.value + (distance < 0 ? 1 : -1))
}
</script>

<template>
  <div class="production-equipment">
    <header class="production-equipment-heading" data-about-reveal>
      <div>
        <span class="kicker">{{ props.eyebrow }}</span>
        <h2>{{ props.title }}</h2>
      </div>
      <p>{{ props.description }}</p>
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
              <img v-if="item.image" :src="item.image" :alt="item.title" loading="lazy">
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
  background: rgba(22, 135, 217, .22);
  cursor: pointer;
  transition: width 180ms ease, border-radius 180ms ease, background 180ms ease;
}

.production-equipment-dots button.is-active {
  width: 22px;
  border-radius: 6px;
  background: #1687d9;
}

@media (max-width: 900px) {
  .production-equipment-heading {
    align-items: start;
    flex-direction: column;
    gap: 12px;
  }

  .production-equipment-heading p {
    max-width: 520px;
    text-align: left;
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
}

@media (prefers-reduced-motion: reduce) {
  .production-equipment-track,
  .production-equipment-image img,
  .production-equipment-controls button,
  .production-equipment-dots button {
    transition: none;
  }

  .production-equipment-page[aria-hidden='false'] .production-equipment-card {
    animation: none;
  }
}
</style>
