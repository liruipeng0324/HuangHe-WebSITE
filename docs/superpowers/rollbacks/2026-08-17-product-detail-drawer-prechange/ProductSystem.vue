<script setup>
import { computed, ref, watch } from 'vue'
import { useSiteContent } from '../composables/useSiteContent.js'
import { applicationScenarioPresentation } from '../data/applicationScenarios.js'

const props = defineProps({
  selectedScenario: {
    type: String,
    default: '',
  },
})

const emit = defineEmits(['open-inquiry', 'select-scenario'])

const siteContent = useSiteContent()
const DEFAULT_PRODUCT_PRESENTATION = Object.freeze({
  title: '未命名产品',
  voltage: '规格待补充',
  image: '/cable-assets/hero-product-blue.png',
  tags: [],
  insulation: '绝缘类型待补充',
  insulationLabel: '产品标签',
  applicableScene: '适用场景待补充',
  applicableSceneLabel: '应用标签',
  selectionReason: '请结合电压等级、敷设环境与工程规范确认。',
  selectionReasonLabel: '选型参考',
  specification: '技术参数待补充',
  featureList: [],
})
const DEFAULT_CATEGORY_PRESENTATION = Object.freeze({
  title: '产品系列',
  label: '产品系列',
  note: '产品目录',
  productKeys: [],
})
const DEFAULT_SCENARIO_PRESENTATION = Object.freeze({
  title: '应用场景',
})
const EMPTY_SCENARIO = Object.freeze({ key: '', ...DEFAULT_SCENARIO_PRESENTATION })
const EMPTY_CATEGORY = Object.freeze({ key: '', ...DEFAULT_CATEGORY_PRESENTATION })

const DEFAULT_SCENARIO_ICON = Object.freeze({
  viewBox: '0 0 32 32',
  paths: Object.freeze(['M16 4v24M4 16h24']),
})
const SCENARIO_ICON_MAP = Object.freeze({
  'power-transmission-projects': applicationScenarioPresentation['power-transmission-projects'].icon,
  'building-distribution': applicationScenarioPresentation['building-distribution'].icon,
  'industrial-control': applicationScenarioPresentation['industrial-control'].icon,
  'overhead-transmission': applicationScenarioPresentation['overhead-transmission'].icon,
  'fire-special-use': applicationScenarioPresentation['fire-special-use'].icon,
  'new-energy-application': applicationScenarioPresentation['new-energy-application'].icon,
})

function textOrFallback(value, fallback) {
  return typeof value === 'string' && value.trim() ? value : fallback
}

function semanticOrFallback(value, fallback) {
  const normalized = typeof value === 'string' ? value.trim() : ''
  if (!normalized || normalized.includes('待补充') || normalized === DEFAULT_PRODUCT_PRESENTATION.selectionReason) {
    return fallback
  }
  return normalized
}

function cleanStringList(value, fallback) {
  return Array.isArray(value)
    ? value.filter((item) => typeof item === 'string' && item.trim())
    : fallback
}

function adaptProduct(product) {
  const record = product && typeof product === 'object' ? product : {}
  const key = textOrFallback(record.key, '')
  if (!key) return null
  const tags = Array.isArray(product?.tags)
    ? cleanStringList(product.tags, DEFAULT_PRODUCT_PRESENTATION.tags)
    : DEFAULT_PRODUCT_PRESENTATION.tags
  const featureList = Array.isArray(product?.featureList)
    ? cleanStringList(product.featureList, DEFAULT_PRODUCT_PRESENTATION.featureList)
    : DEFAULT_PRODUCT_PRESENTATION.featureList
  const insulationFallback = tags[0] || DEFAULT_PRODUCT_PRESENTATION.insulation
  const applicableSceneFallback = tags[1] || DEFAULT_PRODUCT_PRESENTATION.applicableScene
  const selectionReasonFallback = featureList[0] || DEFAULT_PRODUCT_PRESENTATION.selectionReason
  const specificationFallback = record.voltage
    ? `额定电压 ${record.voltage}，详情以技术资料为准。`
    : DEFAULT_PRODUCT_PRESENTATION.specification
  const insulationValue = semanticOrFallback(record.insulation, '')
  const applicableSceneValue = semanticOrFallback(record.applicableScene, '')
  const selectionReasonValue = semanticOrFallback(record.selectionReason, '')

  return {
    ...record,
    key,
    title: textOrFallback(record.title, DEFAULT_PRODUCT_PRESENTATION.title),
    voltage: textOrFallback(record.voltage, DEFAULT_PRODUCT_PRESENTATION.voltage),
    image: textOrFallback(record.image, DEFAULT_PRODUCT_PRESENTATION.image),
    tags,
    insulation: insulationValue || insulationFallback,
    insulationLabel: insulationValue ? '绝缘类型' : DEFAULT_PRODUCT_PRESENTATION.insulationLabel,
    applicableScene: applicableSceneValue || applicableSceneFallback,
    applicableSceneLabel: applicableSceneValue ? '适用场景' : DEFAULT_PRODUCT_PRESENTATION.applicableSceneLabel,
    selectionReason: selectionReasonValue || selectionReasonFallback,
    selectionReasonLabel: selectionReasonValue ? '选型理由' : DEFAULT_PRODUCT_PRESENTATION.selectionReasonLabel,
    specification: semanticOrFallback(record.specification, specificationFallback),
    featureList,
  }
}

