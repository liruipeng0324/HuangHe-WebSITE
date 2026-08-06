<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { createGsapContext, gsap, prefersReducedMotion } from '../animations/gsap.js'

const props = defineProps({
  variant: { type: String, default: 'home' },
})
const emit = defineEmits(['open-inquiry'])
const root = ref(null)
const mapReady = ref(false)
const isActive = ref(false)
const isMarketPage = props.variant === 'market-page'
const facts = [
  { value: '湖北', label: '公司立足湖北' },
  { value: '30+', label: '驻外办事处 30 余家' },
  { value: '全国', label: '产品销售网络遍布全国' },
  { value: '海外', label: '出口马来西亚、新加坡、越南等国家' },
]
const headquarters = { name: '武汉总部', lat: 30.53, lon: 114.36, x: '69.44%', y: '46.16%' }
const domesticNodes = [
  { name: '北京', lat: 39.90, lon: 116.41, x: '70.67%', y: '30.35%' },
  { name: '华东', lat: 31.23, lon: 121.47, x: '80.95%', y: '44.22%' },
  { name: '广州', lat: 23.13, lon: 113.26, x: '68.92%', y: '58.84%' },
  { name: '成都', lat: 30.67, lon: 104.07, x: '52.5%', y: '46.95%' },
  { name: '上海', lat: 31.23, lon: 121.47, x: '80.95%', y: '44.22%' },
  { name: '济南', lat: 36.65, lon: 117.12, x: '73.72%', y: '35.4%' },
  { name: '福州', lat: 26.07, lon: 119.30, x: '78.25%', y: '53.4%' },
  { name: '西安', lat: 34.34, lon: 108.94, x: '60.8%', y: '38.8%' },
  { name: '呼和浩特', lat: 40.82, lon: 111.67, x: '63.8%', y: '28.2%' },
  { name: '沈阳', lat: 41.8, lon: 123.43, x: '83.8%', y: '25.7%' },
  { name: '昆明', lat: 25.04, lon: 102.71, x: '50.6%', y: '56.2%' },
  { name: '南宁', lat: 22.82, lon: 108.32, x: '58.8%', y: '60.1%' },
  { name: '西宁', lat: 36.62, lon: 101.78, x: '48.8%', y: '35.4%' },
  { name: '兰州', lat: 36.06, lon: 103.83, x: '52.2%', y: '36.9%' },
  { name: '南昌', lat: 28.68, lon: 115.85, x: '69.8%', y: '49.8%' },
  { name: '长沙', lat: 28.23, lon: 112.94, x: '66%', y: '50.6%' },
]
const overseasNodes = [
  { name: '越南', lat: 16.05, lon: 108.20, x: '60.8%', y: '72%', dx: '18px', dy: '-14px' },
  { name: '马来西亚', lat: 3.14, lon: 101.69, x: '47.69%', y: '91.67%', dx: '-80px', dy: '-8px' },
  { name: '新加坡', lat: 1.29, lon: 103.85, x: '51.98%', y: '94.67%', dx: '18px', dy: '-2px' },
]
const marketPageCoverage = [
  {
    index: '01',
    title: '国内项目',
    description: '面向全国工程项目，承接产品选型、交付要求与技术支持沟通。',
    meta: '全国协同',
  },
  {
    index: '02',
    title: '渠道合作',
    description: '依托驻外办事处连接区域需求，建立持续供货与服务协同。',
    meta: '30+ 办事处',
  },
  {
    index: '03',
    title: '出口业务',
    description: '服务马来西亚、新加坡、越南等东南亚市场的业务咨询。',
    meta: '东南亚',
  },
]

let ctx
let observer
let entryTimeline
let lastIntersectionState = false
let mapReadyPromise

const waitForMapDecode = (image) => {
  if (!image) return Promise.resolve()
  if (!mapReadyPromise) {
    mapReadyPromise = (async () => {
      if (!image.complete) await new Promise((resolve) => image.addEventListener('load', resolve, { once: true }))
      if (image.decode) await image.decode().catch(() => {})
    })()
  }
  return mapReadyPromise
}

