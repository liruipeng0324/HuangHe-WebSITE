<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { createGsapContext, gsap, prefersReducedMotion } from '../animations/gsap.js'
import { useSiteContent } from '../composables/useSiteContent.js'
import { adaptApplicationScenario } from '../data/applicationScenarios.js'

const props = defineProps({
  context: { type: String, default: 'home' },
  activeScenario: { type: String, default: '' },
})

const emit = defineEmits(['select-scenario', 'overlay-change'])

const sectionRef = ref(null)
const siteContent = useSiteContent()
const internalActiveKey = ref('')
const reducedMotion = ref(false)
const isMobileViewport = ref(typeof window !== 'undefined' && window.matchMedia('(max-width: 900px)').matches)
const activeLayerIndex = ref(0)
const backgroundLayers = ref([
  { key: 'base', image: '/cable-assets/application-scenarios/01-power-transmission.png', objectPosition: '55% center' },
  { key: '', image: '', objectPosition: 'center' },
])
let ctx = null
let backgroundTimeline = null
let headerOverlayActive = false
let backgroundRequestId = 0
let productScrollTimer = null
let mobileMediaQuery = null

const applicationScenarios = computed(() => (
  Array.isArray(siteContent.content.applicationScenarios)
    ? siteContent.content.applicationScenarios.map(adaptApplicationScenario).filter(Boolean)
    : []
))

const selectedScenarioKey = computed(() => (
  internalActiveKey.value
  || props.activeScenario
  || (isMobileViewport.value ? applicationScenarios.value[0]?.key : '')
))
const sectionTitle = computed(() => '应用场景')
const sectionIntro = computed(() => 'Application Scenarios')

function backgroundElements() {
  return sectionRef.value
    ? [...sectionRef.value.querySelectorAll('.application-scenarios-background-layer')]
    : []
}

function findScenario(key) {
  return applicationScenarios.value.find((scenario) => scenario.key === key)
}

function animateBackground(scenario) {
  if (!scenario || !sectionRef.value) return
  if (backgroundLayers.value[activeLayerIndex.value]?.key === scenario.key) return

  const requestId = ++backgroundRequestId
  const outgoingLayerIndex = activeLayerIndex.value
  const nextLayerIndex = activeLayerIndex.value === 0 ? 1 : 0
  backgroundLayers.value[nextLayerIndex] = {
    key: scenario.key,
    image: scenario.image,
    objectPosition: scenario.objectPosition,
  }

  nextTick(() => {
    if (requestId !== backgroundRequestId) return
    const layers = backgroundElements()
    const incoming = layers[nextLayerIndex]
    const outgoing = layers[outgoingLayerIndex]
    if (!incoming || !outgoing) return

    backgroundTimeline?.kill()
    gsap.killTweensOf(layers)

    if (reducedMotion.value) {
      gsap.set(incoming, { opacity: 0.9 })
      gsap.set(outgoing, { opacity: 0.08 })
      activeLayerIndex.value = nextLayerIndex
      return
    }

    backgroundTimeline = gsap.timeline({ defaults: { ease: 'power3.out' } })
    backgroundTimeline
      .set(incoming, { opacity: 0 })
      .to(incoming, { opacity: 0.9, duration: 0.68 }, 0)
      .to(outgoing, { opacity: 0.08, duration: 0.56 }, 0)
    activeLayerIndex.value = nextLayerIndex
  })
}

function updateHeaderOverlay() {
  if (!sectionRef.value) return
  const rect = sectionRef.value.getBoundingClientRect()
  const headerLine = window.innerWidth <= 900 ? 64 : 76
  const nextActive = rect.top <= headerLine && rect.bottom > headerLine
  if (nextActive === headerOverlayActive) return
  headerOverlayActive = nextActive
  emit('overlay-change', nextActive)
}

function activateScenario(key) {
  const scenario = findScenario(key)
  if (!scenario) return
  if (selectedScenarioKey.value === key) return
  internalActiveKey.value = key
  animateBackground(scenario)
}

