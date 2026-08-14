<script setup>
import { computed } from 'vue'
import { useSiteContent } from '../composables/useSiteContent.js'

const props = defineProps({
  activeScenario: { type: String, default: '' },
  home: { type: Boolean, default: false },
})

const emit = defineEmits(['select-scenario'])

const siteContent = useSiteContent()
const DEFAULT_SCENARIO_PRESENTATION = Object.freeze({
  title: '应用场景',
  description: '查看对应产品目录。',
  icon: '•',
  image: '/cable-assets/hero-network.png',
})

function adaptScenario(scenario) {
  const record = scenario && typeof scenario === 'object' ? scenario : {}
  const key = typeof record.key === 'string' ? record.key.trim() : ''
  if (!key) return null

  return {
    ...record,
    key,
    title: typeof record.title === 'string' && record.title.trim() ? record.title : DEFAULT_SCENARIO_PRESENTATION.title,
    description: typeof record.description === 'string' && record.description.trim() ? record.description : DEFAULT_SCENARIO_PRESENTATION.description,
    icon: typeof record.icon === 'string' && record.icon.trim() ? record.icon : DEFAULT_SCENARIO_PRESENTATION.icon,
    image: typeof record.image === 'string' && record.image.trim() ? record.image : DEFAULT_SCENARIO_PRESENTATION.image,
  }
}

const applicationScenarios = computed(() => (
  Array.isArray(siteContent.content.applicationScenarios)
    ? siteContent.content.applicationScenarios.map(adaptScenario).filter(Boolean)
    : []
))

function chooseScenario(key) {
  emit('select-scenario', key)
  if (props.home) {
    window.location.href = `/products/?scenario=${key}#product-system`
    return
  }
  window.setTimeout(() => document.querySelector('#product-system')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 80)
}
</script>

<template>
  <section id="products-hero" class="products-hero" :class="{ 'products-hero--home': home }" aria-labelledby="products-hero-title">
    <div class="products-hero-backdrop" aria-hidden="true"></div>
    <div class="products-hero-grid" aria-hidden="true"></div>
    <div class="products-hero-copy">
      <h2 id="products-hero-title">应用场景</h2>
    </div>

    <div class="products-hero-rail" aria-label="产品应用场景">
      <button
        v-for="(scenario, index) in applicationScenarios"
        :key="scenario.key"
        class="products-hero-entry"
        :class="{ 'is-active': activeScenario === scenario.key }"
        :style="{ '--scenario-image': `url(${scenario.image})` }"
        type="button"
        :aria-pressed="activeScenario === scenario.key"
        @click="chooseScenario(scenario.key)"
      >
        <div class="products-hero-entry-content">
          <span class="products-hero-entry-mark" aria-hidden="true">{{ scenario.icon }}</span>
          <strong>{{ scenario.title }}</strong>
          <p>{{ scenario.description }}</p>
        </div>
        <span class="products-hero-entry-arrow" aria-hidden="true">↗</span>
      </button>
    </div>
  </section>
</template>

<style scoped>
.products-hero {
  position: relative;
  min-height: calc(100dvh - 110px);
  margin-top: 0;
  overflow: hidden;
  isolation: isolate;
  color: var(--hh-text-primary);
  background: var(--hh-blue-50);
}

.products-hero-backdrop,
.products-hero-grid {
  position: absolute;
  inset: 0;
  pointer-events: none;
}

.products-hero-backdrop {
  z-index: -3;
  background:
    linear-gradient(90deg, rgba(247, 250, 253, .97), rgba(221, 235, 246, .82)),
    url('/cable-assets/hero-network.png') 82% center / cover;
  opacity: .9;
}

.products-hero-grid {
  z-index: -2;
  opacity: .34;
  background-image: linear-gradient(90deg, transparent calc(100% - 1px), rgba(16, 50, 79, .12) 100%);
  background-size: 8% 100%;
}

.products-hero-grid::after {
  content: '';
  position: absolute;
  inset: 0;
  background: linear-gradient(180deg, rgba(247, 250, 253, .08), rgba(247, 250, 253, .18) 62%, rgba(247, 250, 253, .72));
}

.products-hero-copy {
  position: absolute;
  top: clamp(108px, 15vh, 150px);
  left: 0;
  z-index: 2;
  pointer-events: none;
  width: 100%;
  margin: 0 auto;
  padding: 0 24px;
  text-align: center;
}

.products-hero-copy h1,
.products-hero-copy h2 {
  margin: 0;
  font-size: clamp(52px, 4.6vw, 68px);
  font-weight: 700;
  letter-spacing: -.08em;
  line-height: .95;
}

.products-hero-rail {
  position: absolute;
  inset: 0;
  z-index: auto;
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  gap: 0;
  column-gap: 0;
  min-width: 1320px;
  background: var(--hh-blue-50);
  overflow-x: auto;
}

.products-hero-entry {
  position: relative;
  z-index: 1;
  display: flex;
  width: 100%;
  min-width: 0;
  min-height: 100%;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  margin: 0;
  padding: 160px 22px 64px;
  border: 0;
  border-radius: 0;
  background-clip: border-box;
  color: var(--hh-text-primary);
  background: var(--scenario-image) center / cover no-repeat;
  text-align: center;
  cursor: pointer;
  overflow: hidden;
  transition: color var(--hh-motion-fast) var(--hh-ease-standard), box-shadow var(--hh-motion-fast) var(--hh-ease-standard);
}

.products-hero-entry::before,
.products-hero-entry::after {
  content: '';
  position: absolute;
  inset: 0;
  pointer-events: none;
}