onMounted(async () => {
  const image = root.value?.querySelector('.market-map-image')
  await waitForMapDecode(image)
  mapReady.value = true
  if (prefersReducedMotion()) {
    isActive.value = true
    return
  }
  ctx = createGsapContext(root.value, () => {
    entryTimeline = gsap.timeline({ paused: true, defaults: { ease: 'power3.out' } })
      .fromTo('.market-network-heading, .market-page-network-heading', { autoAlpha: 0, y: 18 }, { autoAlpha: 1, y: 0, duration: 0.32 })
      .fromTo('.market-node--hq', { autoAlpha: 0, scale: 0.65 }, { autoAlpha: 1, scale: 1, duration: 0.22 }, '-=0.25')
      .fromTo('.market-node--domestic', { autoAlpha: 0, scale: 0.72 }, { autoAlpha: 1, scale: 1, duration: 0.22, stagger: 0.03 }, '-=0.1')
      .fromTo('.market-node--overseas', { autoAlpha: 0, scale: 0.72 }, { autoAlpha: 1, scale: 1, duration: 0.2, stagger: 0.03 }, '-=0.12')
      .fromTo('.market-fact, .market-page-service-row', { autoAlpha: 0, y: 18 }, { autoAlpha: 1, y: 0, duration: 0.24, stagger: 0.03 }, '-=0.16')
      .fromTo('.market-actions, .market-page-contact', { autoAlpha: 0, y: 12 }, { autoAlpha: 1, y: 0, duration: 0.25 }, '-=0.1')
  })
  observer = new IntersectionObserver((entries) => {
    const entry = entries.find((item) => item.target === root.value)
    if (!entry) return
    if (entry.isIntersecting === lastIntersectionState) return
    lastIntersectionState = entry.isIntersecting
    if (entry.isIntersecting) {
      isActive.value = true
      entryTimeline?.restart()
    } else {
      isActive.value = false
      entryTimeline?.pause(0)
    }
  }, { threshold: 0.25 })
  observer.observe(root.value)
})

onBeforeUnmount(() => {
  ctx?.revert()
  observer?.disconnect()
  isActive.value = false
  lastIntersectionState = false
  entryTimeline = null
})
</script>