function clearScenario(event) {
  if (isMobileViewport.value) return
  if (event?.relatedTarget && sectionRef.value?.contains(event.relatedTarget)) return

  internalActiveKey.value = props.context === 'products' ? props.activeScenario : ''
  const fallbackScenario = internalActiveKey.value
    ? findScenario(internalActiveKey.value)
    : applicationScenarios.value[0]
  if (fallbackScenario) animateBackground(fallbackScenario)
}

function handleScenarioEntryClick(event, key) {
  if (!isMobileViewport.value) {
    event.preventDefault()
    chooseScenario(key)
    return
  }

  if (selectedScenarioKey.value !== key) {
    event.preventDefault()
    activateScenario(key)
    event.currentTarget?.scrollIntoView({
      behavior: reducedMotion.value ? 'auto' : 'smooth',
      block: 'nearest',
      inline: 'nearest',
    })
    return
  }

  if (props.context === 'home' && !event.target.closest('.application-scenarios-entry-cta')) {
    event.preventDefault()
    return
  }

  event.preventDefault()
  chooseScenario(key)
}

function syncMobileViewport(event) {
  isMobileViewport.value = event?.matches ?? mobileMediaQuery?.matches ?? false
  if (!isMobileViewport.value) return
  const scenario = findScenario(selectedScenarioKey.value) || applicationScenarios.value[0]
  if (scenario) {
    internalActiveKey.value = scenario.key
    animateBackground(scenario)
  }
}

function chooseScenario(key) {
  internalActiveKey.value = key
  emit('select-scenario', key)

  if (props.context === 'home') {
    window.location.href = `/products/?scenario=${key}#product-system`
    return
  }

  window.clearTimeout(productScrollTimer)
  productScrollTimer = window.setTimeout(() => {
    document.querySelector('#product-system')?.scrollIntoView({
      behavior: reducedMotion.value ? 'auto' : 'smooth',
      block: 'start',
    })
  }, 80)
}

watch(() => props.activeScenario, (key) => {
  if (!key) {
    if (props.context === 'products') internalActiveKey.value = ''
    return
  }

  internalActiveKey.value = key
  animateBackground(findScenario(key))
})

onMounted(() => {
  reducedMotion.value = prefersReducedMotion()
  mobileMediaQuery = window.matchMedia('(max-width: 900px)')
  mobileMediaQuery.addEventListener?.('change', syncMobileViewport)
  ctx = createGsapContext(sectionRef.value, () => {
    gsap.set(sectionRef.value?.querySelectorAll('.application-scenarios-entry'), { opacity: 1 })
  })

  nextTick(() => syncMobileViewport(mobileMediaQuery))

  window.addEventListener('scroll', updateHeaderOverlay, { passive: true })
  window.addEventListener('resize', updateHeaderOverlay)
  nextTick(updateHeaderOverlay)
})

onBeforeUnmount(() => {
  backgroundRequestId += 1
  backgroundTimeline?.kill()
  gsap.killTweensOf(backgroundElements())
  ctx?.revert()
  window.removeEventListener('scroll', updateHeaderOverlay)
  window.removeEventListener('resize', updateHeaderOverlay)
  window.clearTimeout(productScrollTimer)
  mobileMediaQuery?.removeEventListener?.('change', syncMobileViewport)
  if (headerOverlayActive) emit('overlay-change', false)
})
</script>