function adaptScenario(scenario) {
  const record = scenario && typeof scenario === 'object' ? scenario : {}
  const key = textOrFallback(record.key, '')
  if (!key) return null

  return {
    ...record,
    key,
    title: textOrFallback(record.title, DEFAULT_SCENARIO_PRESENTATION.title),
  }
}

function adaptCategory(category) {
  const record = category && typeof category === 'object' ? category : {}
  const key = textOrFallback(record.key, '')
  if (!key) return null

  return {
    ...record,
    key,
    title: textOrFallback(record.title, DEFAULT_CATEGORY_PRESENTATION.title),
    label: textOrFallback(record.label, DEFAULT_CATEGORY_PRESENTATION.label),
    note: textOrFallback(record.note, DEFAULT_CATEGORY_PRESENTATION.note),
    productKeys: Array.isArray(record.productKeys)
      ? record.productKeys.filter((productKey) => typeof productKey === 'string' && productKey.trim())
      : DEFAULT_CATEGORY_PRESENTATION.productKeys,
  }
}

const productCatalog = computed(() => (
  Array.isArray(siteContent.content.productCatalog)
    ? siteContent.content.productCatalog.map(adaptProduct).filter(Boolean)
    : []
))
const applicationScenarios = computed(() => (
  Array.isArray(siteContent.content.applicationScenarios)
    ? siteContent.content.applicationScenarios.map(adaptScenario).filter(Boolean)
    : []
))
const productCategories = computed(() => (
  Array.isArray(siteContent.content.productCategories)
    ? siteContent.content.productCategories.map(adaptCategory).filter(Boolean)
    : []
))
const contentCollections = { applicationScenarios, productCatalog, productCategories }

const scenarioCategoryMap = {
  'power-transmission-projects': 'power',
  'building-distribution': 'building',
  'industrial-control': 'control',
  'overhead-transmission': 'overhead',
  'fire-special-use': 'mineral',
  'new-energy-application': 'pv',
}

const activeCategory = ref(scenarioCategoryMap[props.selectedScenario] || 'power')

const currentScenario = computed(() => contentCollections.applicationScenarios.value.find((item) => item.key === props.selectedScenario) || contentCollections.applicationScenarios.value[0] || EMPTY_SCENARIO)
const currentCategory = computed(() => contentCollections.productCategories.value.find((item) => item.key === activeCategory.value) || contentCollections.productCategories.value[0] || EMPTY_CATEGORY)
const visibleProducts = computed(() => {
  return contentCollections.productCatalog.value.filter((item) => currentCategory.value.productKeys.includes(item.key))
})
const pageSize = 3
const catalogPage = ref(0)
const expandedProductKey = ref('')
const catalogPageCount = computed(() => Math.max(1, Math.ceil(visibleProducts.value.length / pageSize)))
const paginatedProducts = computed(() => visibleProducts.value.slice(catalogPage.value * pageSize, (catalogPage.value + 1) * pageSize))

watch(() => props.selectedScenario, (value) => {
  const nextCategory = scenarioCategoryMap[value]
  if (nextCategory) activeCategory.value = nextCategory
})

watch(activeCategory, () => {
  catalogPage.value = 0
  expandedProductKey.value = ''
})

watch(catalogPageCount, (count) => {
  catalogPage.value = Math.min(catalogPage.value, count - 1)
})

function selectCategory(categoryKey) {
  activeCategory.value = categoryKey
}

function selectScenario(scenarioKey) {
  emit('select-scenario', scenarioKey)
}

function changeCatalogPage(direction) {
  catalogPage.value = Math.min(catalogPageCount.value - 1, Math.max(0, catalogPage.value + direction))
  expandedProductKey.value = ''
}

function toggleProductDetails(productKey) {
  expandedProductKey.value = expandedProductKey.value === productKey ? '' : productKey
}

function scenarioIconFor(scenarioKey) {
  return SCENARIO_ICON_MAP[scenarioKey] || DEFAULT_SCENARIO_ICON
}
</script>

