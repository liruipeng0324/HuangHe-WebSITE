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
const chartWidth = 1560
const chartHeight = 540
const centerX = 760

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

function buildLayout(root) {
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
      x: centerX,
      y: 18 + index * 88,
    })
  })

  const majorGap = majorNodes.length > 1 ? 244 : 0
  const majorStart = centerX - ((majorNodes.length - 1) * majorGap) / 2
  majorNodes.forEach((node, index) => {
    nodes.push({
      ...node,
      parentId: chiefEngineer.id,
      kind: 'major',
      level: 3,
      order: index + 1,
      x: majorStart + index * majorGap,
      y: 266,
    })

    const children = node.children || []
    const childGap = children.length > 1 ? 84 : 0
    children.forEach((child, childIndex) => {
      nodes.push({
        ...child,
        parentId: node.id,
        kind: 'department',
        level: 4,
        x: majorStart + index * majorGap + (childIndex - (children.length - 1) / 2) * childGap,
        y: 386,
      })
    })
  })

  directNodes.forEach((node, index) => {
    nodes.push({
      ...node,
      parentId: generalManager.id,
      kind: 'direct',
      level: 2,
      x: centerX + 500 + index * 92,
      y: 104,
    })
  })

  return nodes
}

const layoutNodes = computed(() => buildLayout(organizationData))

const directNodes = computed(() => layoutNodes.value.filter((node) => node.kind === 'direct'))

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

function relativeRect(element, rootRect) {
  const rect = element.getBoundingClientRect()
  return {
    left: rect.left - rootRect.left,
    right: rect.right - rootRect.left,
    top: rect.top - rootRect.top,
    bottom: rect.bottom - rootRect.top,
    centerX: rect.left + rect.width / 2 - rootRect.left,
  }
}

function calculatePath(parent, child, rootRect) {
  const parentRect = relativeRect(parent, rootRect)
  const childRect = relativeRect(child, rootRect)
  const branchY = parentRect.bottom + Math.max(22, (childRect.top - parentRect.bottom) / 2)

  return `M ${parentRect.centerX} ${parentRect.bottom} V ${branchY} H ${childRect.centerX} V ${childRect.top}`
}

function recalculatePaths() {
  if (!chartEl.value) return

  const rootRect = chartEl.value.getBoundingClientRect()
  svgSize.value = {
    width: chartEl.value.clientWidth,
    height: chartEl.value.clientHeight,
  }

  paths.value = layoutEdges.value.flatMap((edge) => {
    const parent = nodeEls.value[edge.parentId]
    const child = nodeEls.value[edge.childId]
    if (!parent || !child) return []

    return [{
      id: `${edge.parentId}-${edge.childId}`,
      parentId: edge.parentId,
      childId: edge.childId,
      path: calculatePath(parent, child, rootRect),
    }]
  })
}

async function refreshLayout() {
  await nextTick()
  recalculatePaths()
}

let resizeObserver = null

onMounted(async () => {
  await refreshLayout()
  window.addEventListener('resize', recalculatePaths)

  if (typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(recalculatePaths)
    resizeObserver.observe(chartEl.value)
    resizeObserver.observe(viewportEl.value)
    Object.values(nodeEls.value).forEach((node) => resizeObserver.observe(node))
  }
})

watch(layoutNodes, refreshLayout, { deep: true })

onBeforeUnmount(() => {
  window.removeEventListener('resize', recalculatePaths)
  resizeObserver?.disconnect()
})
</script>

<template>
  <section class="organization-chart" aria-labelledby="organization-chart-title">
    <header class="organization-chart-heading" data-about-reveal>
      <div>
        <span class="kicker">ORGANIZATION</span>
        <h2 id="organization-chart-title">组织机构</h2>
      </div>
      <p>围绕制造主业建立生产、质量、设备与市场服务协同体系。</p>
    </header>

    <div ref="viewportEl" class="organization-chart-viewport">
      <div
        ref="chartEl"
        class="organization-chart-canvas"
        :style="{ width: `${chartWidth}px`, height: `${chartHeight}px` }"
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
          :style="{ left: `${directNodes[0].x - 55}px`, top: '76px' }"
        >总经理直属</span>

        <ul class="organization-chart-nodes" aria-label="组织架构节点">
          <li
            v-for="node in layoutNodes"
            :key="node.id"
            :ref="(element) => setNodeRef(element, node.id)"
            class="organization-chart-node"
            :class="[`is-${node.kind}`, `is-level-${node.level}`]"
            :style="{ left: `${node.x}px`, top: `${node.y}px` }"
            @mouseenter="hoveredNodeId = node.id"
            @mouseleave="hoveredNodeId = null"
          >
            <div class="organization-chart-card">
              <span v-if="node.kind === 'major'" class="organization-chart-node-code">0{{ node.order }}</span>
              <span>{{ node.name }}</span>
            </div>
          </li>
        </ul>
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

.organization-chart-canvas {
  position: relative;
  margin-inline: auto;
  min-width: var(--organization-chart-width);
  min-height: var(--organization-chart-height);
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
  transition: opacity 180ms ease, stroke-width 180ms ease;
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
    max-width: 520px;
    text-align: left;
  }
}

/* 修改移动端断点：当前断点允许组织架构保持完整宽度并横向触摸滑动。 */
@media (max-width: 760px) {
  .organization-chart-heading h2 {
    font-size: 2.3rem;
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