<template>
  <section
    ref="sectionRef"
    class="application-scenarios"
    :class="[`application-scenarios--${context}`, { 'has-selection': Boolean(selectedScenarioKey) }]"
    aria-labelledby="application-scenarios-title"
  >
    <div class="application-scenarios-background" aria-hidden="true">
      <img
        v-for="(layer, index) in backgroundLayers"
        :key="`${layer.key}-${index}`"
        class="application-scenarios-background-layer"
        :class="{ 'is-visible': index === activeLayerIndex }"
        :src="layer.image || undefined"
        alt=""
        decoding="async"
        :style="{ objectPosition: layer.objectPosition || 'center' }"
      />
      <div class="application-scenarios-background-wash"></div>
    </div>

    <div class="application-scenarios-shell">
      <header class="application-scenarios-heading">
        <p class="application-scenarios-eyebrow">APPLICATION SCENARIOS</p>
        <h2 id="application-scenarios-title">{{ sectionTitle }}</h2>
        <p>{{ sectionIntro }}</p>
      </header>

      <div
        class="application-scenarios-grid"
        aria-label="应用场景入口"
      >
        <component
          :is="context === 'home' ? 'a' : 'button'"
          v-for="scenario in applicationScenarios"
          :key="scenario.key"
          class="application-scenarios-entry"
          :class="{ 'is-active': selectedScenarioKey === scenario.key }"
          :href="context === 'home' ? `/products/?scenario=${scenario.key}#product-system` : undefined"
          :type="context === 'products' ? 'button' : undefined"
          :aria-label="`${scenario.title}：${scenario.description}`"
          :aria-expanded="selectedScenarioKey === scenario.key"
          :aria-pressed="context === 'products' ? selectedScenarioKey === scenario.key : undefined"
          @pointerenter="activateScenario(scenario.key)"
          @focusin="activateScenario(scenario.key)"
          @pointerleave="clearScenario"
          @focusout="clearScenario"
          @keydown.space.prevent="chooseScenario(scenario.key)"
          @click="handleScenarioEntryClick($event, scenario.key)"
        >
          <span class="application-scenarios-entry-index" aria-hidden="true">0{{ scenario.index }}</span>
          <span class="application-scenarios-entry-icon" aria-hidden="true">
            <svg
              :viewBox="scenario.icon.viewBox"
              fill="none"
              stroke="currentColor"
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="1.45"
            >
              <path v-for="path in scenario.icon.paths" :key="path" :d="path"></path>
            </svg>
          </span>
          <span class="application-scenarios-entry-content">
            <small>{{ scenario.accentLabel }}</small>
            <strong>{{ scenario.title }}</strong>
            <em>{{ scenario.englishTitle }}</em>
            <span class="application-scenarios-entry-description">{{ scenario.description }}</span>
          </span>
          <span class="application-scenarios-entry-arrow" aria-hidden="true">↗</span>
          <span
            v-if="context === 'home'"
            class="application-scenarios-entry-cta"
            aria-hidden="true"
          >查看产品 <span>→</span></span>
        </component>
      </div>
    </div>
  </section>
</template>

<style scoped>
.application-scenarios {
  position: relative;
  isolation: isolate;
  min-height: 100vh;
  min-height: 100dvh;
  overflow: hidden;
  color: #fff;
  padding: 0 !important;
  background: #061a2d !important;
}

.application-scenarios--products {
  min-height: 100dvh;
  margin-top: 0 !important;
  padding: 0 !important;
}

.application-scenarios-background,
.application-scenarios-background-layer,
.application-scenarios-background-wash {
  position: absolute;
  inset: 0;
  pointer-events: none;
}

.application-scenarios-background {
  z-index: -3;
  overflow: hidden;
  background: #061a2d;
}

.application-scenarios-background-layer {
  width: 100%;
  height: 100%;
  object-fit: cover;
  filter: saturate(.9) contrast(1.04);
  opacity: 0;
  transform: scale(1.02);
  will-change: opacity;
}

.application-scenarios-background-layer.is-visible {
  opacity: .9;
}

.application-scenarios-background-wash {
  z-index: 1;
  background:
    linear-gradient(90deg, rgba(5, 22, 38, .62), rgba(7, 34, 57, .22) 46%, rgba(5, 22, 38, .56)),
    linear-gradient(180deg, rgba(3, 17, 30, .48), rgba(4, 28, 47, .08) 48%, rgba(3, 16, 28, .58));
}

.application-scenarios-shell {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  min-height: 100vh;
  min-height: 100dvh;
  padding: clamp(122px, 16vh, 166px) 0 0 !important;
  border: 0 !important;
  border-radius: 0 !important;
  background: transparent !important;
  box-shadow: none !important;
}

.application-scenarios-shell::before {
  content: none !important;
}

