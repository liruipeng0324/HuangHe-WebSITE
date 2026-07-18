<script setup>
import { computed, ref, watch } from 'vue'
import Button from 'primevue/button'
import Card from 'primevue/card'
import DataView from 'primevue/dataview'
import { NSelect } from 'naive-ui'
import { applicationScenarios, productCatalog } from '../data/siteContent.js'

const props = defineProps({ selectedScenario: { type: String, default: '' } })
const emit = defineEmits(['open-inquiry'])
const validScenarioKeys = new Set(applicationScenarios.map((item) => item.key))
const queryScenario = new URLSearchParams(window.location.search).get('scenario')
const resolveScenario = (value) => (validScenarioKeys.has(value) ? value : 'all')
const activeScenario = ref(resolveScenario(props.selectedScenario || queryScenario))
watch(() => props.selectedScenario, (value) => { if (value) activeScenario.value = resolveScenario(value) })
const scenarioLookup = Object.fromEntries(applicationScenarios.map((item) => [item.key, item.title]))
const scenarioOptions = computed(() => [{ label: '全部产品', value: 'all' }, ...applicationScenarios.map((item) => ({ label: item.title, value: item.key }))])
const visibleProducts = computed(() => activeScenario.value === 'all' ? productCatalog : productCatalog.filter((item) => item.scenarioKeys.includes(activeScenario.value)))
</script>

<template>
  <section id="product-system" class="product-system section-pad">
    <div class="product-system-head">
      <div>
        <p class="kicker">PRODUCT SYSTEM</p>
        <h2>按应用场景筛选产品体系，<em>把选型入口前置</em></h2>
        <p class="product-system-intro">产品分类、应用场景与技术特性统一来自数据目录，首页与产品页共享同一套信息。</p>
      </div>
      <div class="product-system-summary"><span>CATALOG</span><strong>{{ visibleProducts.length }} / {{ productCatalog.length }}</strong><small>当前展示产品 / 全部目录</small></div>
    </div>

    <div class="product-system-toolbar">
      <el-tabs v-model="activeScenario" class="product-system-tabs">
        <el-tab-pane label="全部产品" name="all" />
        <el-tab-pane v-for="scenario in applicationScenarios" :key="scenario.key" :label="scenario.title" :name="scenario.key" />
      </el-tabs>
      <n-select v-model:value="activeScenario" class="product-system-select" :options="scenarioOptions" size="large" />
    </div>

    <DataView :value="visibleProducts" data-key="key">
      <template #list="{ items }">
        <div class="product-grid">
          <Card v-for="product in items" :key="product.key" class="product-card">
            <template #header><div class="product-card-media"><img :alt="product.title" :src="product.image" /><span>{{ product.title }}</span></div></template>
            <template #title><div class="product-card-title"><h3>{{ product.title }}</h3><small>适用 {{ product.scenarioKeys.length }} 类场景</small></div></template>
            <template #content><div class="product-card-body"><div class="product-scenarios"><b>适用场景</b><p>{{ product.scenarioKeys.map((key) => scenarioLookup[key]).join('、') }}</p></div></div></template>
            <template #footer><div class="product-card-footer"><Button class="product-consult-button" label="技术咨询" @click="emit('open-inquiry', product)" /></div></template>
          </Card>
        </div>
      </template>
    </DataView>
  </section>
</template>
