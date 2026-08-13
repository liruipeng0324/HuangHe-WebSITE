<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { createGsapContext, gsap, prefersReducedMotion } from '../animations/gsap.js'

const root = ref(null)
const products = [
  ['35kV及以下塑料绝缘电力电缆', '35KV电力电缆.jpg?v=20260810-3', '输配电场景'],
  ['0.6/1kV柔性矿物质绝缘防火系列电力电缆', '矿物绝缘电缆.png?v=20260810-3', '柔性防火'],
  ['光伏电缆', '光伏电缆PV1-F.png?v=20260810-3', '新能源应用'],
  ['450/750V塑料绝缘控制电缆', '控制电缆.png?v=20260810-3', '工业控制'],
  ['1KV塑料绝缘电力电缆', '低压电力电缆.jpg?v=20260810-3', '建筑配电'],
  ['10kV及1KV交联聚乙烯绝缘架空电缆', '架空绝缘导线.jpg?v=20260810-3', '架空输电'],
  ['JL/G1A钢芯铝绞线', '钢芯铝绞线.jpg?v=20260810-3', '电网导线'],
  ['预分支电缆', '预分支电缆.jpg?v=20260810-3', '建筑配电'],
]
let ctx
let observer
let entryTimeline

function runEntryAnimation() {
  entryTimeline?.restart()
}

onMounted(() => {
  if (prefersReducedMotion()) return
  ctx = createGsapContext(root.value, () => {
    const headings = root.value.querySelectorAll('.home-product-section > .kicker, .home-product-section > h2, .home-product-intro')
    const cards = root.value.querySelectorAll('.home-product-card')
    entryTimeline = gsap.timeline({ paused: true, defaults: { ease: 'power3.out' } })
      .fromTo(
        headings,
        { autoAlpha: 0, y: 16 },
        { autoAlpha: 1, y: 0, duration: 0.45, stagger: 0.06 },
      )
      .fromTo(
        cards,
        { autoAlpha: 0, y: 24, scale: 0.985 },
        { autoAlpha: 1, y: 0, scale: 1, duration: 0.55, stagger: 0.07, ease: 'power3.out' },
        '-=0.12',
      )
  })
  observer = new IntersectionObserver((entries) => {
    const entry = entries.find((item) => item.target === root.value)
    if (!entry) return
    if (entry.isIntersecting) runEntryAnimation()
    else entryTimeline?.pause(0)
  }, { threshold: 0.25 })
  if (root.value) observer.observe(root.value)
})

onBeforeUnmount(() => {
  ctx?.revert()
  observer?.disconnect()
  entryTimeline = null
})
</script>

<template>
  <section ref="root" class="home-product-section">
    <p class="kicker">PRODUCT CENTER</p>
    <h2>产品中心</h2>
    <p class="home-product-intro">覆盖输配电、建筑配电与工业控制场景</p>
    <div class="home-product-grid">
      <article v-for="[title, image, use] in products" :key="title" class="home-product-card" :class="{ 'home-product-card--photovoltaic': image.startsWith('光伏电缆PV1-F.png') }">
        <img :src="`/cable-assets/products/${image}`" :alt="title" loading="lazy" decoding="async" />
        <div class="home-product-card-copy">
          <div class="home-product-card-copy-content">
            <small>{{ use }}</small>
            <span>{{ title }}</span>
          </div>
        </div>
      </article>
    </div>
  </section>
</template>