.products-hero-entry::before {
  z-index: 0;
  inset: -8px;
  background:
    linear-gradient(180deg, rgba(14, 43, 69, .18), rgba(14, 43, 69, .82)),
    var(--scenario-image) center / cover;
  opacity: 0;
  transform: scale(1.05);
  transition: opacity .5s var(--hh-ease-standard), transform .8s var(--hh-ease-standard);
}

.products-hero-entry::after {
  z-index: 1;
  background: linear-gradient(180deg, rgba(14, 43, 69, .08), rgba(30, 93, 143, .22));
  opacity: 0;
  transition: opacity .35s var(--hh-ease-standard);
}

.products-hero-entry:hover,
.products-hero-entry.is-active {
  z-index: 3;
  color: var(--hh-text-on-primary);
  box-shadow: inset 0 0 0 1px rgba(255, 255, 255, .24);
}

.products-hero-entry:hover::before,
.products-hero-entry.is-active::before,
.products-hero-entry:hover::after,
.products-hero-entry.is-active::after { opacity: 1; }

.products-hero-entry:hover::before,
.products-hero-entry.is-active::before { transform: scale(1.08); }

.products-hero-entry-mark {
  width: 26px;
  height: 26px;
  margin: 18px 0 18px;
  border: 1px solid var(--hh-blue-300);
  border-radius: 50%;
  color: var(--hh-blue-500);
  font-size: 15px;
  line-height: 24px;
  text-align: center;
  opacity: .9;
}

.products-hero-entry strong {
  font-size: clamp(16px, 1.35vw, 21px);
  font-weight: 600;
}

.products-hero-entry strong { max-width: 8em; }
.products-hero-entry-content,
.products-hero-entry-arrow { position: relative; z-index: 2; transform: translateY(260px); transition: transform .72s var(--hh-ease-standard); }
.products-hero-entry-content { display: flex; flex-direction: column; align-items: center; }
.products-hero-entry p {
  position: absolute;
  top: calc(100% + 13px);
  left: 50%;
  width: min(14em, calc(100% - 20px));
  max-width: 14em;
  margin: 0;
  overflow: visible;
  color: var(--hh-text-secondary);
  font-size: 12px;
  line-height: 1.7;
  opacity: 0;
  transform: translate(-50%, 8px);
  transition: opacity .28s var(--hh-ease-standard), transform .42s var(--hh-ease-standard);
}
.products-hero-entry.is-active .products-hero-entry-mark { border-color: var(--hh-text-on-primary); color: var(--hh-text-on-primary); }
.products-hero-entry:hover p,
.products-hero-entry.is-active p { color: var(--hh-text-on-primary); opacity: 1; transform: translate(-50%, 0); transition-delay: .16s; }
.products-hero-entry-arrow { position: absolute; right: 16px; top: 28px; color: var(--hh-blue-500); font-size: 20px; }
.products-hero-entry.is-active .products-hero-entry-arrow { color: var(--hh-text-on-primary); }
.products-hero-entry:hover .products-hero-entry-content,
.products-hero-entry.is-active .products-hero-entry-content,
.products-hero-entry:hover .products-hero-entry-arrow,
.products-hero-entry.is-active .products-hero-entry-arrow { transform: translateY(-100px); }

.products-hero--home {
  min-height: 100dvh;
}

.products-hero--home .products-hero-copy {
  top: clamp(218px, 25vh, 260px);
}

@media (min-width: 761px) and (max-width: 1100px) {
  .products-hero--home {
    min-height: min(72dvh, 680px);
  }

  .products-hero--home .products-hero-rail {
    grid-template-columns: repeat(6, minmax(220px, 1fr));
    min-width: 1320px;
    overflow-x: auto;
  }

  .products-hero--home .products-hero-entry {
    min-height: 340px;
    padding: 120px 16px 34px;
  }
}

@media (min-width: 901px) and (max-width: 1100px) {
  .products-hero--home {
    min-height: min(68dvh, 620px);
  }

  .products-hero--home .products-hero-rail {
    grid-template-columns: repeat(6, minmax(220px, 1fr));
    min-width: 1320px;
    overflow-x: auto;
  }

  .products-hero--home .products-hero-entry {
    min-height: 300px;
    padding: 104px 12px 26px;
  }

  .products-hero--home .products-hero-entry strong {
    font-size: clamp(15px, 1.6vw, 18px);
  }
}

@media (min-width: 1101px) and (max-width: 1400px) {
  .products-hero--home {
    min-height: min(78dvh, 760px);
  }

  .products-hero--home .products-hero-rail {
    grid-template-columns: repeat(6, minmax(0, 1fr));
    min-width: 0;
    overflow: hidden;
  }

  .products-hero--home .products-hero-entry {
    min-height: 100%;
    padding: 148px 12px 54px;
  }

  .products-hero--home .products-hero-entry strong {
    font-size: clamp(15px, 1.35vw, 19px);
  }
}

@media (max-width: 760px) {
  .products-hero { min-height: calc(100dvh - 110px); margin-top: 0; }
  .products-hero-copy { top: 82px; width: 100%; padding: 0 24px; }
  .products-hero-copy h1 { font-size: clamp(48px, 14vw, 68px); }
  .products-hero-rail { grid-template-columns: repeat(6, minmax(220px, 1fr)); }
  .products-hero-entry { min-height: 100%; }
}

@media (prefers-reduced-motion: reduce) {
  .products-hero-backdrop { transform: none; }
  .products-hero-entry,
  .products-hero-entry::before,
  .products-hero-entry::after,
  .products-hero-entry-content,
  .products-hero-entry-arrow,
  .products-hero-entry p { transition: none; }
}
</style>