<template>
  <section
    :id="isMarketPage ? 'network' : undefined"
    ref="root"
    class="market-network"
    :class="{ 'market-network--active': isActive, 'market-network--page': isMarketPage }"
    aria-labelledby="market-network-title"
  >
    <div class="market-network-layout">
      <div class="market-map-panel">
        <div class="market-map-canvas">
          <div class="market-map-sheet" :class="{ 'market-map-sheet--ready': mapReady }">
            <div class="market-world-map">
              <img class="market-map-image" src="/cable-assets/china-standard-map-gs2023-2762-optimized.jpg" alt="中国地图一比一千万界线版，有邻国、无河流" decoding="async" fetchpriority="high" />
            </div>
            <div class="market-asia-focus" aria-hidden="true"></div>
            <svg class="market-routes" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
              <path class="market-route-overseas market-route-overseas--vietnam" d="M69.44 46.16 Q63 58 60.8 72" />
              <path class="market-route-overseas market-route-overseas--malaysia" d="M69.44 46.16 Q55 66 47.69 91.67" />
              <path class="market-route-overseas market-route-overseas--singapore" d="M69.44 46.16 Q58 72 51.98 94.67" />
              <path class="market-route-domestic market-route-domestic--shanghai" d="M69.44 46.16 Q75 43 80.95 44.22" />
              <path class="market-route-domestic market-route-domestic--jinan" d="M69.44 46.16 Q71 38 73.72 35.4" />
              <path class="market-route-domestic market-route-domestic--fuzhou" d="M69.44 46.16 Q75 49 78.25 53.4" />
              <path class="market-route-domestic market-route-domestic--xian" d="M69.44 46.16 Q64 41 60.8 38.8" />
              <path class="market-route-domestic market-route-domestic--hohhot" d="M69.44 46.16 Q65 34 63.8 28.2" />
              <path class="market-route-domestic market-route-domestic--shenyang" d="M69.44 46.16 Q77 31 83.8 25.7" />
              <path class="market-route-domestic market-route-domestic--beijing" d="M69.44 46.16 Q69 36 70.67 30.35" />
              <path class="market-route-domestic market-route-domestic--guangzhou" d="M69.44 46.16 Q68 53 68.92 58.84" />
              <path class="market-route-domestic market-route-domestic--chengdu" d="M69.44 46.16 Q58 45 52.5 46.95" />
              <path class="market-route-domestic market-route-domestic--kunming" d="M69.44 46.16 Q57 53 50.6 56.2" />
              <path class="market-route-domestic market-route-domestic--nanning" d="M69.44 46.16 Q64 54 58.8 60.1" />
              <path class="market-route-domestic market-route-domestic--xining" d="M69.44 46.16 Q57 37 48.8 35.4" />
              <path class="market-route-domestic market-route-domestic--lanzhou" d="M69.44 46.16 Q59 39 52.2 36.9" />
              <path class="market-route-domestic market-route-domestic--nanchang" d="M69.44 46.16 Q72 48 69.8 49.8" />
              <path class="market-route-domestic market-route-domestic--changsha" d="M69.44 46.16 Q67 49 66 50.6" />
            </svg>
            <span class="market-node market-node--hq" :style="{ '--x': headquarters.x, '--y': headquarters.y }"><i></i><b class="market-node-label">{{ headquarters.name }}</b></span>
            <span v-for="node in domesticNodes" :key="node.name" class="market-node market-node--domestic" :style="{ '--x': node.x, '--y': node.y }"><i></i><b class="market-node-label">{{ node.name }}</b></span>
            <span v-for="node in overseasNodes" :key="node.name" class="market-node market-node--overseas" :style="{ '--x': node.x, '--y': node.y, '--label-x': node.dx, '--label-y': node.dy }"><i></i><b class="market-node-label">{{ node.name }}</b></span>
          </div>
        </div>
        <p class="market-map-approval">标准地图审图号：GS(2023)2762号</p>
      </div>

      <div v-if="!isMarketPage" class="market-network-content">
        <header class="market-network-heading">
          <p class="kicker">MARKET NETWORK</p>
          <h2 id="market-network-title"><span>立足湖北，服务全国</span><span>连接海外市场</span></h2>
          <p>以武汉为核心建立服务网络，为国内外项目提供稳定、清晰的业务连接。</p>
        </header>
        <div class="market-route-console">
          <p class="market-route-status"><span class="market-route-status-dot"></span>武汉总部 <b>→</b> 国内网络 <b>→</b> 东南亚市场</p>
          <div class="market-route-flow" aria-label="市场路线">
            <span class="market-route-flow-node market-route-flow-node--hq">武汉总部</span>
            <span class="market-route-flow-line"></span>
            <span class="market-route-flow-node">国内网络</span>
            <span class="market-route-flow-line"></span>
            <span class="market-route-flow-node market-route-flow-node--overseas">东南亚市场</span>
          </div>
        </div>
        <div class="market-facts">
          <article v-for="(fact, index) in facts" :key="fact.label" class="market-fact" :class="{ 'market-route-node--overseas': index === 3 }">
            <strong>{{ fact.value }}</strong>
            <span>{{ fact.label }}</span>
          </article>
        </div>
        <div class="market-actions">
          <a class="market-primary-action" href="/market/">招商合作 <span>→</span></a>
          <button class="market-secondary-action" type="button" @click="emit('open-inquiry')">项目咨询 <span>→</span></button>
        </div>
      </div>

      <div v-else class="market-network-content market-page-network-content">
        <header class="market-page-network-heading">
          <p class="kicker">SALES NETWORK / 服务覆盖</p>
          <h2 id="market-network-title"><span>从武汉出发</span><span>接入全国项目</span></h2>
          <p>销售网络不仅展示覆盖范围，也为工程、渠道与出口需求提供清晰的对接路径。</p>
        </header>

        <div class="market-page-hub">
          <div>
            <span>服务枢纽</span>
            <strong>武汉总部</strong>
            <p>湖北项目支持与全国业务协同</p>
          </div>
          <a href="tel:02785858233" aria-label="拨打武汉总部咨询热线 027-85858233">
            <span>咨询热线</span>
            <strong>027-85858233</strong>
          </a>
        </div>

        <div class="market-page-service-list" aria-label="销售网络服务范围">
          <article v-for="item in marketPageCoverage" :key="item.index" class="market-page-service-row">
            <span class="market-page-service-index">{{ item.index }}</span>
            <div>
              <strong>{{ item.title }}</strong>
              <p>{{ item.description }}</p>
            </div>
            <span class="market-page-service-meta">{{ item.meta }}</span>
          </article>
        </div>

        <div class="market-page-contact">
          <a href="#partners">查看合作方式 <span>↓</span></a>
          <button type="button" @click="emit('open-inquiry')">提交项目需求 <span>→</span></button>
        </div>
      </div>
    </div>
  </section>
</template>