<template>
  <section id="product-system" class="product-center product-center-overview product-system section-pad">
    <nav class="product-scenario-nav" aria-label="应用场景导航">
      <button
        v-for="(scenario, scenarioIndex) in applicationScenarios"
        :key="scenario.key"
        type="button"
        class="product-scenario-nav-item"
        :class="{ 'is-active': currentScenario.key === scenario.key }"
        :aria-pressed="currentScenario.key === scenario.key"
        @click="selectScenario(scenario.key)"
      >
        <span class="product-scenario-nav-index" aria-hidden="true">{{ String(scenarioIndex + 1).padStart(2, '0') }}</span>
        <span class="product-scenario-nav-icon" aria-hidden="true">
          <svg
            class="product-scenario-nav-icon-svg"
            :viewBox="scenarioIconFor(scenario.key).viewBox"
            fill="none"
            stroke="currentColor"
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-width="1.55"
            aria-hidden="true"
          >
            <path v-for="path in scenarioIconFor(scenario.key).paths" :key="path" :d="path"></path>
          </svg>
        </span>
        <strong>{{ scenario.title }}</strong>
      </button>
    </nav>

    <div class="product-category-nav product-category-nav--mobile" aria-label="产品系列导航">
      <div id="product-category-options" class="product-category-nav-list">
        <button
          v-for="(category, categoryIndex) in productCategories"
          :key="category.key"
          type="button"
          class="product-category-item"
          :class="{ 'is-active': currentCategory.key === category.key }"
          :aria-pressed="currentCategory.key === category.key"
          @click="selectCategory(category.key)"
        >
          <span class="product-category-index">{{ String(categoryIndex + 1).padStart(2, '0') }}</span>
          <span class="product-category-copy">
            <strong>{{ category.label }}</strong>
            <small>{{ category.note }}</small>
          </span>
          <span class="product-category-arrow" aria-hidden="true">→</span>
        </button>
      </div>
    </div>

    <div class="product-center-heading" data-product-reveal>
      <p class="kicker">PRODUCT CENTER</p>
      <h2>
        <span class="product-heading-desktop">选择适合{{ currentScenario.title }}的产品</span>
        <span class="product-heading-mobile">{{ currentScenario.title }} / 产品选型</span>
      </h2>
      <span aria-hidden="true"></span>
    </div>

    <div id="product-catalog" class="product-center-catalog">
      <header class="product-catalog-heading" data-product-reveal>
        <div>
          <span class="product-catalog-eyebrow">CURRENT SERIES / {{ currentCategory.label }}</span>
          <h2>{{ currentCategory.title }}</h2>
        </div>
        <div class="product-catalog-heading-actions">
          <span class="product-catalog-count">{{ String(visibleProducts.length).padStart(2, '0') }} PRODUCTS</span>
          <div v-if="catalogPageCount > 1" class="product-catalog-pagination" aria-label="产品目录分页">
            <button type="button" :disabled="catalogPage === 0" aria-label="上一页产品" @click="changeCatalogPage(-1)">←</button>
            <span>{{ String(catalogPage + 1).padStart(2, '0') }} / {{ String(catalogPageCount).padStart(2, '0') }}</span>
            <button type="button" :disabled="catalogPage === catalogPageCount - 1" aria-label="下一页产品" @click="changeCatalogPage(1)">→</button>
          </div>
        </div>
      </header>

      <div v-if="paginatedProducts.length" class="product-catalog-grid">
        <article
          v-for="product in paginatedProducts"
          :key="product.key"
          class="product-catalog-card"
          data-product-reveal
        >
          <div class="product-catalog-media">
            <img :src="product.image" :alt="product.title" loading="lazy">
            <span>{{ product.voltage }}</span>
          </div>
          <div class="product-catalog-card-body">
            <div class="product-catalog-card-title">
              <span>PRODUCT {{ product.key.toUpperCase().replaceAll('-', ' ') }}</span>
              <h3>{{ product.title }}</h3>
            </div>
            <div class="product-catalog-tags">
              <small v-for="tag in product.tags?.slice(0, 3)" :key="tag">{{ tag }}</small>
            </div>
            <dl class="product-catalog-specs">
              <div class="product-catalog-spec">
                <dt>{{ product.insulationLabel }}</dt>
                <dd>{{ product.insulation }}</dd>
              </div>
              <div class="product-catalog-spec">
                <dt>{{ product.applicableSceneLabel }}</dt>
                <dd>{{ product.applicableScene }}</dd>
              </div>
            </dl>
            <ul v-if="product.featureList?.length" class="product-catalog-feature-list">
              <li v-for="feature in product.featureList.slice(0, 2)" :key="feature">{{ feature }}</li>
            </ul>
            <div class="product-catalog-selection-reason">
              <span>{{ product.selectionReasonLabel }}</span>
              <p>{{ product.selectionReason }}</p>
            </div>
            <div class="product-catalog-detail-wrap">
              <button
                :id="`product-parameters-toggle-${product.key}`"
                type="button"
                class="product-catalog-detail-toggle"
                :aria-expanded="expandedProductKey === product.key"
                :aria-controls="`product-parameters-${product.key}`"
                @click="toggleProductDetails(product.key)"
              >
                <span>查看技术参数</span>
                <span class="product-catalog-detail-toggle-icon" aria-hidden="true">+</span>
              </button>
              <div
                :id="`product-parameters-${product.key}`"
                class="product-catalog-card-detail"
                role="region"
                :hidden="expandedProductKey !== product.key"
                :aria-labelledby="`product-parameters-toggle-${product.key}`"
              >
                <dl>
                  <div>
                    <dt>产品编码</dt>
                    <dd>{{ product.key.toUpperCase().replaceAll('-', ' ') }}</dd>
                  </div>
                  <div>
                    <dt>工作电压</dt>
                    <dd>{{ product.voltage }}</dd>
                  </div>
                  <div>
                    <dt>{{ product.insulationLabel }}</dt>
                    <dd>{{ product.insulation }}</dd>
                  </div>
                  <div>
                    <dt>参数说明</dt>
                    <dd>{{ product.specification }}</dd>
                  </div>
                </dl>
              </div>
            </div>
            <button type="button" class="product-catalog-action" @click="emit('open-inquiry', product)">
              技术咨询 <span>↗</span>
            </button>
          </div>
        </article>
      </div>
    </div>
  </section>
