<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import BrandStats from './components/BrandStats.vue'
import MarketNetwork from './components/MarketNetwork.vue'
import InquiryDrawer from './components/InquiryDrawer.vue'
import NewsHighlights from './components/NewsHighlights.vue'
import ProductsHero from './components/ProductsHero.vue'
import SiteFooter from './components/SiteFooter.vue'
import SiteHeader from './components/SiteHeader.vue'
import InternalPage from './InternalPage.vue'
import { createGsapContext, gsap, prefersReducedMotion, scrollFadeInAll } from './animations/gsap.js'
import { useSiteContent } from './composables/useSiteContent.js'
import { defaultSiteContent } from './data/siteContent.js'
import {
  findNearestHomepageScreen,
  getHomepageSnapDistance,
  HOMEPAGE_SNAP_SELECTOR,
  isHomepageHeroViewport,
  shouldSnapHomepage,
} from './utils/homepage-scroll-snap.js'
import { positionAnchorTarget } from './utils/navigation-anchor.js'

const isHome = window.location.pathname === '/'
const inquiryOpen = ref(false)
const scenarioHeaderOverlay = ref(false)
const currentSlide = ref(0)
const progressVersion = ref(0)
const reducedMotion = prefersReducedMotion()
const slideDuration = 8000
const siteContent = useSiteContent()
let heroCtx = null
let footerCtx = null
let timer = null
let heroTimeline = null
let homepageSnapTimer = null
let homepageSnapLockTimer = null
let homepageSnapInFlight = false

const heroSlides = [
  {
    key: 'company',
    image: '/cable-assets/homepage-hero-company.png',
    label: '企业概览',
    eyebrow: 'HUANGHE CABLE',
    navigationText: '认识黄鹤电缆',
    title: '专注电缆制造',
    description: '面向多种用电场景，提供可靠电缆产品。',
    actionText: '了解黄鹤',
    href: '/about/',
  },
  {
    key: 'products',
    image: '/cable-assets/homepage-hero-products.png',
    label: '产品中心',
    eyebrow: 'PRODUCT SYSTEM',
    navigationText: '完整产品体系',
    title: '产品匹配工程',
    description: '覆盖电力、控制与光伏电缆产品。',
    actionText: '浏览产品',
    href: '/products/',
  },
  {
    key: 'market',
    image: '/cable-assets/power-grid.jpg',
    label: '市场与服务',
    eyebrow: 'MARKET & SERVICE',
    navigationText: '工程支持入口',
    title: '立足湖北，服务全国',
    description: '以武汉为中心，提供项目支持。',
    actionText: '查看服务网络',
    href: '/market/',
  },
  {
    key: 'news',
    image: '/cable-assets/workshop-floor.jpg',
    label: '新闻资讯',
    eyebrow: 'NEWS & EVENTS',
    navigationText: '企业动态与行业信息',
    title: '关注电缆行业',
    description: '查看企业与行业最新动态。',
    actionText: '查看新闻',
    href: '/news/',
  },
]

const activeSlide = () => heroSlides[currentSlide.value]
const heroAssetOverrides = {
  company: '/cable-assets/homepage-hero-company.png',
  products: '/cable-assets/homepage-hero-products.png',
  market: '/cable-assets/hero-network.png',
  news: '/cable-assets/hero-cable-connect.png',
}

const homepageScreenOrder = [
  { key: 'about', sortOrder: 10 },
  { key: 'application-scenarios', sortOrder: 20 },
  { key: 'market-network', sortOrder: 30 },
  { key: 'news-events', sortOrder: 40 },
]

const homepageScreenComponents = {
  about: BrandStats,
  'application-scenarios': ProductsHero,
  'market-network': MarketNetwork,
  'news-events': NewsHighlights,
}

const homepageScreenDefaults = homepageScreenOrder.map((screen) => ({
  ...(defaultSiteContent.homepageScreens.find((item) => item.key === screen.key) || {}),
  ...screen,
  component: homepageScreenComponents[screen.key],
}))

function normalizeScreenHeight(value) {
  const numericValue = Number(value)
  if (!Number.isFinite(numericValue)) return 100
  return Math.min(140, Math.max(60, numericValue))
}

function normalizeContainerMode(value) {
  return value === 'full' ? 'full' : 'frame'
}

function escapeCssUrl(value) {
  return String(value).replaceAll('\\', '\\\\').replaceAll('"', '\\"')
}

const homepageScreens = computed(() => {
  const configuredScreens = Array.isArray(siteContent.content.homepageScreens)
    ? siteContent.content.homepageScreens
    : []
  const knownScreens = configuredScreens.filter((screen) => homepageScreenComponents[screen?.key])
  if (!knownScreens.length) return homepageScreenDefaults

  return knownScreens
    .filter((screen) => screen.isVisible !== false)
    .map((screen, index) => {
      const fallback = homepageScreenDefaults.find((item) => item.key === screen.key) || {}
      const sortOrder = Number.isFinite(Number(screen.sortOrder))
        ? Number(screen.sortOrder)
        : fallback.sortOrder ?? index
      return {
        ...fallback,
        ...screen,
        component: homepageScreenComponents[screen.key],
        sortOrder,
        containerMode: normalizeContainerMode(screen.containerMode || fallback.containerMode),
        desktopHeightVh: normalizeScreenHeight(screen.desktopHeightVh ?? fallback.desktopHeightVh),
        mobileHeightVh: normalizeScreenHeight(screen.mobileHeightVh ?? fallback.mobileHeightVh),
      }
    })
    .sort((left, right) => left.sortOrder - right.sortOrder)
})

