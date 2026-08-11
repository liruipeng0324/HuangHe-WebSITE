<script setup>
import { nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import BrandStats from './components/BrandStats.vue'
import MarketNetwork from './components/MarketNetwork.vue'
import InquiryDrawer from './components/InquiryDrawer.vue'
import NewsHighlights from './components/NewsHighlights.vue'
import ProductsHero from './components/ProductsHero.vue'
import SiteFooter from './components/SiteFooter.vue'
import SiteHeader from './components/SiteHeader.vue'
import InternalPage from './InternalPage.vue'
import { createGsapContext, gsap, prefersReducedMotion, scrollFadeInAll } from './animations/gsap.js'
import { positionAnchorTarget } from './utils/navigation-anchor.js'

const isHome = window.location.pathname === '/'
const inquiryOpen = ref(false)
const currentSlide = ref(0)
const progressVersion = ref(0)
const reducedMotion = prefersReducedMotion()
const desktopScrollMedia = window.matchMedia('(min-width: 901px)')
const slideDuration = 8000
let heroCtx = null
let timer = null
let wheelTimer = null
let wheelLocked = false
let heroTimeline = null
let branchWheelTimer = null
let branchWheelLocked = false

function usesDesktopScreenScroll() {
  return desktopScrollMedia.matches
}

const heroSlides = [
  {
    key: 'company',
    image: '/cable-assets/workshop-floor.jpg',
    label: '企业概览',
    eyebrow: 'HUANGHE CABLE',
    navigationText: '认识黄鹤电缆',
    title: '专业制造 可靠连接',
    description: '专注电线电缆制造 为输配电 建筑配电 工业控制与特种用电场景提供稳定产品。',
    actionText: '了解黄鹤',
    href: '/about/',
  },
  {
    key: 'products',
    image: '/cable-assets/hero-cable.jpg',
    label: '产品中心',
    eyebrow: 'PRODUCT SYSTEM',
    navigationText: '完整产品体系',
    title: '从工程需求到适配产品',
    description: '覆盖35kV及以下电力电缆 架空导线 控制电缆 光伏电缆等产品体系。',
    actionText: '浏览产品',
    href: '/products/',
  },
  {
    key: 'market',
    image: '/cable-assets/power-grid.jpg',
    label: '市场与服务',
    eyebrow: 'MARKET & SERVICE',
    navigationText: '工程支持入口',
    title: '立足湖北 服务全国',
    description: '以武汉为服务中心 为国内外项目提供清晰稳定的业务与技术支持。',
    actionText: '查看服务网络',
    href: '/market/',
  },
  {
    key: 'news',
    image: '/cable-assets/workshop-floor.jpg',
    label: '新闻资讯',
    eyebrow: 'NEWS & EVENTS',
    navigationText: '企业动态与行业信息',
    title: '记录制造 也关注行业',
    description: '了解企业动态 产品进展与电线电缆行业资讯。',
    actionText: '查看新闻',
    href: '/news/',
  },
]

const activeSlide = () => heroSlides[currentSlide.value]
const heroAssetOverrides = {
  company: '/cable-assets/hero-transmission-smart-grid.png',
  products: '/cable-assets/hero-power-hub-substation.png',
  market: '/cable-assets/hero-network.png',
  news: '/cable-assets/hero-cable-connect.png',
}

function stopAutoSlide() {
  if (timer) clearTimeout(timer)
  timer = null
}

function scheduleAutoSlide() {
  stopAutoSlide()
  if (reducedMotion) return
  timer = window.setTimeout(() => {
    selectSlide((currentSlide.value + 1) % heroSlides.length)
  }, slideDuration)
}

function resetAutoSlide() {
  progressVersion.value += 1
  scheduleAutoSlide()
}

function animateHero(index) {
  if (reducedMotion || !heroCtx) return
  const root = document.querySelector('.hero-stage')
  const copy = document.querySelector('.hero-copy')
  if (!root || !copy) return
  heroTimeline?.kill()
  heroTimeline = gsap.timeline({ defaults: { ease: 'power3.out' } })
  heroTimeline
    .fromTo(copy.children, { autoAlpha: 0, y: 12 }, { autoAlpha: 1, y: 0, duration: 0.4, stagger: 0.045 }, 0.06)
    .fromTo(root.querySelectorAll('.hero-entry'), { borderColor: 'transparent' }, { borderColor: 'var(--hh-border-strong)', duration: 0.35, stagger: 0.03 }, 0)
  void index
}

function selectSlide(index) {
  if (index !== currentSlide.value) {
    currentSlide.value = index
    nextTick(() => animateHero(index))
  }
  resetAutoSlide()
}

function handleHomeWheel(event) {
  if (!isHome || Math.abs(event.deltaY) < 8) return
  event.preventDefault()
  if (wheelLocked) return
  wheelLocked = true
  const viewport = window.innerHeight
  const currentPage = Math.round(window.scrollY / viewport)
  const direction = event.deltaY > 0 ? 1 : -1
  const targetPage = Math.min(5, Math.max(0, currentPage + direction))
  window.scrollTo({ top: targetPage * viewport, behavior: 'smooth' })
  wheelTimer = window.setTimeout(() => {
    wheelLocked = false
  }, 650)
}

function getBranchSlides() {
  return [...document.querySelectorAll(
    '.internal-page > .page-hero-screen, .internal-page > .internal-hero, .internal-page > .internal-body:not(.contact-page-body), .internal-page > .contact-page-body > .contact-screen, .internal-page > .products-hero, .internal-page > .product-system, .internal-page > .application-scenarios, .internal-page > .market-network, .internal-page > .market-partners, .internal-page > .market-projects, .internal-page > .market-project-archive, .honors-page > .honors-screen, .about-editorial > .about-editorial-section, .site-footer',
  )]
}

function handleBranchWheel(event) {
  if (isHome || Math.abs(event.deltaY) < 8) return

  const slides = getBranchSlides()
  if (slides.length < 2 || branchWheelLocked) {
    if (slides.length >= 2) event.preventDefault()
    return
  }

  const currentScroll = window.scrollY + window.innerHeight * 0.35
  let currentIndex = 0
  slides.forEach((slide, index) => {
    const top = slide.getBoundingClientRect().top + window.scrollY
    if (top <= currentScroll) currentIndex = index
  })

  // The footer is intentionally shorter than a viewport. At the document
  // bottom its top may still be below the selection threshold, so treat it as
  // the active screen to keep the upward transition from skipping screen 2.
  const atDocumentBottom = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 8
  if (atDocumentBottom) currentIndex = slides.length - 1

  const direction = event.deltaY > 0 ? 1 : -1
  const activeSlide = slides[currentIndex]
  const boundaryTolerance = 8
  if (activeSlide) {
    const rect = activeSlide.getBoundingClientRect()
    const slideTop = rect.top + window.scrollY
    const slideBottom = rect.bottom + window.scrollY
    const viewportTop = window.scrollY
    const viewportBottom = viewportTop + window.innerHeight
    const slideExceedsViewport = slideBottom - slideTop > window.innerHeight + boundaryTolerance
    const hasRoomWithinSlide = direction > 0
      ? viewportBottom < slideBottom - boundaryTolerance
      : viewportTop > slideTop + boundaryTolerance

    if (slideExceedsViewport && hasRoomWithinSlide) return
  }

  const targetIndex = Math.min(slides.length - 1, Math.max(0, currentIndex + direction))

  if (targetIndex === currentIndex) return

  event.preventDefault()
  branchWheelLocked = true
  if (targetIndex === 0) {
    // The fixed header is already reserved in the document flow. Returning to
    // screen 1 must therefore land at the real document top, not at the
    // hero's visual start below the header.
    window.scrollTo({ top: 0, left: 0, behavior: 'smooth' })
  } else {
    slides[targetIndex]?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  branchWheelTimer = window.setTimeout(() => {
    branchWheelLocked = false
  }, 800)
}

onMounted(async () => {
  if (!isHome) {
    if (window.location.pathname === '/products/' && !window.location.hash) {
      history.scrollRestoration = 'manual'
      window.scrollTo({ top: 0, left: 0, behavior: 'auto' })
    }
    if (usesDesktopScreenScroll()) {
      document.documentElement.classList.add('branch-scroll-lock')
      window.addEventListener('wheel', handleBranchWheel, { passive: false })
    }
    if (window.location.hash) {
      await nextTick()
      await Promise.allSettled([document.fonts?.ready])
      window.requestAnimationFrame(() => {
        window.requestAnimationFrame(() => positionAnchorTarget(window.location.hash))
      })
    }
    return
  }
  history.scrollRestoration = 'manual'
  window.scrollTo({ top: 0, left: 0, behavior: 'auto' })
  if (usesDesktopScreenScroll()) {
    document.documentElement.classList.add('home-scroll-lock')
    document.querySelector('.home-main')?.style.setProperty('min-height', '500dvh')
    window.addEventListener('wheel', handleHomeWheel, { passive: false })
  }
  const homeRoot = document.querySelector('.home-main')
  heroCtx = createGsapContext(homeRoot, () => {
    scrollFadeInAll('.brand-stats, .product-system, .news-highlights, .home-contact-cta', homeRoot, { fromY: 18, stagger: 0.1 })
  })
  scheduleAutoSlide()
})

onBeforeUnmount(() => {
  heroTimeline?.kill()
  heroCtx?.revert()
  stopAutoSlide()
  window.removeEventListener('wheel', handleHomeWheel)
  if (wheelTimer) window.clearTimeout(wheelTimer)
  window.removeEventListener('wheel', handleBranchWheel)
  if (branchWheelTimer) window.clearTimeout(branchWheelTimer)
  branchWheelLocked = false
  document.documentElement.classList.remove('branch-scroll-lock')
  document.documentElement.classList.remove('home-scroll-lock')
  history.scrollRestoration = 'auto'
})
</script>

<template>
  <InternalPage v-if="!isHome" />
  <div v-else class="site-shell">
    <SiteHeader active-path="/" @open-inquiry="inquiryOpen = true" />
    <main class="home-main">
      <section class="hero-stage">
        <div class="hero-media" aria-hidden="true">
          <img
            v-for="(slide, index) in heroSlides"
            :key="slide.key"
            class="hero-image"
            :class="{ active: currentSlide === index }"
            :src="heroAssetOverrides[slide.key] || slide.image"
            :alt="`${slide.label}背景`"
            decoding="async"
            :fetchpriority="index === 0 ? 'high' : 'low'"
          />
          <div class="hero-wash"></div>
        </div>
        <div class="hero-copy">
          <p class="kicker">{{ activeSlide().eyebrow }}</p>
          <h1>{{ activeSlide().title }}</h1>
          <p class="hero-description">{{ activeSlide().description }}</p>
          <div class="hero-actions">
            <a class="button-fill" :href="activeSlide().href">
              {{ activeSlide().actionText }}
              <span aria-hidden="true">→</span>
            </a>
          </div>
        </div>
        <nav class="hero-entries" aria-label="首页栏目入口">
          <button
            v-for="(slide, index) in heroSlides"
            :key="slide.key"
            class="hero-entry"
            :class="{ active: currentSlide === index }"
            type="button"
            :aria-pressed="currentSlide === index"
            @click.stop="selectSlide(index)"
          >
            <strong>{{ slide.label }}</strong>
            <small>{{ slide.navigationText }}</small>
            <i
              :key="currentSlide === index ? progressVersion : `idle-${index}`"
              aria-hidden="true"
            ></i>
          </button>
        </nav>
      </section>

      <BrandStats image-src="/cable-assets/factory.jpg" :stats="[
        { label: '应用场景', value: 5, suffix: '类', description: '覆盖输配电、建筑、工业控制等场景' },
        { label: '产品目录', value: 9, suffix: '项', description: '统一维护的电线电缆产品入口' },
        { label: '本地素材', value: 3, suffix: '组', description: '生产车间、电力网络与电缆视觉' },
        { label: '咨询入口', value: 1, suffix: '处', description: '统一连接项目沟通与后台接口' },
      ]" />
      <ProductsHero home />
      <MarketNetwork @open-inquiry="inquiryOpen = true" />
      <NewsHighlights />
    </main>
    <SiteFooter @open-inquiry="inquiryOpen = true" />
    <InquiryDrawer v-model:show="inquiryOpen" />
  </div>
</template>