</template>

<style scoped>
.product-center {
  --product-ink: #0c2943;
  --product-blue: #1679c5;
  --product-line: rgba(22, 121, 197, .18);
  box-sizing: border-box;
  color: var(--product-ink);
  background: #f7fbff;
}

.product-center-overview {
  min-height: calc(100dvh - 110px);
  padding-top: 0;
  padding-bottom: 28px;
  overflow: hidden;
  scroll-margin-top: 75px;
}

.product-scenario-nav {
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  width: 100%;
  border-top: 1px solid var(--product-line);
  border-bottom: 1px solid var(--product-line);
  background: #fff;
  margin-left: calc(-1 * clamp(24px, 7vw, 120px));
  width: calc(100% + 2 * clamp(24px, 7vw, 120px));
}

.product-scenario-nav-item {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  min-height: 70px;
  padding: 12px 10px;
  border: 0;
  border-right: 1px solid var(--product-line);
  color: #70869a;
  background: transparent;
  cursor: pointer;
  font-size: 14px;
  transition: color 180ms ease, background 180ms ease;
}

.product-scenario-nav-item:last-child { border-right: 0; }

.product-scenario-nav-item:hover,
.product-scenario-nav-item.is-active {
  color: var(--product-blue);
  background: #eef7ff;
}

.product-scenario-nav-item.is-active {
  box-shadow: inset 0 -3px 0 var(--product-blue);
}

.product-scenario-nav-icon {
  display: grid;
  width: 22px;
  height: 22px;
  flex: 0 0 22px;
  place-items: center;
  color: currentColor;
}

.product-scenario-nav-icon-svg {
  display: block;
  width: 100%;
  height: 100%;
}

.product-scenario-nav-index,
.product-heading-mobile,
.product-category-nav--mobile,
.product-catalog-feature-list,
.product-catalog-specs,
.product-catalog-selection-reason,
.product-catalog-detail-wrap,
.product-catalog-card-detail {
  display: none;
}

.product-context-panel {
  display: grid;
  grid-template-columns: minmax(210px, .34fr) minmax(0, 1fr) auto;
  gap: 32px;
  align-items: center;
  width: min(100%, 1400px);
  margin: 54px auto 0;
  padding: 34px 42px;
  border: 1px solid rgba(22, 121, 197, .08);
  border-radius: 8px;
  background: #f1f7fc;
}

.product-context-panel h1 {
  margin: 0;
  color: var(--product-ink);
  font-size: clamp(30px, 3.6vw, 52px);
  font-weight: 500;
  letter-spacing: -.06em;
  line-height: 1.05;
}

.product-context-panel p {
  max-width: 700px;
  margin: 0;
  color: #678197;
  font-size: 15px;
  line-height: 1.9;
}

.product-context-panel button {
  min-width: 124px;
  padding: 11px 18px;
  border: 1px solid var(--product-blue);
  border-radius: 999px;
  color: var(--product-blue);
  background: transparent;
  cursor: pointer;
  font-size: 13px;
  white-space: nowrap;
}

.product-context-panel button span { margin-left: 8px; }

.product-center-heading {
  display: grid;
  justify-items: center;
  gap: 10px;
  margin: 42px auto 30px;
  text-align: center;
}

.product-center-heading .kicker { margin: 0; }

.product-center-heading h2 {
  margin: 0;
  color: var(--product-ink);
  font-size: clamp(28px, 3.3vw, 46px);
  letter-spacing: -.07em;
  line-height: 1.15;
}

.product-center-heading > span {
  display: block;
  width: 112px;
  height: 3px;
  margin-top: 4px;
  background: var(--product-blue);
}

.product-category-strip {
  display: flex;
  align-items: center;
  gap: 24px;
  width: min(100%, 1400px);
  margin: 0 auto 22px;
  border-bottom: 1px solid var(--product-line);
}

.product-category-strip-label {
  flex: 0 0 auto;
  color: var(--product-blue);
  font: 10px/1.4 'DM Mono', monospace;
  letter-spacing: .12em;
}