.application-scenarios-heading {
  position: relative;
  z-index: 3;
  width: min(100% - 48px, 1180px);
  margin: 0 auto;
  pointer-events: none;
  text-align: center;
}

.application-scenarios-eyebrow {
  margin: 0 0 16px;
  color: rgba(220, 239, 251, .76);
  font: 11px/1.4 'DM Mono', monospace;
  letter-spacing: .18em;
}

.application-scenarios-heading h2 {
  margin: 0;
  color: #fff;
  font-size: clamp(40px, 5.4vw, 76px);
  font-weight: 700;
  letter-spacing: -.08em;
  line-height: 1;
}

.application-scenarios-heading > p:last-child {
  display: block !important;
  max-width: 44ch;
  margin: 18px auto 0;
  color: rgba(225, 239, 249, .8);
  font-size: 14px;
  line-height: 1.8;
}

.application-scenarios-grid {
  position: absolute;
  inset: 0;
  z-index: 2;
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  gap: 0 !important;
  min-height: 0;
  margin-top: 0 !important;
}

.application-scenarios-entry {
  position: relative;
  display: flex;
  min-width: 0;
  min-height: 100%;
  flex-direction: column;
  align-items: center;
  justify-content: flex-end;
  padding: 128px clamp(16px, 2.25vw, 34px) clamp(34px, 5vh, 66px);
  border: 0;
  border-right: 1px solid rgba(213, 235, 249, .2);
  color: #fff;
  background: rgba(4, 23, 40, .12);
  cursor: pointer;
  overflow: hidden;
  text-align: center;
  text-decoration: none;
  transition:
    background-color .68s cubic-bezier(.16, 1, .3, 1),
    border-color .45s ease,
    color .45s ease;
}

.application-scenarios-entry:last-child {
  border-right: 0;
}

.application-scenarios-entry::before {
  content: '';
  position: absolute;
  inset: 0;
  z-index: -1;
  background: linear-gradient(180deg, rgba(8, 53, 86, .12), rgba(7, 48, 80, .92));
  opacity: 0;
  transform: translateY(10%);
  transition: opacity .68s cubic-bezier(.16, 1, .3, 1), transform .68s cubic-bezier(.16, 1, .3, 1);
}

.application-scenarios-entry:hover,
.application-scenarios-entry:focus-visible,
.application-scenarios-entry.is-active {
  z-index: 2;
  background: #0b3556;
  border-color: rgba(236, 247, 255, .42);
}

.application-scenarios-entry:hover::before,
.application-scenarios-entry:focus-visible::before,
.application-scenarios-entry.is-active::before {
  opacity: 1;
  transform: translateY(0);
}

.application-scenarios-entry:focus-visible {
  outline: 3px solid rgba(255, 255, 255, .9);
  outline-offset: -3px;
}

.application-scenarios-entry-index {
  position: absolute;
  top: 28px;
  left: clamp(16px, 2.25vw, 34px);
  color: rgba(222, 240, 251, .58);
  font: 11px 'DM Mono', monospace;
  letter-spacing: .12em;
}

.application-scenarios-entry-icon {
  display: grid;
  width: 36px;
  height: 36px;
  margin-bottom: 22px;
  place-items: center;
  color: #fff;
  transform-origin: center bottom;
  transition: transform .68s cubic-bezier(.16, 1, .3, 1);
}

.application-scenarios-entry-icon svg {
  width: 100%;
  height: 100%;
}

.application-scenarios-entry-content {
  position: relative;
  display: flex;
  width: 100%;
  min-width: 0;
  flex-direction: column;
  align-items: center;
  transition: transform .68s cubic-bezier(.16, 1, .3, 1);
}

.application-scenarios-entry:hover .application-scenarios-entry-icon,
.application-scenarios-entry:focus-visible .application-scenarios-entry-icon,
.application-scenarios-entry.is-active .application-scenarios-entry-icon,
.application-scenarios-entry:hover .application-scenarios-entry-content,
.application-scenarios-entry:focus-visible .application-scenarios-entry-content,
.application-scenarios-entry.is-active .application-scenarios-entry-content {
  transform: translateY(clamp(-430px, -42vh, -300px));
}

