<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useSiteContent } from '../composables/useSiteContent.js'
import { createGsapContext, scrollStagger, gsap } from '../animations/gsap.js'

const props = defineProps({ context: { type: String, default: 'home' } })
const emit = defineEmits(['select-scenario'])

const siteContent = useSiteContent()
const DEFAULT_SCENARIO_PRESENTATION = Object.freeze({
  title: '应用场景',
  englishTitle: 'Application Scenario',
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
    englishTitle: typeof record.englishTitle === 'string' && record.englishTitle.trim() ? record.englishTitle : DEFAULT_SCENARIO_PRESENTATION.englishTitle,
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

const sectionTitle = computed(() => props.context === 'home' ? '从应用场景进入产品体系' : '按场景查看对应产品')
const sectionIntro = computed(() => props.context === 'home' ? '以全幅浅蓝工业背景、中央标题和底部六类入口，先确认应用场景，再进入对应产品目录。' : '六类典型场景与产品目录保持联动，可直接切换对应筛选结果。')
function handleScenarioClick(key) { if (props.context === 'products') emit('select-scenario', key) }
const gridRef = ref(null)
let ctx = null

onMounted(() => {
  ctx = createGsapContext(gridRef.value, (self) => {
    const cards = self.selector('.scenario-entry')
    scrollStagger(cards, { fromY: 28, stagger: 0.06, start: 'top 88%' })
  })
})

onBeforeUnmount(() => {
  ctx?.revert()
})
</script>

<template>
  <section class="application-scenarios section-pad" :class="`application-scenarios--${context}`">
    <div class="application-scenarios-shell">
      <div class="application-scenarios-heading"><p class="kicker">APPLICATION SCENARIOS</p><h2>{{ props.context === 'home' ? '应用场景' : sectionTitle }}</h2><p>{{ sectionIntro }}</p></div>
      <div ref="gridRef" class="application-scenarios-grid">
        <component :is="context === 'home' ? 'a' : 'button'" v-for="scenario in applicationScenarios" :key="scenario.key" class="scenario-entry" :href="context === 'home' ? `/products/?scenario=${scenario.key}#product-system` : undefined" :type="context === 'products' ? 'button' : undefined" @click="handleScenarioClick(scenario.key)">
          <img class="scenario-entry-image" :src="scenario.image" :alt="`${scenario.title}应用场景`" loading="lazy">
          <span class="scenario-entry-wash" aria-hidden="true"></span>
          <span class="scenario-entry-icon">{{ scenario.icon }}</span><strong>{{ scenario.title }}</strong><small>{{ scenario.englishTitle }}</small><p>{{ scenario.description }}</p>
        </component>
      </div>
    </div>
  </section>
</template>