.product-category-strip .product-category-nav {
  position: static;
  display: flex;
  flex: 1;
  gap: 0;
  overflow-x: auto;
}

.product-category-strip .product-category-item {
  flex: 1 0 150px;
  min-height: 52px;
  padding: 7px 14px;
  border-bottom: 0;
  border-left: 1px solid var(--product-line);
}

.product-category-strip .product-category-item:hover,
.product-category-strip .product-category-item.is-active {
  --product-category-shift: 0px;
}

.product-center-hero,
.product-center-layout,
.product-center-overview-layout,
.product-center-catalog {
  width: min(100%, 1400px);
  margin: 0 auto;
}

.product-center-overview-layout {
  display: grid;
  grid-template-columns: 190px minmax(0, 1fr) minmax(240px, .72fr);
  gap: 18px;
  align-items: start;
}

.product-overview-label {
  display: grid;
  gap: 10px;
  padding-top: 16px;
}

.product-overview-label span {
  color: var(--product-blue);
  font: 10px/1.4 'DM Mono', monospace;
  letter-spacing: .12em;
}

.product-overview-label strong {
  color: var(--product-ink);
  font-size: 17px;
}

.product-overview-note {
  display: grid;
  align-content: start;
  gap: 9px;
  min-height: 100%;
  padding: 10px 0 8px 18px;
  border-left: 1px solid var(--product-line);
}

.product-overview-note > span {
  color: var(--product-blue);
  font: 11px 'DM Mono', monospace;
  letter-spacing: .1em;
}

.product-overview-note strong {
  color: var(--product-ink);
  font-size: 26px;
  line-height: 1.3;
}

.product-overview-note p {
  margin: 0;
  color: #69859b;
  font-size: 13px;
  line-height: 1.8;
}

.product-overview-note button {
  justify-self: start;
  padding: 0 0 6px;
  border: 0;
  border-bottom: 1px solid var(--product-blue);
  color: var(--product-blue);
  background: transparent;
  cursor: pointer;
  font-size: 12px;
}

.product-center-catalog {
  width: min(100%, 1400px);
  max-width: none;
  margin-top: 20px;
}

.product-center-hero {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto 280px;
  gap: 28px;
  align-items: center;
  padding-bottom: 22px;
}

.product-center-hero h1 {
  margin: 18px 0 18px;
  color: var(--product-ink);
  font-size: clamp(40px, 4.7vw, 64px);
  font-weight: 700;
  letter-spacing: -.08em;
  line-height: .98;
}

.product-center-hero h1 em {
  color: var(--product-blue);
  font-style: normal;
}

.product-center-lead {
  max-width: 470px;
  margin: 0;
  color: #5e7b93;
  font-size: 14px;
  line-height: 1.7;
}

.product-center-back {
  align-self: end;
  padding: 0 0 7px;
  border-bottom: 1px solid var(--product-blue);
  color: var(--product-blue);
  font-size: 12px;
  text-decoration: none;
  white-space: nowrap;
}

.product-center-back span {
  display: inline-block;
  margin-left: 7px;
  transition: transform 180ms ease;
}

.product-center-back:hover span {
  transform: translate(3px, -3px);
}

.product-center-metrics {
  padding: 10px 0 0 18px;
  border-left: 1px solid var(--product-line);
}

.product-center-metrics > span,
.product-center-metrics > small,
.product-catalog-eyebrow,
.product-category-nav-heading span,
.product-catalog-card-title > span {
  color: var(--product-blue);
  font: 10px/1.4 'DM Mono', monospace;
  letter-spacing: .12em;
}

.product-center-metrics strong {
  display: block;
  margin-top: 10px;
  color: var(--product-ink);
  font: 700 48px/.95 'DM Mono', monospace;
  letter-spacing: -.08em;
}

.product-center-metrics p {
  margin: 6px 0 12px;
  color: #5e7b93;
  font-size: 13px;
}

.product-center-metric-line {
  width: 100%;
  height: 1px;
  margin-bottom: 14px;
  background: var(--product-line);
}

.product-center-metrics small {
  color: #7290a6;
  letter-spacing: .02em;
}

.product-center-layout {
  display: grid;
  grid-template-columns: 280px minmax(0, 1fr);
  gap: 54px;
  align-items: start;
}

.product-category-nav {
  position: sticky;
  top: 110px;
}

.product-category-nav-heading {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  padding-bottom: 14px;
  border-bottom: 1px solid var(--product-line);
}

.product-category-nav-heading small {
  color: #7792a7;
  font-size: 12px;
}

.product-category-item {
  display: grid;
  grid-template-columns: 30px 1fr 30px;
  gap: 10px;
  align-items: center;
  width: 100%;
  min-height: 58px;
  padding: 8px 0;
  border: 0;
  border-bottom: 1px solid var(--product-line);
  color: var(--product-ink);
  background: transparent;
  cursor: pointer;
  text-align: left;
  --product-category-shift: 0px;
  transition: color 180ms ease;
}

