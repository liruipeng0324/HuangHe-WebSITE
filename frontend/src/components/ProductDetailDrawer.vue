<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'

const props = defineProps({
  product: {
    type: Object,
    default: null,
  },
  open: {
    type: Boolean,
    default: false,
  },
})

const emit = defineEmits(['close'])

const closeButtonRef = ref(null)
const previousActiveElement = ref(null)
const dialogTitleId = 'product-detail-drawer-title'
let previousBodyOverflow = ''
let bodyWasLocked = false
let drawerWasOpen = false

function hasValue(value) {
  if (Array.isArray(value)) {
    return value.some((item) => typeof item === 'string' && item.trim())
  }
  return typeof value === 'string' && value.trim().length > 0
}

function listItems(value) {
  if (Array.isArray(value)) {
    return value.filter((item) => typeof item === 'string' && item.trim())
  }
  return hasValue(value) ? [value] : []
}

const productDetail = computed(() => {
  const detail = props.product?.detail
  return detail && typeof detail === 'object' && !Array.isArray(detail) ? detail : {}
})

const detailFields = computed(() => {
  const detail = productDetail.value
  const fields = [
    { key: 'standards', label: '执行标准', value: detail.standards, list: true, chipList: true },
    { key: 'ratedVoltage', label: '额定电压', value: detail.ratedVoltage },
    { key: 'conductorRange', label: '导体规格', value: detail.conductorRange },
    { key: 'coreOptions', label: '芯数', value: detail.coreOptions, list: true, chipList: true },
    { key: 'bendingRadius', label: '弯曲半径', value: detail.bendingRadius },
    { key: 'models', label: '电缆型号', value: detail.models, list: true, chipList: true },
    { key: 'productCategories', label: '产品类别', value: detail.productCategories, list: true, chipList: true },
    { key: 'operatingTemperature', label: '工作温度', value: detail.operatingTemperature, list: true },
    { key: 'application', label: '适用场景', value: detail.application },
    { key: 'notes', label: '技术备注', value: detail.notes, list: true },
  ]

  return fields.filter((field) => hasValue(field.value))
})

const detailGroups = computed(() => {
  const fieldsByKey = new Map(detailFields.value.map((field) => [field.key, field]))
  const groups = [
    {
      key: 'standards-and-basic-parameters',
      label: '标准与基本参数',
      fieldKeys: ['standards', 'ratedVoltage', 'conductorRange', 'coreOptions', 'bendingRadius'],
    },
    {
      key: 'models-and-product-categories',
      label: '型号与产品类别',
      fieldKeys: ['models', 'productCategories'],
    },
    {
      key: 'operation-and-application',
      label: '运行与应用',
      fieldKeys: ['operatingTemperature', 'application'],
    },
    {
      key: 'technical-notes',
      label: '技术备注',
      fieldKeys: ['notes'],
    },
  ]

  return groups
    .map((group) => ({
      ...group,
      fields: group.fieldKeys.map((key) => fieldsByKey.get(key)).filter(Boolean),
    }))
    .filter((group) => group.fields.length)
})

const legacyFields = computed(() => {
  const product = props.product || {}
  const detailKeys = new Set(detailFields.value.map((field) => field.key))
  const fields = [
    { key: 'legacyVoltage', label: '额定电压', value: product.voltage, hidden: detailKeys.has('ratedVoltage') },
    { key: 'insulation', label: product.insulationLabel || '绝缘类型', value: product.insulation },
    { key: 'legacyApplication', label: product.applicableSceneLabel || '适用场景', value: product.applicableScene, hidden: detailKeys.has('application') },
    { key: 'specification', label: '参数说明', value: product.specification },
    { key: 'featureList', label: '产品特性', value: product.featureList, list: true },
  ]

  return fields.filter((field) => !field.hidden && hasValue(field.value))
})

const productCode = computed(() => {
  const key = props.product?.key
  return typeof key === 'string' && key.trim()
    ? key.toUpperCase().replaceAll('-', ' ')
    : '资料待补充'
})

function lockBodyScroll() {
  if (typeof document === 'undefined') return
  if (!bodyWasLocked) {
    previousBodyOverflow = document.body.style.overflow
    bodyWasLocked = true
  }
  document.body.style.overflow = 'hidden'
}