function homepageScreenStyle(screen) {
  const style = {
    '--home-screen-desktop-height': `${screen.desktopHeightVh}vh`,
    '--home-screen-mobile-height': `${screen.mobileHeightVh}vh`,
  }
  const backgroundImage = screen.backgroundImage || screen.legacyBackgroundPath
  if (backgroundImage) {
    style['--home-screen-background-image'] = `url("${escapeCssUrl(backgroundImage)}")`
  }
  return style
}

function homepageScreenProps(screen) {
  if (screen.key === 'about') {
    return {
      imageSrc: '/cable-assets/factory.jpg',
      stats: [
        { label: '应用场景', value: 5, suffix: '类', description: '覆盖输配电、建筑、工业控制等场景' },
        { label: '产品目录', value: 9, suffix: '项', description: '统一维护的电线电缆产品入口' },
        { label: '本地素材', value: 3, suffix: '组', description: '生产车间、电力网络与电缆视觉' },
        { label: '咨询入口', value: 1, suffix: '处', description: '统一连接项目沟通与后台接口' },
      ],
    }
  }
  if (screen.key === 'application-scenarios') return { home: true }
  return {}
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

function enableHomepageScrollSnap() {
  document.documentElement.classList.add('home-scroll-snap')
}

function disableHomepageScrollSnap() {
  document.documentElement.classList.remove('home-scroll-snap')
}

function snapHomepageToNearestScreen() {
  if (!shouldSnapHomepage({ isHome, innerWidth: window.innerWidth, homepageSnapInFlight })) return

  const hero = document.querySelector('.home-main > .hero-stage')
  if (isHomepageHeroViewport(hero)) return

  const target = findNearestHomepageScreen(
    document.querySelectorAll(HOMEPAGE_SNAP_SELECTOR),
    { maxDistance: getHomepageSnapDistance(window.innerHeight) },
  )
  const targetTop = Number(target?.getBoundingClientRect?.().top)
  if (!target || !Number.isFinite(targetTop) || Math.abs(targetTop) < 2) return

  homepageSnapInFlight = true
  target.scrollIntoView({
    behavior: reducedMotion ? 'auto' : 'smooth',
    block: 'start',
  })

  window.clearTimeout(homepageSnapLockTimer)
  if (reducedMotion) {
    homepageSnapInFlight = false
  } else {
    homepageSnapLockTimer = window.setTimeout(() => {
      homepageSnapInFlight = false
    }, 720)
  }
}

function scheduleHomepageSnap() {
  window.clearTimeout(homepageSnapTimer)
  homepageSnapTimer = window.setTimeout(snapHomepageToNearestScreen, 180)
}

function bindHomepageScrollSnap() {
  window.addEventListener('scroll', scheduleHomepageSnap, { passive: true })
}

function unbindHomepageScrollSnap() {
  window.removeEventListener('scroll', scheduleHomepageSnap)
  window.clearTimeout(homepageSnapTimer)
  window.clearTimeout(homepageSnapLockTimer)
  homepageSnapTimer = null
  homepageSnapLockTimer = null
  homepageSnapInFlight = false
}

onMounted(async () => {
  if (!isHome) {
    if (window.location.pathname === '/products/' && !window.location.hash) {
      history.scrollRestoration = 'manual'
      window.scrollTo({ top: 0, left: 0, behavior: 'auto' })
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
  enableHomepageScrollSnap()
  history.scrollRestoration = 'manual'
  window.scrollTo({ top: 0, left: 0, behavior: 'auto' })
  bindHomepageScrollSnap()
  const homeRoot = document.querySelector('.home-main')
  heroCtx = createGsapContext(homeRoot, () => {
    scrollFadeInAll('.brand-stats, .news-highlights', homeRoot, { fromY: 18, stagger: 0.1 })
  })
  const footer = document.querySelector('.home-site-footer')
  if (footer) {
    footerCtx = createGsapContext(footer, () => {
      scrollFadeInAll('.footer-brand, .footer-link-group, .footer-social--desktop', footer, {
        fromY: 22,
        stagger: 0.1,
        start: 'top 88%',
      })
    })
  }
  scheduleAutoSlide()
})

onBeforeUnmount(() => {
  heroTimeline?.kill()
  heroCtx?.revert()
  footerCtx?.revert()
  stopAutoSlide()
  unbindHomepageScrollSnap()
  disableHomepageScrollSnap()
  history.scrollRestoration = 'auto'
})
</script>

<template>
  <InternalPage v-if="!isHome" />
  <div v-else class="site-shell">
    <SiteHeader active-path="/" :transparent-overlay="scenarioHeaderOverlay" @open-inquiry="inquiryOpen = true" />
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
            :loading="currentSlide === index ? 'eager' : 'lazy'"
            decoding="async"
            :fetchpriority="currentSlide === index ? 'high' : 'low'"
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

      <component
        :is="screen.component"
        v-for="screen in homepageScreens"
        :key="screen.key"
        :class="[
          'home-screen',
          `home-screen--${screen.key}`,
          `home-screen--container-${screen.containerMode}`,
        ]"
        :style="homepageScreenStyle(screen)"
        v-bind="homepageScreenProps(screen)"
        @overlay-change="scenarioHeaderOverlay = $event"
        @open-inquiry="inquiryOpen = true"
      />
    </main>
    <SiteFooter class="home-site-footer" @open-inquiry="inquiryOpen = true" />
    <InquiryDrawer v-model:show="inquiryOpen" />
  </div>
</template>