.product-category-item > * {
  transform: translateX(var(--product-category-shift));
  transition: transform 220ms ease;
}

.product-category-item:hover,
.product-category-item.is-active {
  --product-category-shift: 10px;
  color: var(--product-blue);
}

.product-category-index {
  color: #93abc0;
  font: 11px 'DM Mono', monospace;
}

.product-category-copy {
  display: grid;
  gap: 5px;
}

.product-category-copy strong {
  font-size: 15px;
  font-weight: 600;
}

.product-category-copy small {
  color: #8aa2b5;
  font-size: 11px;
}

.product-category-item > .product-category-arrow {
  display: grid;
  width: 28px;
  height: 28px;
  place-items: center;
  border: 1px solid rgba(22, 121, 197, .18);
  border-radius: 50%;
  color: #8ba5b8;
  font-size: 15px;
  transition: color 180ms ease, background 180ms ease, transform 180ms ease;
}

.product-category-item:hover > .product-category-arrow,
.product-category-item.is-active > .product-category-arrow {
  color: #fff;
  background: var(--product-blue);
  transform: translateX(var(--product-category-shift)) rotate(45deg);
}

.product-catalog-heading {
  display: flex;
  align-items: end;
  justify-content: space-between;
  gap: 20px;
  padding: 0 0 12px;
  border-bottom: 1px solid var(--product-line);
}

.product-catalog-heading h2 {
  margin: 7px 0 0;
  color: var(--product-ink);
  font-size: clamp(22px, 2.4vw, 34px);
  letter-spacing: -.06em;
  line-height: 1.1;
}

.product-catalog-count {
  color: #7d98ac;
  font: 11px 'DM Mono', monospace;
  white-space: nowrap;
}

.product-catalog-heading-actions {
  display: grid;
  justify-items: end;
  gap: 12px;
}

.product-catalog-pagination {
  display: flex;
  align-items: center;
  gap: 10px;
  color: #7d98ac;
  font: 11px 'DM Mono', monospace;
}

.product-catalog-pagination button {
  display: grid;
  width: 30px;
  height: 30px;
  place-items: center;
  border: 1px solid var(--product-line);
  border-radius: 50%;
  color: var(--product-blue);
  background: transparent;
  cursor: pointer;
  transition: color 180ms ease, background 180ms ease, opacity 180ms ease;
}

.product-catalog-pagination button:hover:not(:disabled) {
  color: #fff;
  background: var(--product-blue);
}

.product-catalog-pagination button:disabled {
  cursor: not-allowed;
  opacity: .35;
}

.product-catalog-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 18px;
  padding-top: 14px;
}

.product-catalog-card {
  min-width: 0;
  border-top: 1px solid rgba(22, 121, 197, .16);
  background: transparent;
  transition: transform 240ms ease, border-color 240ms ease, box-shadow 240ms ease;
}

.product-catalog-card:hover {
  border-color: rgba(22, 121, 197, .35);
  transform: translateY(-5px);
}

.product-catalog-media {
  position: relative;
  overflow: hidden;
  aspect-ratio: 4 / 3;
  background: #eaf4fb;
}

.product-catalog-media img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 500ms cubic-bezier(.2, .7, .2, 1);
}

.product-catalog-card:hover .product-catalog-media img {
  transform: scale(1.04);
}

.product-catalog-media span {
  position: absolute;
  right: 12px;
  bottom: 12px;
  padding: 6px 8px;
  color: #fff;
  background: rgba(12, 41, 67, .76);
  font: 10px 'DM Mono', monospace;
}

.product-catalog-card-body {
  display: grid;
  gap: 11px;
  padding: 14px 0 0;
}

.product-catalog-card-title {
  display: grid;
  gap: 8px;
}

.product-catalog-card-title h3 {
  min-height: 38px;
  margin: 0;
  color: var(--product-ink);
  font-size: 15px;
  font-weight: 600;
  line-height: 1.45;
}

.product-catalog-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.product-catalog-tags small {
  padding: 5px 7px;
  color: #5d839c;
  border: 1px solid rgba(22, 121, 197, .14);
  font-size: 10px;
}

.product-catalog-action {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  padding: 10px 0 0;
  border: 0;
  border-top: 1px solid var(--product-line);
  color: var(--product-blue);
  background: transparent;
  cursor: pointer;
  font-size: 12px;
  text-align: left;
}

.product-catalog-action span {
  font-size: 18px;
  transition: transform 180ms ease;
}

.product-catalog-action:hover span {
  transform: translate(3px, -3px);
}