function restoreBodyScroll() {
  if (typeof document === 'undefined' || !bodyWasLocked) return
  document.body.style.overflow = previousBodyOverflow
  bodyWasLocked = false
}

function focusCloseButton() {
  nextTick(() => {
    if (props.open) closeButtonRef.value?.focus()
  })
}

function captureFocus() {
  if (typeof document !== 'undefined') previousActiveElement.value = document.activeElement
}

function restoreFocus() {
  const element = previousActiveElement.value
  previousActiveElement.value = null
  if (element && typeof element.focus === 'function' && element.isConnected) element.focus()
}

function closeDrawer(event) {
  event?.stopPropagation()
  emit('close')
}

function handleKeydown(event) {
  if (event.key !== 'Escape' || !props.open || !props.product) return
  closeDrawer(event)
}

watch([() => props.open, () => props.product], ([isOpen, product]) => {
  const shouldOpen = Boolean(isOpen && product)
  if (shouldOpen && !drawerWasOpen) {
    drawerWasOpen = true
    captureFocus()
    lockBodyScroll()
    focusCloseButton()
    return
  }

  if (!shouldOpen && drawerWasOpen) {
    drawerWasOpen = false
    restoreBodyScroll()
    restoreFocus()
  }
}, { immediate: true })

onMounted(() => window.addEventListener('keydown', handleKeydown))

onBeforeUnmount(() => {
  window.removeEventListener('keydown', handleKeydown)
  restoreBodyScroll()
  restoreFocus()
})
</script>

<template>
  <Teleport to="body">
    <Transition name="product-detail-drawer">
      <div
        v-if="open && product"
        class="product-detail-drawer-overlay"
        tabindex="-1"
        @click.self="closeDrawer"
        @keydown.escape="closeDrawer"
      >
        <aside
          class="product-detail-drawer-panel"
          role="dialog"
          aria-modal="true"
          :aria-labelledby="dialogTitleId"
        >
          <header class="product-detail-drawer-header">
            <div>
              <span class="product-detail-drawer-kicker">PRODUCT DETAIL / {{ productCode }}</span>
              <h2 :id="dialogTitleId">{{ product.title || '产品详情' }}</h2>
            </div>
            <button
              ref="closeButtonRef"
              type="button"
              class="product-detail-drawer-close"
              aria-label="关闭产品详情"
              @click="closeDrawer"
            >
              <span aria-hidden="true">×</span>
            </button>
          </header>

          <div v-if="product.image" class="product-detail-drawer-media">
            <img :src="product.image" :alt="product.title || '产品图片'">
          </div>

          <div class="product-detail-drawer-content">
            <div class="product-detail-drawer-summary">
              <div>
                <span>产品编码</span>
                <strong>{{ productCode }}</strong>
              </div>
              <div>
                <span>额定电压</span>
                <strong>{{ productDetail.ratedVoltage || product.voltage || '资料待补充' }}</strong>
              </div>
            </div>

            <section v-if="detailGroups.length" class="product-detail-drawer-section">
              <div class="product-detail-drawer-section-heading">
                <h3>技术资料</h3>
                <span aria-hidden="true"></span>
              </div>
              <div
                v-for="group in detailGroups"
                :key="group.key"
                class="product-detail-drawer-data-group"
              >
                <h4>{{ group.label }}</h4>
                <dl class="product-detail-drawer-fields">
                  <div v-for="field in group.fields" :key="field.key">
                    <dt>{{ field.label }}</dt>
                    <dd v-if="field.chipList">
                      <ul class="product-detail-drawer-chip-list">
                        <li v-for="item in listItems(field.value)" :key="item">{{ item }}</li>
                      </ul>
                    </dd>
                    <dd v-else-if="field.list">
                      <ul>
                        <li v-for="item in listItems(field.value)" :key="item">{{ item }}</li>
                      </ul>
                    </dd>
                    <dd v-else>{{ field.value }}</dd>
                  </div>
                </dl>
              </div>
            </section>

            <p v-else class="product-detail-drawer-empty">当前产品暂无独立 DOCX 参数，以下保留现有产品信息。</p>

            <section v-if="legacyFields.length" class="product-detail-drawer-section product-detail-drawer-section--legacy">
              <div class="product-detail-drawer-section-heading">
                <h3>产品信息</h3>
                <span aria-hidden="true"></span>
              </div>
              <dl class="product-detail-drawer-fields">
                <div v-for="field in legacyFields" :key="field.key">
                  <dt>{{ field.label }}</dt>
                  <dd v-if="field.list">
                    <ul>
                      <li v-for="item in listItems(field.value)" :key="item">{{ item }}</li>
                    </ul>
                  </dd>
                  <dd v-else>{{ field.value }}</dd>
                </div>
              </dl>
            </section>
          </div>
        </aside>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.product-detail-drawer-overlay {
  position: fixed;
  z-index: 1200;
  inset: 0;
  display: flex;
  justify-content: flex-end;
  overflow: hidden;
  background: rgba(8, 31, 52, .58);
}

