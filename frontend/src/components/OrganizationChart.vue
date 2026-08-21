<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import organizationData from '../data/organizationData.js'

const chartEl = ref(null)
const viewportEl = ref(null)
const nodeEls = ref({})
const paths = ref([])
const svgSize = ref({ width: 0, height: 0 })
const hoveredNodeId = ref(null)

// 修改组织数据：frontend/src/data/organizationData.js
const MIN_READABLE_SCALE = 0.7
const chartWidth = 1560
const chartHeight = 540
const centerX = 760
const standardChart = Object.freeze({
  width: chartWidth,
  height: chartHeight,
  centerX,
  majorGap: 244,
  directStart: centerX + 500,
  directStep: 92,
  childGap: 84,
  coreStart: 18,
  coreStep: 88,
  majorTop: 266,
  departmentTop: 386,
  directTop: 104,
  directLabelTop: 76,
})
const compactChart = Object.freeze({
  width: 1220,
  height: 520,
  centerX: 610,
  majorGap: 184,
  directStart: 1000,
  directStep: 82,
  childGap: 84,
  coreStart: 18,
  coreStep: 88,
  majorTop: 266,
  departmentTop: 386,
  directTop: 104,
  directLabelTop: 76,
})
const mobileChart = Object.freeze({
  width: 440,
  height: 360,
  centerX: 220,
  majorGap: 80,
  directStart: 316,
  directStep: 60,
  childGap: 40,
  coreStart: 14,
  coreStep: 64,
  majorTop: 206,
  departmentTop: 270,
  directTop: 160,
  directLabelTop: 136,
})
const chartMetrics = ref(standardChart)
const organizationFit = ref({
  layout: 'wide',
  mode: 'fit',
  scale: 1,
  designWidth: standardChart.width,
  designHeight: standardChart.height,
  frameWidth: standardChart.width,
  frameHeight: standardChart.height,
})
const organizationRootStyle = computed(() => ({
  '--organization-chart-width': `${chartMetrics.value.width}px`,
  '--organization-chart-height': `${chartMetrics.value.height}px`,
}))

function setNodeRef(element, id) {
  if (element) nodeEls.value[id] = element
}

function isPathActive(line) {
  return hoveredNodeId.value && (
    line.parentId === hoveredNodeId.value || line.childId === hoveredNodeId.value
  )
}

function getMainBranch(root) {
  const branch = [root]
  let current = root

  while (current.children?.length) {
    const nonDirectChildren = current.children.filter((child) => !child.direct)
    if (nonDirectChildren.length !== 1) break
    current = nonDirectChildren[0]
    branch.push(current)
  }

  return branch
}

function buildLayout(root, metrics = standardChart) {
  const mainBranch = getMainBranch(root)
  const chairman = mainBranch[0]
  const generalManager = mainBranch[1]
  const chiefEngineer = mainBranch[2]
  const majorNodes = chiefEngineer?.children?.filter((node) => !node.direct) || []
  const directNodes = generalManager?.children?.filter((node) => node.direct) || []
  const nodes = []

  mainBranch.forEach((node, index) => {
    nodes.push({
      ...node,
      parentId: index > 0 ? mainBranch[index - 1].id : null,
      kind: 'core',
      level: index,
      x: metrics.centerX,
      y: metrics.coreStart + index * metrics.coreStep,
    })
  })

  const majorGap = majorNodes.length > 1 ? metrics.majorGap : 0
  const majorStart = metrics.centerX - ((majorNodes.length - 1) * majorGap) / 2
  majorNodes.forEach((node, index) => {
    nodes.push({
      ...node,
      parentId: chiefEngineer.id,
      kind: 'major',
      level: 3,
      order: index + 1,
      x: majorStart + index * majorGap,
      y: metrics.majorTop,
    })

    const children = node.children || []
    const childGap = children.length > 1 ? metrics.childGap : 0
    children.forEach((child, childIndex) => {
      nodes.push({
        ...child,
        parentId: node.id,
        kind: 'department',
        level: 4,
        x: majorStart + index * majorGap + (childIndex - (children.length - 1) / 2) * childGap,
        y: metrics.departmentTop,
      })
    })
  })

  directNodes.forEach((node, index) => {
    nodes.push({
      ...node,
      parentId: generalManager.id,
      kind: 'direct',
      level: 2,
      x: metrics.directStart + index * metrics.directStep,
      y: metrics.directTop,
    })
  })

  return nodes
}

const layoutNodes = computed(() => buildLayout(organizationData, chartMetrics.value))

const directNodes = computed(() => layoutNodes.value.filter((node) => node.kind === 'direct'))