@media (min-width: 901px) {
  .product-catalog-card {
    transition: border-color 180ms ease;
  }

  .product-catalog-card:hover {
    transform: none;
  }

  .product-catalog-card-body {
    gap: 13px;
    padding-top: 16px;
  }

  .product-catalog-specs {
    display: grid;
    grid-template-columns: minmax(0, .78fr) minmax(0, 1.22fr);
    gap: 14px;
    margin: 0;
    padding: 12px 0 0;
    border-top: 1px solid var(--product-line);
  }

  .product-catalog-spec {
    display: grid;
    min-width: 0;
    gap: 5px;
  }

  .product-catalog-spec dt,
  .product-catalog-selection-reason > span,
  .product-catalog-card-detail dt {
    color: #7690a4;
    font: 10px/1.4 'DM Mono', monospace;
    letter-spacing: .08em;
  }

  .product-catalog-spec dd {
    margin: 0;
    color: var(--product-ink);
    font-size: 12px;
    line-height: 1.55;
  }

  .product-catalog-feature-list {
    display: grid;
    gap: 7px;
    margin: 0;
    padding: 0;
    color: #4f7088;
    font-size: 12px;
    line-height: 1.58;
    list-style: none;
  }

  .product-catalog-feature-list li {
    display: grid;
    grid-template-columns: 12px minmax(0, 1fr);
    gap: 5px;
  }

  .product-catalog-feature-list li::before {
    color: var(--product-blue);
    content: '+';
  }

  .product-catalog-selection-reason {
    display: grid;
    gap: 6px;
    padding-top: 12px;
    border-top: 1px solid var(--product-line);
  }

  .product-catalog-selection-reason p {
    margin: 0;
    color: #5e7b93;
    font-size: 12px;
    line-height: 1.65;
  }

  .product-catalog-detail-wrap {
    display: grid;
    gap: 10px;
  }

  .product-catalog-detail-toggle {
    display: flex;
    align-items: center;
    justify-content: space-between;
    width: 100%;
    min-height: 38px;
    padding: 0;
    border: 0;
    border-bottom: 1px solid var(--product-line);
    color: var(--product-blue);
    background: transparent;
    cursor: pointer;
    font-size: 12px;
    text-align: left;
  }

  .product-catalog-detail-toggle-icon {
    display: grid;
    width: 19px;
    height: 19px;
    place-items: center;
    border: 1px solid rgba(22, 121, 197, .3);
    color: var(--product-blue);
    font-size: 16px;
    line-height: 1;
    transition: transform 180ms ease, color 180ms ease, background 180ms ease;
  }

  .product-catalog-detail-toggle:hover .product-catalog-detail-toggle-icon,
  .product-catalog-detail-toggle:focus-visible .product-catalog-detail-toggle-icon,
  .product-catalog-detail-toggle[aria-expanded='true'] .product-catalog-detail-toggle-icon {
    color: #fff;
    background: var(--product-blue);
  }

  .product-catalog-detail-toggle[aria-expanded='true'] .product-catalog-detail-toggle-icon {
    transform: rotate(45deg);
  }

  .product-catalog-card-detail {
    display: block;
    padding: 2px 0 3px;
  }

  .product-catalog-card-detail dl {
    display: grid;
    gap: 9px;
    margin: 0;
  }

  .product-catalog-card-detail dl > div {
    display: grid;
    grid-template-columns: 64px minmax(0, 1fr);
    gap: 10px;
    align-items: start;
  }

  .product-catalog-card-detail dd {
    margin: 0;
    color: #52738a;
    font-size: 11px;
    line-height: 1.55;
  }

  .product-catalog-action {
    min-height: 42px;
    padding-top: 10px;
  }
}

@media (min-width: 981px) {
  .product-catalog-media {
    /* Keep the complete source image visible without introducing white bars. */
    background: #eaf4fb;
  }

  .product-catalog-media img {
    object-fit: contain;
  }

  .product-catalog-card:hover .product-catalog-media img {
    transform: none;
  }
}