.product-detail-drawer-panel {
  box-sizing: border-box;
  width: 100%;
  max-width: 100%;
  height: 100%;
  overflow-x: hidden;
  overflow-y: auto;
  overscroll-behavior: contain;
  border-left: 1px solid rgba(22, 121, 197, .28);
  color: #0c2943;
  background: #fff;
}

.product-detail-drawer-header {
  position: sticky;
  z-index: 1;
  top: 0;
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 24px;
  padding: 26px 30px 22px;
  border-bottom: 1px solid rgba(22, 121, 197, .18);
  background: rgba(255, 255, 255, .98);
}

.product-detail-drawer-kicker {
  display: block;
  margin-bottom: 8px;
  color: #6c879b;
  font: 10px/1.4 'DM Mono', monospace;
  letter-spacing: .1em;
}

.product-detail-drawer-header h2 {
  max-width: 520px;
  margin: 0;
  color: #0c2943;
  font-size: clamp(24px, 2.4vw, 36px);
  font-weight: 600;
  letter-spacing: -.05em;
  line-height: 1.18;
}

.product-detail-drawer-close {
  display: grid;
  flex: 0 0 44px;
  width: 44px;
  height: 44px;
  place-items: center;
  border: 1px solid rgba(22, 121, 197, .28);
  color: #1679c5;
  background: transparent;
  cursor: pointer;
  font-size: 28px;
  line-height: 1;
}

.product-detail-drawer-close:hover,
.product-detail-drawer-close:focus-visible {
  color: #fff;
  background: #1679c5;
}

.product-detail-drawer-close:focus-visible {
  outline: 2px solid #0c2943;
  outline-offset: 3px;
}

.product-detail-drawer-media {
  position: relative;
  display: grid;
  height: clamp(148px, 20vw, 220px);
  min-height: 0;
  overflow: hidden;
  place-items: center;
  border-bottom: 1px solid rgba(22, 121, 197, .12);
  background: #eef6fb;
}

.product-detail-drawer-media img {
  position: absolute;
  inset: 0;
  display: block;
  width: 100%;
  height: 100%;
  object-fit: contain;
}

.product-detail-drawer-content {
  position: relative;
  z-index: 0;
  padding: 24px 30px 40px;
  background: #fff;
}

.product-detail-drawer-summary {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 18px;
  padding: 0 0 22px;
  border-bottom: 1px solid rgba(22, 121, 197, .16);
}

.product-detail-drawer-summary div {
  display: grid;
  gap: 6px;
  min-width: 0;
}

.product-detail-drawer-summary span,
.product-detail-drawer-fields dt {
  color: #46677d;
  font: 10px/1.4 'DM Mono', monospace;
  font-weight: 600;
  letter-spacing: .08em;
}

.product-detail-drawer-summary strong {
  color: #0c2943;
  font-size: 14px;
  font-weight: 600;
  line-height: 1.5;
  overflow-wrap: anywhere;
}

.product-detail-drawer-section {
  padding-top: 24px;
}

.product-detail-drawer-section--legacy {
  margin-top: 24px;
  border-top: 1px solid rgba(22, 121, 197, .16);
}

.product-detail-drawer-section-heading {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 14px;
}