const mobileChairman = computed(() => organizationData)
const mobileGeneralManager = computed(() => (
  mobileChairman.value.children?.find((node) => !node.direct) || null
))
const mobileChiefEngineer = computed(() => (
  mobileGeneralManager.value?.children?.find((node) => !node.direct) || null
))
const mobileDirectReports = computed(() => (
  mobileGeneralManager.value?.children?.filter((node) => node.direct) || []
))
const mobileMajorBranches = computed(() => (
  mobileChiefEngineer.value?.children?.filter((node) => !node.direct) || []
))

const layoutEdges = computed(() => {
  const edges = []

  function visit(node) {
    node.children?.forEach((child) => {
      edges.push({ parentId: node.id, childId: child.id })
      visit(child)
    })
  }

  visit(organizationData)
  return edges
})

function relativeRect(element, rootRect, scale = 1) {
  const rect = element.getBoundingClientRect()
  const normalizedScale = Math.max(scale || 1, Number.EPSILON)
  return {
    left: (rect.left - rootRect.left) / normalizedScale,
    right: (rect.right - rootRect.left) / normalizedScale,
    top: (rect.top - rootRect.top) / normalizedScale,
    bottom: (rect.bottom - rootRect.top) / normalizedScale,
    centerX: (rect.left + rect.width / 2 - rootRect.left) / normalizedScale,
  }
}

function calculatePath(parent, child, rootRect, scale) {
  const parentRect = relativeRect(parent, rootRect, scale)
  const childRect = relativeRect(child, rootRect, scale)
  const branchY = parentRect.bottom + Math.max(22, (childRect.top - parentRect.bottom) / 2)

  return `M ${parentRect.centerX} ${parentRect.bottom} V ${branchY} H ${childRect.centerX} V ${childRect.top}`
}

function recalculatePaths() {
  if (!chartEl.value) return

  const rootRect = chartEl.value.getBoundingClientRect()
  const scale = organizationFit.value.scale || 1
  svgSize.value = {
    width: chartMetrics.value.width,
    height: chartMetrics.value.height,
  }

  paths.value = layoutEdges.value.flatMap((edge) => {
    const parent = nodeEls.value[edge.parentId]
    const child = nodeEls.value[edge.childId]
    if (!parent || !child) return []

    return [{
      id: `${edge.parentId}-${edge.childId}`,
      parentId: edge.parentId,
      childId: edge.childId,
      path: calculatePath(parent, child, rootRect, scale),
    }]
  })
}

function updateOrganizationFit() {
  if (!viewportEl.value) return

  const measuredWidth = viewportEl.value.clientWidth
  const viewportWidth = Math.min(measuredWidth, viewportEl.value.getBoundingClientRect().width)
  const layout = viewportWidth <= 760 ? 'mobile' : (viewportWidth <= 1100 ? 'compact' : 'wide')
  const design = layout === 'mobile' ? mobileChart : (layout === 'compact' ? compactChart : standardChart)
  const naturalScale = viewportWidth > 0 ? Math.min(1, viewportWidth / design.width) : 1
  // 移动端必须完整呈现整张 PC 架构图，允许缩小但不切换为横向裁剪模式。
  const mode = layout === 'mobile' || naturalScale >= MIN_READABLE_SCALE ? 'fit' : 'scroll'
  const scale = mode === 'fit' ? naturalScale : 1
  const wasScrollable = organizationFit.value.mode === 'scroll'

  chartMetrics.value = design
  organizationFit.value = {
    layout,
    mode,
    scale,
    designWidth: design.width,
    designHeight: design.height,
    frameWidth: design.width * scale,
    frameHeight: design.height * scale,
  }

  if (mode === 'scroll' && !wasScrollable) viewportEl.value.scrollLeft = 0
}

async function refreshLayout() {
  await nextTick()
  updateOrganizationFit()
  await nextTick()
  recalculatePaths()
}

let resizeObserver = null

onMounted(async () => {
  await refreshLayout()
  window.addEventListener('resize', refreshLayout)

  if (typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(() => refreshLayout())
    resizeObserver.observe(chartEl.value)
    resizeObserver.observe(viewportEl.value)
    Object.values(nodeEls.value).forEach((node) => resizeObserver.observe(node))
  }
})

watch(layoutNodes, refreshLayout, { deep: true })

onBeforeUnmount(() => {
  window.removeEventListener('resize', refreshLayout)
  resizeObserver?.disconnect()
})
</script>