.application-scenarios-entry:hover .application-scenarios-entry-icon,
.application-scenarios-entry:focus-visible .application-scenarios-entry-icon,
.application-scenarios-entry.is-active .application-scenarios-entry-icon {
  transform: translateY(clamp(-430px, -42vh, -300px)) scale(1.44);
}

.application-scenarios-entry-content small {
  margin-bottom: 12px;
  color: rgba(210, 234, 249, .72);
  font: 10px 'DM Mono', monospace;
  letter-spacing: .14em;
}

.application-scenarios-entry-content strong {
  max-width: 10em;
  color: #fff;
  font-size: clamp(17px, 1.5vw, 23px);
  font-weight: 600;
  line-height: 1.38;
}

.application-scenarios-entry-content em {
  max-width: 14em;
  margin-top: 9px;
  color: rgba(207, 231, 245, .72);
  font: normal 10px/1.45 'DM Mono', monospace;
  letter-spacing: .04em;
}

.application-scenarios-entry-description {
  position: absolute;
  top: 100%;
  left: 50%;
  width: min(25em, 100%);
  max-width: 25em;
  margin-top: 16px;
  color: rgba(238, 247, 252, .86);
  font-size: 12px;
  line-height: 1.75;
  opacity: 0;
  transform: translate(-50%, 12px);
  visibility: hidden;
  transition: opacity .45s ease, transform .68s cubic-bezier(.16, 1, .3, 1), visibility 0s linear .68s;
}

.application-scenarios-entry:hover .application-scenarios-entry-description,
.application-scenarios-entry:focus-visible .application-scenarios-entry-description,
.application-scenarios-entry.is-active .application-scenarios-entry-description {
  opacity: 1;
  transform: translate(-50%, 0);
  visibility: visible;
  transition-delay: .12s, .12s, 0s;
}

.application-scenarios-entry-arrow {
  position: absolute;
  top: 27px;
  right: clamp(16px, 2.25vw, 34px);
  color: rgba(219, 239, 250, .82);
  font-size: 20px;
  line-height: 1;
  opacity: .7;
  transform: translate(0, 0);
  transition: opacity .45s ease, transform .68s cubic-bezier(.16, 1, .3, 1);
}

.application-scenarios-entry:hover .application-scenarios-entry-arrow,
.application-scenarios-entry:focus-visible .application-scenarios-entry-arrow,
.application-scenarios-entry.is-active .application-scenarios-entry-arrow {
  opacity: 1;
  transform: translate(3px, -3px);
}

.application-scenarios-entry-cta {
  position: absolute;
  right: 22px;
  bottom: 28px;
  left: 22px;
  display: none;
  min-height: 44px;
  align-items: center;
  justify-content: space-between;
  border-top: 1px solid rgba(232, 246, 255, .34);
  color: #fff;
  font-size: 13px;
  font-weight: 600;
}