.product-detail-drawer-section-heading h3 {
  margin: 0;
  color: #0c2943;
  font-size: 16px;
  font-weight: 600;
}

.product-detail-drawer-section-heading span {
  display: block;
  width: 42px;
  height: 2px;
  background: #1679c5;
}

.product-detail-drawer-fields {
  display: grid;
  gap: 0;
  margin: 0;
}

.product-detail-drawer-fields > div {
  display: grid;
  grid-template-columns: minmax(86px, 112px) minmax(0, 1fr);
  gap: 16px;
  align-items: start;
  padding: 10px 0;
  border-bottom: 1px solid rgba(22, 121, 197, .1);
}

.product-detail-drawer-fields > div:last-child {
  border-bottom: 0;
}

.product-detail-drawer-fields dd {
  min-width: 0;
  margin: 0;
  color: #42637b;
  font-size: 13px;
  line-height: 1.7;
  overflow-wrap: anywhere;
}

.product-detail-drawer-fields ul {
  display: grid;
  gap: 6px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.product-detail-drawer-fields li {
  position: relative;
  padding-left: 14px;
}

.product-detail-drawer-fields li::before {
  position: absolute;
  top: .72em;
  left: 0;
  width: 5px;
  height: 5px;
  background: #1679c5;
  content: '';
}

.product-detail-drawer-data-group {
  padding-top: 18px;
}

.product-detail-drawer-data-group + .product-detail-drawer-data-group {
  margin-top: 14px;
  border-top: 1px solid rgba(22, 121, 197, .12);
}

.product-detail-drawer-data-group h4 {
  margin: 0 0 8px;
  color: #0c2943;
  font-size: 12px;
  font-weight: 600;
  letter-spacing: .04em;
  line-height: 1.5;
}

.product-detail-drawer-fields ul.product-detail-drawer-chip-list {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  align-items: flex-start;
}

.product-detail-drawer-fields .product-detail-drawer-chip-list li {
  position: static;
  padding: 4px 8px;
  border: 1px solid rgba(22, 121, 197, .2);
  border-radius: 999px;
  color: #255b79;
  background: #f1f8fc;
  font-size: 11px;
  line-height: 1.45;
  overflow-wrap: anywhere;
}

.product-detail-drawer-fields .product-detail-drawer-chip-list li::before {
  display: none;
}

.product-detail-drawer-empty {
  margin: 24px 0 0;
  padding: 14px 16px;
  border: 1px solid rgba(22, 121, 197, .14);
  color: #5b788e;
  font-size: 13px;
  line-height: 1.7;
}

.product-detail-drawer-enter-active,
.product-detail-drawer-leave-active {
  transition: opacity .45s ease;
}

.product-detail-drawer-enter-active .product-detail-drawer-panel,
.product-detail-drawer-leave-active .product-detail-drawer-panel {
  transition: transform .45s cubic-bezier(.22, .7, .2, 1);
}

.product-detail-drawer-enter-from,
.product-detail-drawer-leave-to {
  opacity: 0;
}

.product-detail-drawer-enter-from .product-detail-drawer-panel,
.product-detail-drawer-leave-to .product-detail-drawer-panel {
  transform: translateX(100%);
}

@media (min-width: 901px) {
  .product-detail-drawer-panel {
    width: min(50vw, 760px);
    min-width: 520px;
  }
}

@media (max-width: 900px) {
  .product-detail-drawer-panel {
    width: calc(100vw - 16px);
  }

  .product-detail-drawer-header {
    padding: 20px 20px 18px;
  }

  .product-detail-drawer-content {
    padding: 20px 20px 32px;
  }

  .product-detail-drawer-media {
    height: 148px;
  }
}

@media (max-width: 520px) {
  .product-detail-drawer-summary {
    grid-template-columns: 1fr;
    gap: 14px;
  }

  .product-detail-drawer-fields > div {
    grid-template-columns: 84px minmax(0, 1fr);
    gap: 12px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .product-detail-drawer-enter-active,
  .product-detail-drawer-leave-active,
  .product-detail-drawer-enter-active .product-detail-drawer-panel,
  .product-detail-drawer-leave-active .product-detail-drawer-panel {
    transition-duration: 1ms;
  }
}
</style>