<template>
  <section
    class="organization-chart"
    :data-diagram-layout="organizationFit.layout"
    :data-diagram-mode="organizationFit.mode"
    :style="organizationRootStyle"
    aria-labelledby="organization-chart-title"
  >
    <header class="organization-chart-heading" data-about-reveal>
      <div>
        <span class="kicker">ORGANIZATION</span>
        <h2 id="organization-chart-title">组织机构</h2>
      </div>
      <p>围绕制造主业建立生产、质量、设备与市场服务协同体系。</p>
    </header>

    <div class="organization-chart-mobile" aria-label="组织机构层级">
      <div class="organization-chart-mobile-core">
        <span class="organization-chart-mobile-node is-chairman">{{ mobileChairman.name }}</span>
        <span v-if="mobileGeneralManager" class="organization-chart-mobile-node is-general-manager">{{ mobileGeneralManager.name }}</span>
      </div>
      <div v-if="mobileDirectReports.length" class="organization-chart-mobile-direct-compact">
        <span class="organization-chart-mobile-direct-label">总经理直属</span>
        <div class="organization-chart-mobile-direct-items">
          <span
            v-for="node in mobileDirectReports"
            :key="node.id"
            class="organization-chart-mobile-node is-direct"
          >{{ node.name }}</span>
        </div>
      </div>
      <div v-if="mobileChiefEngineer" class="organization-chart-mobile-compact-list">
        <span class="organization-chart-mobile-node is-chief-engineer">{{ mobileChiefEngineer.name }}</span>
        <div
          v-for="branch in mobileMajorBranches"
          :key="branch.id"
          class="organization-chart-mobile-branch"
        >
          <span class="organization-chart-mobile-node is-branch">{{ branch.name }}</span>
          <div class="organization-chart-mobile-departments">
            <span
              v-for="department in branch.children || []"
              :key="department.id"
              class="organization-chart-mobile-node is-department"
            >{{ department.name }}</span>
          </div>
        </div>
      </div>
    </div>

    <div
      ref="viewportEl"
      class="organization-chart-viewport"
      data-about-reveal
      :aria-describedby="organizationFit.mode === 'scroll' ? 'organization-chart-scroll-hint' : undefined"
    >
      <p
        v-if="organizationFit.mode === 'scroll'"
        id="organization-chart-scroll-hint"
        class="organization-chart-scroll-hint"
      >横向滚动查看完整组织机构</p>
      <div
        class="organization-chart-fit-frame"
        :style="{ width: `${organizationFit.frameWidth}px`, height: `${organizationFit.frameHeight}px` }"
      >
        <div
          ref="chartEl"
          class="organization-chart-canvas"
          :style="{
            width: `${organizationFit.designWidth}px`,
            height: `${organizationFit.designHeight}px`,
            transform: `scale(${organizationFit.scale})`,
            transformOrigin: 'top left',
            margin: '0',
          }"
        >
        <svg
          class="organization-chart-lines"
          :viewBox="`0 0 ${svgSize.width || chartWidth} ${svgSize.height || chartHeight}`"
          preserveAspectRatio="none"
          aria-hidden="true"
          focusable="false"
        >
          <path
            v-for="line in paths"
            :key="line.id"
            :class="{ 'is-active': isPathActive(line) }"
            :d="line.path"
          />
        </svg>

        <span
          v-if="directNodes.length"
          class="organization-chart-direct-label"
          :style="{ left: `${directNodes[0].x - 55}px`, top: `${chartMetrics.directLabelTop}px` }"
        >总经理直属</span>

        <ul class="organization-chart-nodes" aria-label="组织架构节点">
          <li
            v-for="node in layoutNodes"
            :key="node.id"
            :ref="(element) => setNodeRef(element, node.id)"
            class="organization-chart-node"
            :class="[`is-${node.kind}`, `is-level-${node.level}`]"
            :style="{ left: `${node.x}px`, top: `${node.y}px` }"
            tabindex="0"
            @mouseenter="hoveredNodeId = node.id"
            @mouseleave="hoveredNodeId = null"
            @focusin="hoveredNodeId = node.id"
            @focusout="hoveredNodeId = null"
          >
            <div class="organization-chart-card">
              <span v-if="node.kind === 'major'" class="organization-chart-node-code">0{{ node.order }}</span>
              <span>{{ node.name }}</span>
            </div>
          </li>
        </ul>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.organization-chart {
  --organization-blue: #1687d9;
  --organization-blue-deep: #0c6fb8;
  --organization-blue-soft: #eaf6ff;
  --organization-line: #1687d9;
  --organization-chart-width: 1560px;
  --organization-chart-height: 540px;
  width: 100%;
  color: #10324f;
}

