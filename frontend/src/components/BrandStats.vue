<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { animateCounter, createGsapContext, prefersReducedMotion, gsap } from '../animations/gsap.js'

const props = defineProps({
  id: { type: String, default: undefined },
  imageSrc: { type: String, required: true },
  stats: { type: Array, default: () => [] },
})

const rootEl = ref(null)
const animatedValues = ref([])
const normalizedStats = computed(() => [
  { label: '占地面积', value: 3.3, suffix: '万平方米' },
  { label: '拥有员工', value: 120, suffix: '余人' },
  { label: '注册资金', value: 2, suffix: '亿元' },
  { label: '总资产', value: 3, suffix: '亿元' },
  { label: '年产销规模', value: 10, suffix: '亿元' },
])
let ctx = null
let observer = null

function runAnimation() {
  ctx?.revert()
  animatedValues.value = normalizedStats.value.map(() => 1)
  if (prefersReducedMotion()) {
    animatedValues.value = normalizedStats.value.map((item) => item.value)
    return
  }
  ctx = createGsapContext(rootEl.value, () => {
    const headings = rootEl.value.querySelectorAll('.brand-stats-panel > .kicker, .brand-stats-panel > h2, .about-claim')
    const intro = rootEl.value.querySelector('.about-copy')
    const cards = rootEl.value.querySelectorAll('.about-stat')
    const media = rootEl.value.querySelector('.about-media')
    const cta = rootEl.value.querySelector('.about-more')
    gsap.timeline({ defaults: { ease: 'power3.out' } })
      .fromTo(headings, { autoAlpha: 0, x: -20 }, { autoAlpha: 1, x: 0, duration: 0.45, stagger: 0.06 })
      .fromTo(cta, { autoAlpha: 0, y: 18 }, { autoAlpha: 1, y: 0, duration: 0.45 }, '-=0.12')
      .fromTo(media, { autoAlpha: 0, x: 36 }, { autoAlpha: 1, x: 0, duration: 0.7 })
      .fromTo(intro, { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: 0.55 }, '-=0.45')
      .fromTo(cards, { autoAlpha: 0, y: 18 }, { autoAlpha: 1, y: 0, duration: 0.45, stagger: 0.08 }, '-=0.25')
    normalizedStats.value.forEach((item, index) => {
      const precision = item.value < 10 ? 1 : 0
      animateCounter(
        { value: 1 },
        1,
        item.value,
        1800 + index * 200,
        (value) => { animatedValues.value[index] = value },
        () => { animatedValues.value[index] = item.value },
        precision,
      )
    })
  })
}

function resetAnimation() {
  ctx?.revert()
  ctx = null
  animatedValues.value = normalizedStats.value.map(() => 1)
}

onMounted(() => {
  if (prefersReducedMotion()) {
    animatedValues.value = normalizedStats.value.map((item) => item.value)
    return
  }
  observer = new IntersectionObserver((entries) => {
    const entry = entries.find((item) => item.target === rootEl.value)
    if (!entry) return
    if (entry.isIntersecting) runAnimation()
    else resetAnimation()
  }, { threshold: 0.2 })
  if (rootEl.value) observer.observe(rootEl.value)
})

onBeforeUnmount(() => { ctx?.revert(); observer?.disconnect() })
</script>

<template>
  <section :id="id" ref="rootEl" class="brand-stats about-section">
    <div class="brand-stats-panel">
      <p class="kicker">ABOUT US</p>
      <h2>关于我们</h2>
      <p class="about-claim">稳定制造，连接每一个用电场景</p>
      <div class="about-copy">
        <span class="about-badge">黄鹤电线电缆</span>
        <h3>武汉市黄鹤电线电缆一厂有限公司</h3>
        <p>武汉市黄鹤电线电缆一厂有限公司成立于2002年4月4日，注册地位于武汉市东西湖金银潭经济发展区，是专业生产电线电缆的现代化企业。制造车间、生产线设备、检验测试设备均达国内先进水平，主要产品有35kV及以下交联聚乙烯绝缘电力电缆，光伏电缆、0.6/1kV矿物质绝缘柔性防火系列电力电缆、10kV及1KV架空电缆、控制电缆、裸导线，布电线，预制分支线电缆等多种产品，已形成了年产销10亿元的能力，拥有“黄鹤人HUANGHEREN”等自主品牌。</p>
      </div>
      <div class="brand-stats-grid about-stats-grid">
        <article v-for="(item, index) in normalizedStats" :key="item.label" class="about-stat">
          <span>{{ item.label }}</span>
          <strong>{{ animatedValues[index] ?? item.value }}<small>{{ item.suffix }}</small></strong>
        </article>
      </div>
      <a class="about-more" href="/about/">了解企业实力 <span aria-hidden="true">→</span></a>
    </div>
    <div class="brand-stats-media about-media">
      <img alt="黄鹤电线电缆厂区" class="brand-stats-image" :src="imageSrc" />
      <div class="about-media-caption">
        <strong>武汉东西湖生产基地</strong>
        <span>HUANGHE CABLE · EST. 2002</span>
      </div>
    </div>
  </section>
</template>