@media (max-width: 980px) {
  .product-scenario-nav {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }

  .product-context-panel {
    grid-template-columns: 1fr auto;
    gap: 18px;
    padding: 28px;
  }

  .product-context-panel p {
    grid-column: 1 / -1;
    grid-row: 2;
  }

  .product-context-panel button {
    grid-column: 2;
    grid-row: 1;
  }

  .product-center-hero {
    grid-template-columns: 1fr;
    gap: 28px;
  }

  .product-center-back {
    justify-self: start;
    align-self: auto;
  }

  .product-center-metrics {
    max-width: 360px;
  }

  .product-center-overview {
    overflow: visible;
  }

  .product-center-layout {
    grid-template-columns: 220px minmax(0, 1fr);
    gap: 28px;
  }

  .product-center-overview-layout {
    grid-template-columns: 150px minmax(0, 1fr);
  }

  .product-overview-note {
    grid-column: 2;
  }

  .product-catalog-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 900px) {
  .product-center-overview {
    padding-right: 16px;
    padding-left: 16px;
  }

  .product-scenario-nav {
    display: none;
  }

  .product-category-nav--mobile {
    position: static;
    display: grid;
    gap: 0;
    margin-top: 0;
  }

  .product-category-nav--mobile .product-category-nav-heading {
    display: none;
  }

  .product-category-nav-list {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 6px;
  }

  .product-category-nav--mobile .product-category-item {
    display: grid;
    grid-template-columns: 20px minmax(0, 1fr) 18px;
    min-height: 58px;
    padding: 8px;
    border: 1px solid var(--product-line);
    border-radius: 12px;
    background: #fff;
    --product-category-shift: 0px;
  }

  .product-category-nav--mobile .product-category-item:hover,
  .product-category-nav--mobile .product-category-item.is-active {
    --product-category-shift: 0px;
    color: var(--product-blue);
    background: #eef7ff;
  }

  .product-category-nav--mobile .product-category-item > .product-category-arrow,
  .product-category-nav--mobile .product-category-item.is-active > .product-category-arrow {
    transform: none;
  }

  .product-category-nav--mobile .product-category-index {
    align-self: start;
    padding-top: 2px;
  }

  .product-category-nav--mobile .product-category-copy {
    gap: 3px;
  }

  .product-category-nav--mobile .product-category-copy strong {
    font-size: 12px;
  }

  .product-category-nav--mobile .product-category-copy small {
    font-size: 9px;
  }

  .product-catalog-grid {
    grid-template-columns: 1fr;
  }

  .product-center-heading {
    justify-items: start;
    margin: 26px 0 18px;
    text-align: left;
  }

  .product-heading-desktop {
    display: none;
  }

  .product-heading-mobile {
    display: inline;
  }

  .product-center-heading > span {
    width: 48px;
    height: 2px;
    margin-top: 0;
  }

  .product-catalog-heading {
    align-items: flex-start;
    flex-direction: column;
    gap: 8px;
  }

  .product-catalog-heading-actions {
    display: flex;
    align-items: center;
    justify-content: space-between;
    width: 100%;
  }

  .product-catalog-card {
    overflow: hidden;
    border: 1px solid var(--product-line);
    border-radius: 16px;
    background: #fff;
  }

  .product-catalog-card:hover {
    transform: none;
  }

  .product-catalog-media {
    aspect-ratio: 5 / 3;
    background: #eef3f5;
  }

  .product-catalog-media img {
    padding: 12px;
    object-fit: contain;
    transition: none;
  }

  .product-catalog-card:hover .product-catalog-media img {
    transform: none;
  }

  .product-catalog-card-body {
    gap: 12px;
    padding: 14px 14px 16px;
  }

  .product-catalog-card-title {
    gap: 6px;
  }

  .product-catalog-card-title > span {
    display: none;
  }

  .product-catalog-card-title h3 {
    min-height: 0;
    font-size: 17px;
  }

  .product-catalog-tags {
    gap: 8px 12px;
  }

  .product-catalog-tags small {
    padding: 0;
    border: 0;
    color: #5e7b93;
    font-size: 11px;
  }

  .product-catalog-feature-list {
    display: grid;
    gap: 6px;
    margin: 0;
    padding: 0;
    color: #5e7b93;
    font-size: 12px;
    line-height: 1.55;
    list-style: none;
  }

  .product-catalog-feature-list li {
    display: grid;
    grid-template-columns: 12px minmax(0, 1fr);
    gap: 5px;
  }

  .product-catalog-feature-list li::before {
    color: var(--product-blue);
    content: '—';
  }

  .product-catalog-pagination button {
    min-width: 44px;
    min-height: 44px;
  }

  .product-catalog-action {
    min-height: 44px;
  }
}

@media (max-width: 680px) {
  .product-scenario-nav {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .product-context-panel {
    grid-template-columns: 1fr;
    margin-top: 28px;
    padding: 24px 20px;
  }

  .product-context-panel p,
  .product-context-panel button {
    grid-column: auto;
    grid-row: auto;
  }

  .product-context-panel button {
    justify-self: start;
  }

  .product-center-heading {
    margin-top: 34px;
  }

  .product-category-strip {
    display: block;
    margin-bottom: 18px;
  }

  .product-category-strip-label {
    display: block;
    margin-bottom: 8px;
  }

  .product-center-overview-layout {
    grid-template-columns: 1fr;
  }

  .product-overview-note {
    grid-column: auto;
    border-top: 1px solid var(--product-line);
    border-left: 0;
    padding: 18px 0 0;
  }

  .product-center-catalog {
    margin-top: 34px;
  }

  .product-center-layout {
    grid-template-columns: 1fr;
  }

  .product-category-nav--mobile .product-category-nav-heading {
    display: none;
    width: 100%;
    padding: 0 0 10px;
    border: 0;
    color: inherit;
    background: transparent;
    cursor: pointer;
    text-align: left;
  }

  .product-category-toggle {
    margin-left: auto;
    color: var(--product-blue);
    font-size: 20px;
    line-height: 1;
  }

  .product-category-nav-list {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }

  .product-catalog-grid {
    grid-template-columns: 1fr;
  }
}
</style>