.organization-chart-heading {
  display: flex;
  align-items: end;
  justify-content: space-between;
  gap: 32px;
  width: min(100%, var(--organization-chart-width));
  margin: 0 auto 28px;
}

.organization-chart-heading h2 {
  margin: 7px 0 0;
  color: #10324f;
  font-size: clamp(2rem, 4vw, 3.4rem);
  letter-spacing: -.045em;
  line-height: 1.05;
}

.organization-chart-heading p {
  max-width: none;
  margin: 0 0 5px;
  color: #5c7890;
  font-size: 14px;
  line-height: 1.7;
  text-align: right;
  white-space: nowrap;
}

.organization-chart-viewport {
  width: 100%;
  overflow-x: auto;
  scrollbar-width: none;
  scroll-snap-type: x proximity;
}

.organization-chart-viewport::-webkit-scrollbar {
  display: none;
}

.organization-chart[data-diagram-mode='scroll'] .organization-chart-viewport {
  scrollbar-width: thin;
}

.organization-chart[data-diagram-mode='scroll'] .organization-chart-viewport::-webkit-scrollbar {
  display: block;
  height: 8px;
}

.organization-chart-scroll-hint {
  margin: 0 0 10px;
  color: #5c7890;
  font-size: 12px;
  line-height: 1.5;
}

.organization-chart-fit-frame {
  position: relative;
}

.organization-chart-canvas {
  position: relative;
  margin: 0;
  min-width: var(--organization-chart-width);
  min-height: var(--organization-chart-height);
  transform-origin: top left;
  isolation: isolate;
  background:
    radial-gradient(circle at 50% 4%, rgba(22, 135, 217, .06), transparent 26%),
    linear-gradient(180deg, rgba(234, 246, 255, .24), transparent 42%);
}

.organization-chart-direct-label {
  position: absolute;
  z-index: 1;
  padding: 4px 9px;
  border-left: 2px solid var(--organization-blue);
  color: #5c7890;
  font: 600 11px/1.2 'DM Mono', monospace;
  letter-spacing: .08em;
  white-space: nowrap;
}

.organization-chart-lines {
  position: absolute;
  inset: 0;
  z-index: 0;
  width: 100%;
  height: 100%;
  overflow: visible;
  pointer-events: none;
}

/* 修改连接线样式：统一在此处调整 SVG 线宽、颜色和端点。 */
.organization-chart-lines path {
  fill: none;
  stroke: #4a9bd0;
  stroke-width: 2;
  stroke-linecap: round;
  stroke-linejoin: round;
  vector-effect: non-scaling-stroke;
  opacity: .58;
  transition: opacity 180ms ease, stroke 180ms ease;
}

.organization-chart-lines path.is-active {
  opacity: 1;
  stroke: var(--organization-blue);
  stroke-width: 3;
  stroke-dasharray: 8 8;
  animation: organization-signal-flow 700ms linear infinite;
}

.organization-chart-nodes {
  position: absolute;
  inset: 0;
  z-index: 1;
  margin: 0;
  padding: 0;
  list-style: none;
}

.organization-chart-node {
  position: absolute;
  transform: translateX(-50%);
}

