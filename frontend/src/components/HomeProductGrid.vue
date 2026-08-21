<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { createGsapContext, gsap, prefersReducedMotion } from '../animations/gsap.js'
import { useSiteContent } from '../composables/useSiteContent.js'

const root = ref(null)
const siteContent = useSiteContent()
const products = computed(() => (
  Array.isArray(siteContent.content.productCatalog)
    ? siteContent.content.productCatalog
      .filter((product) => product?.key && product?.title)
      .slice(0, 8)
      .map((product) => ({
        key: product.key,
        title: product.title,
        image: product.image || '/cable-assets/hero-product-blue.png',
        use: product.tags?.[0] || product.voltage || '电缆产品',
      }))
    : []
))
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
      <a
        v-for="product in products"
        :key="product.key"
        class="home-product-card"
        href="/products/#product-system"
        :aria-label="`查看${product.title}`"
      >
        <img :src="product.image" :alt="product.title" loading="lazy" decoding="async" />
        <div class="home-product-card-copy">
          <div class="home-product-card-copy-content">
            <small>{{ product.use }}</small>
            <span>{{ product.title }}</span>
          </div>
        </div>
      </a>
    </div>
    <p v-if="!products.length" class="home-product-empty">产品内容正在由后台维护。</p>
    <a class="home-product-all" href="/products/#product-system">查看全部产品 <span aria-hidden="true">→</span></a>
  </section>
</template>

<style scoped>
.home-product-all {
  display: inline-flex;
  min-height: 44px;
  align-items: center;
  align-self: center;
  gap: 18px;
  margin-top: 28px;
  padding: 0 4px 7px;
  border-bottom: 1px solid var(--hh-blue-500);
  color: var(--hh-blue-500);
  font-size: 14px;
  font-weight: 600;
}

.home-product-empty {
  margin: 18px auto 0;
  color: var(--hh-text-secondary);
}

@media (max-width: 900px) {
  .home-product-section {
    padding: 62px 16px 52px;
    text-align: left;
  }

  .home-product-section > .kicker,
  .home-product-section > h2,
  .home-product-intro {
    width: 100%;
  }

  .home-product-grid {
    width: 100%;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 10px;
  }

  .home-product-card {
    min-width: 0;
    border-radius: 12px;
    box-shadow: 0 8px 20px rgba(16, 50, 79, .08);
  }

  .home-product-card img {
    aspect-ratio: 1 / .82;
    object-fit: cover;
  }

  .home-product-card-copy {
    min-height: 88px;
    padding: 10px 11px 12px;
  }

  .home-product-card-copy span {
    display: -webkit-box;
    overflow: hidden;
    font-size: 14px;
    line-height: 1.4;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
  }

  .home-product-all {
    align-self: stretch;
    justify-content: space-between;
  }
}

@media (prefers-reduced-motion: reduce) {
  .home-product-card,
  .home-product-card img,
  .home-product-card-copy::before,
  .home-product-card-copy::after,
  .home-product-card-copy-content {
    transition: none !important;
  }
}
</style>
