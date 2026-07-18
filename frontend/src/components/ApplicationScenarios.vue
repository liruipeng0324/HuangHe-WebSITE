<script setup>
import { computed } from 'vue'
import { applicationScenarios } from '../data/siteContent.js'

const props = defineProps({ context: { type: String, default: 'home' } })
const emit = defineEmits(['select-scenario'])
const sectionTitle = computed(() => props.context === 'home' ? '从应用场景进入产品体系' : '按场景查看对应产品')
const sectionIntro = computed(() => props.context === 'home' ? '以全幅浅蓝工业背景、中央标题和底部五类入口，先确认应用场景，再进入对应产品目录。' : '五类典型场景与产品目录保持联动，可直接切换对应筛选结果。')
function handleScenarioClick(key) { if (props.context === 'products') emit('select-scenario', key) }
</script>

<template>
  <section class="application-scenarios section-pad" :class="`application-scenarios--${context}`">
    <div class="application-scenarios-shell">
      <div class="application-scenarios-heading"><p class="kicker">APPLICATION SCENARIOS</p><h2>{{ sectionTitle }}</h2><p>{{ sectionIntro }}</p></div>
      <div class="application-scenarios-grid">
        <component :is="context === 'home' ? 'a' : 'button'" v-for="scenario in applicationScenarios" :key="scenario.key" class="scenario-entry" :href="context === 'home' ? `/products/?scenario=${scenario.key}#product-system` : undefined" :type="context === 'products' ? 'button' : undefined" @click="handleScenarioClick(scenario.key)">
          <span class="scenario-entry-icon">{{ scenario.icon }}</span><strong>{{ scenario.title }}</strong><small>{{ scenario.englishTitle }}</small><p>{{ scenario.description }}</p>
        </component>
      </div>
    </div>
  </section>
</template>