.organization-chart-card {
  position: relative;
  display: grid;
  width: 150px;
  height: 52px;
  box-sizing: border-box;
  place-items: center;
  border: 1.5px solid var(--organization-blue);
  border-radius: 8px;
  background: linear-gradient(145deg, #fafdff, var(--organization-blue-soft));
  box-shadow: 0 4px 10px rgba(22, 135, 217, .07);
  color: var(--organization-blue-deep);
  font-size: 16px;
  font-weight: 700;
  white-space: nowrap;
  transition: transform 180ms ease, box-shadow 180ms ease, border-color 180ms ease;
}

.organization-chart-node:hover .organization-chart-card {
  transform: translateY(-4px);
  border-color: var(--organization-blue-deep);
  box-shadow: 0 10px 20px rgba(22, 135, 217, .16);
}

.organization-chart-node:focus-visible .organization-chart-card {
  transform: translateY(-4px);
  border-color: var(--organization-blue-deep);
  box-shadow: 0 10px 20px rgba(22, 135, 217, .16);
  outline: 3px solid rgba(22, 135, 217, .28);
  outline-offset: 4px;
}

.organization-chart-node-code {
  position: absolute;
  top: 7px;
  right: 9px;
  color: rgba(22, 135, 217, .48);
  font: 700 9px/1 'DM Mono', monospace;
  letter-spacing: .05em;
}

.organization-chart-node.is-core .organization-chart-card {
  width: 168px;
  border-color: var(--organization-blue-deep);
  background: linear-gradient(145deg, #126fae, #1687d9);
  box-shadow: 0 7px 16px rgba(12, 111, 184, .16);
  color: #fff;
}

.organization-chart-node.is-core .organization-chart-node-code {
  color: rgba(255, 255, 255, .62);
}

.organization-chart-node.is-level-0 .organization-chart-card {
  width: 190px;
  height: 58px;
  background: linear-gradient(145deg, #0d639f, #1687d9);
  font-size: 18px;
}

.organization-chart-node.is-level-1 .organization-chart-card {
  width: 180px;
  height: 56px;
  font-size: 17px;
}

.organization-chart-node.is-level-2 .organization-chart-card {
  width: 168px;
  height: 52px;
}

.organization-chart-node.is-level-2 .organization-chart-card {
  background: linear-gradient(145deg, #e8f5ff, #d5edfc);
  color: #0c6fb8;
}

.organization-chart-node.is-major .organization-chart-card {
  border-top: 3px solid var(--organization-blue);
  background: #fff;
  color: #164d72;
  font-size: 15px;
  box-shadow: 0 4px 12px rgba(22, 135, 217, .06);
}

.organization-chart-node.is-department .organization-chart-card {
  width: 72px;
  height: 112px;
  border-color: rgba(22, 135, 217, .72);
  background: linear-gradient(180deg, #f6fbff, #e2f2fc);
  box-shadow: none;
  color: #2b78ad;
  writing-mode: vertical-rl;
  text-orientation: upright;
  letter-spacing: .08em;
}

.organization-chart-node.is-direct .organization-chart-card {
  width: 86px;
  height: 52px;
  border-color: rgba(22, 135, 217, .72);
  background: #f5fbff;
  box-shadow: none;
  font-size: 13px;
}

@keyframes organization-signal-flow {
  to { stroke-dashoffset: -16; }
}

/* 修改节点尺寸：核心岗位、主要岗位和底层部门卡片统一在这里调整。 */
@media (max-width: 900px) {
  .organization-chart-heading {
    align-items: start;
    flex-direction: column;
    gap: 12px;
  }

  .organization-chart-heading p {
    width: 100%;
    max-width: 520px;
    text-align: left;
    white-space: normal;
    overflow-wrap: anywhere;
  }

  .organization-chart-card {
    transition: transform 180ms ease, box-shadow 180ms ease, border-color 180ms ease;
  }
}

/* 修改移动端断点：当前断点允许组织架构保持完整宽度并横向触摸滑动。 */
@media (max-width: 760px) {
  .organization-chart-heading {
    gap: 12px;
    margin-bottom: 18px;
  }

  .organization-chart-heading p {
    max-width: 100%;
    text-align: left;
    white-space: normal;
  }

  .organization-chart[data-diagram-layout='mobile'] .organization-chart-node.is-level-0 .organization-chart-card {
    width: 128px;
    height: 42px;
    font-size: 18px;
  }

  .organization-chart[data-diagram-layout='mobile'] .organization-chart-node.is-level-1 .organization-chart-card {
    width: 122px;
    height: 40px;
    font-size: 17px;
  }

  .organization-chart[data-diagram-layout='mobile'] .organization-chart-node.is-level-2 .organization-chart-card {
    width: 110px;
    height: 38px;
    font-size: 15px;
  }

  .organization-chart[data-diagram-layout='mobile'] .organization-chart-node.is-major .organization-chart-card {
    width: 72px;
    height: 44px;
    font-size: 15px;
    line-height: 1.1;
  }

  .organization-chart[data-diagram-layout='mobile'] .organization-chart-node.is-major .organization-chart-node-code {
    top: 3px;
    right: 3px;
    font-size: 7px;
  }

  .organization-chart[data-diagram-layout='mobile'] .organization-chart-node.is-department .organization-chart-card {
    width: 36px;
    height: 72px;
    font-size: 14px;
  }

  .organization-chart[data-diagram-layout='mobile'] .organization-chart-node.is-direct .organization-chart-card {
    width: 54px;
    height: 36px;
    font-size: 14px;
  }

  .organization-chart-heading h2 {
    font-size: clamp(32px, 8.5vw, 36px);
  }

  .organization-chart-viewport {
    margin-right: -24px;
    padding-right: 24px;
  }

  .organization-chart-canvas {
    margin-left: 0;
    margin-right: 0;
  }
}

@media (prefers-reduced-motion: reduce) {
  .organization-chart-lines path,
  .organization-chart-card {
    transition: none;
  }

  .organization-chart-lines path.is-active {
    animation: none;
  }
}
</style>