@media (max-width: 900px) {
  .application-scenarios {
    --scenario-panel-collapsed: 42px;
    --scenario-panel-expanded: min(68vw, 292px);
    min-height: 100vh;
    min-height: 100svh;
  }

  .application-scenarios-shell {
    min-height: 100vh;
    min-height: 100svh;
    padding: calc(var(--hh-mobile-header-height, 90px) + 36px) 0 0 !important;
  }

  .application-scenarios-heading {
    width: calc(100% - 40px);
    margin: 0 20px;
    text-align: left;
  }

  .application-scenarios-heading h2 {
    max-width: 11em;
    font-size: clamp(34px, 12vw, 56px);
  }

  .application-scenarios-heading > p:last-child {
    max-width: 34ch;
    margin: 14px 0 0;
    font-size: 13px;
  }

  .application-scenarios-grid {
    position: absolute;
    inset: 0;
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
    grid-template-rows: repeat(3, minmax(0, 1fr)) !important;
    min-height: 0;
    gap: 6px !important;
    padding: 230px 16px 18px;
    overflow: hidden;
    scrollbar-width: none;
    transition: none;
  }

  .application-scenarios-grid::-webkit-scrollbar {
    display: none;
  }

  .application-scenarios-entry {
    min-width: 0;
    min-height: 0;
    align-items: flex-start;
    justify-content: flex-start;
    padding: 16px;
    border-right: 1px solid rgba(213, 235, 249, .24);
    border-bottom: 1px solid rgba(213, 235, 249, .24);
    background: transparent !important;
    text-align: left;
    transition: border-color .32s ease;
  }

  .application-scenarios-entry.is-active {
    min-width: 0;
    padding: 16px;
    text-align: left;
  }

  .application-scenarios-entry:nth-child(even) {
    border-right: 0;
  }

  .application-scenarios-entry:nth-last-child(-n + 2) {
    border-bottom: 0;
  }

  .application-scenarios-entry:hover,
  .application-scenarios-entry:focus-visible,
  .application-scenarios-entry.is-active {
    background: transparent;
  }

  .application-scenarios-entry:hover::before,
  .application-scenarios-entry:focus-visible::before,
  .application-scenarios-entry.is-active::before {
    display: none;
  }

  .application-scenarios-entry-content {
    align-items: flex-start;
    transform: none !important;
  }

  .application-scenarios-entry:not(.is-active) .application-scenarios-entry-content small,
  .application-scenarios-entry:not(.is-active) .application-scenarios-entry-content em,
  .application-scenarios-entry:not(.is-active) .application-scenarios-entry-description,
  .application-scenarios-entry:not(.is-active) .application-scenarios-entry-icon {
    display: none;
  }

  .application-scenarios-entry:not(.is-active) .application-scenarios-entry-content strong {
    max-width: 100%;
    font-size: 15px;
    letter-spacing: 0;
    line-height: 1.3;
    writing-mode: horizontal-tb;
  }

  .application-scenarios-entry.is-active .application-scenarios-entry-content {
    align-items: flex-start;
    text-shadow: 0 2px 12px rgba(2, 17, 30, .72);
  }

  .application-scenarios-entry.is-active .application-scenarios-entry-icon {
    display: grid;
    width: 24px;
    height: 24px;
    margin-bottom: 8px;
  }

  .application-scenarios-entry-content em {
    display: none;
  }

  .application-scenarios-entry-description {
    position: static;
    width: 100%;
    margin-top: 16px;
    display: -webkit-box;
    overflow: hidden;
    font-size: 11px;
    line-height: 1.45;
    opacity: 1;
    transform: none;
    visibility: visible;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 3;
  }

  .application-scenarios-entry:hover .application-scenarios-entry-description,
  .application-scenarios-entry:focus-visible .application-scenarios-entry-description,
  .application-scenarios-entry.is-active .application-scenarios-entry-description {
    transform: none;
  }

  .application-scenarios-entry:hover .application-scenarios-entry-icon,
  .application-scenarios-entry:focus-visible .application-scenarios-entry-icon,
  .application-scenarios-entry.is-active .application-scenarios-entry-icon,
  .application-scenarios-entry:hover .application-scenarios-entry-content,
  .application-scenarios-entry:focus-visible .application-scenarios-entry-content,
  .application-scenarios-entry.is-active .application-scenarios-entry-content {
    transform: none;
  }

  .application-scenarios-entry:hover .application-scenarios-entry-icon,
  .application-scenarios-entry:focus-visible .application-scenarios-entry-icon,
  .application-scenarios-entry.is-active .application-scenarios-entry-icon {
    transform: none;
  }

  .application-scenarios-entry-index {
    top: 14px;
    left: 16px;
  }

  .application-scenarios-entry-arrow {
    top: 14px;
    right: 16px;
  }

  .application-scenarios-entry-cta {
    display: none !important;
  }
}

@media (prefers-reduced-motion: reduce) {
  .application-scenarios-background-layer,
  .application-scenarios-grid,
  .application-scenarios-entry,
  .application-scenarios-entry::before,
  .application-scenarios-entry-description,
  .application-scenarios-entry-arrow {
    transition: none !important;
    animation: none !important;
  }

  .application-scenarios-background-layer {
    transform: none;
  }
}
</style>
