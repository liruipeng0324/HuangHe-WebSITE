<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import BrandMark from './BrandMark.vue'
import {
  aboutNavigationItems,
  contactNavigationItems,
  honorsNavigationItems,
  marketNavigationItems,
  newsNavigationItems,
  productNavigationItems,
} from '../data/sectionNavigation.js'
import { rootNavigation } from '../data/siteContent.js'
import { pageExit } from '../animations/gsap.js'
import { resolveSamePageAnchor } from '../utils/navigation-anchor.js'

const props = defineProps({
  activePath: {
    type: String,
    default: '/',
  },
})

const emit = defineEmits(['open-inquiry'])
const menuOpen = ref(false)
const compact = ref(false)
const expanding = ref(false)
const activeAboutHash = ref(window.location.pathname === '/about/' ? window.location.hash || '#intro' : '')
let scrollHandler = null
let hashChangeHandler = null
let aboutSectionObserver = null
const requiredRootPaths = ['/', '/about/', '/products/', '/market/', '/news/', '/honors/', '/contact/']
const aboutSubItems = aboutNavigationItems
const productSubItems = productNavigationItems
const marketSubItems = marketNavigationItems
const newsSubItems = newsNavigationItems
const honorsSubItems = honorsNavigationItems
const contactSubItems = contactNavigationItems

const navigationItems = computed(() =>
  rootNavigation.filter((item) => requiredRootPaths.includes(item.href)),
)

const activeKey = computed(() => {
  const match = navigationItems.value.find((item) => item.href === props.activePath)
  return match?.key ?? 'home'
})

watch(
  () => props.activePath,
  () => {
    menuOpen.value = false
    updateHeaderSize()
  },
)

function updateHeaderSize() {
  const threshold = props.activePath === '/' ? window.innerHeight * 0.72 : 24
  const nextCompact = window.scrollY > threshold
  if (compact.value && !nextCompact) {
    expanding.value = true
    window.setTimeout(() => { expanding.value = false }, 1250)
  }
  compact.value = nextCompact
  if (nextCompact) expanding.value = false
}

function handleInquiry() {
  menuOpen.value = false
  emit('open-inquiry')
}

function closeMenu() {
  menuOpen.value = false
}

function handleNavClick(e, href) {
  const hash = resolveSamePageAnchor(href, window.location.href)
  e.preventDefault()
  closeMenu()
  if (hash) {
    // Reload same-page anchors so the page can restore layout and replay its
    // entrance animation deterministically after the target section is ready.
    window.location.href = href
    return
  }
  pageExit(href)
}

onMounted(() => {
  scrollHandler = updateHeaderSize
  window.addEventListener('scroll', scrollHandler, { passive: true })
  updateHeaderSize()

  if (props.activePath === '/about/') {
    hashChangeHandler = () => {
      if (window.location.hash) activeAboutHash.value = window.location.hash
    }
    window.addEventListener('hashchange', hashChangeHandler)

    aboutSectionObserver = new IntersectionObserver(
      (entries) => {
        const visibleEntry = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => Math.abs(a.boundingClientRect.top) - Math.abs(b.boundingClientRect.top))[0]
        if (visibleEntry) activeAboutHash.value = `#${visibleEntry.target.id}`
      },
      { rootMargin: '-18% 0px -68% 0px', threshold: 0 },
    )

    aboutNavigationItems.forEach((item) => {
      const section = document.querySelector(item.anchor)
      if (section) aboutSectionObserver.observe(section)
    })
  }
})

onBeforeUnmount(() => {
  if (scrollHandler) window.removeEventListener('scroll', scrollHandler)
  if (hashChangeHandler) window.removeEventListener('hashchange', hashChangeHandler)
  aboutSectionObserver?.disconnect()
})
</script>

<template>
  <header
    class="site-header hh-shell-header"
    :class="{
      'site-header--hero': activePath === '/',
      'site-header--page-hero': activePath !== '/',
      'site-header--compact': compact,
      'site-header--expanding': expanding,
    }"
  >
    <a class="logo" href="/" @click.prevent="handleNavClick($event, '/')">
      <BrandMark class="header-brand-mark" />
    </a>

    <button
      class="menu-button"
      :aria-expanded="menuOpen"
      aria-label="打开菜单"
      @click="menuOpen = !menuOpen"
    >
      <i></i>
      <i></i>
    </button>

    <nav class="hh-shell-menu" :class="{ open: menuOpen }">
      <div v-for="item in navigationItems" :key="item.key" class="nav-item" :class="{ 'nav-item--has-submenu': ['about', 'products', 'market', 'news', 'honors', 'contact'].includes(item.key) }">
        <a
          :href="item.href"
          @click.prevent="handleNavClick($event, item.href)"
          :class="{ active: activeKey === item.key }"
          :aria-haspopup="['about', 'products', 'market', 'news', 'honors', 'contact'].includes(item.key) ? 'true' : undefined"
        >
          {{ item.label }}
        </a>
        <div v-if="item.key === 'about'" class="nav-submenu" role="menu" aria-label="关于我们子菜单">
          <div class="nav-submenu-intro"><strong>关于我们</strong><span>ABOUT US</span></div>
          <div class="nav-submenu-links">
            <a
              v-for="subItem in aboutSubItems"
              :key="subItem.label"
              :href="subItem.href"
              :class="{ 'is-current': activeAboutHash === subItem.anchor }"
              role="menuitem"
              @click.prevent="handleNavClick($event, subItem.href)"
            >
              {{ subItem.label }}
            </a>
          </div>
          <img class="nav-submenu-image" src="/cable-assets/navigation/about.png" alt="关于我们" />
        </div>
        <div v-if="item.key === 'products'" class="nav-submenu" role="menu" aria-label="产品中心子菜单">
          <div class="nav-submenu-intro"><strong>产品中心</strong><span>PRODUCT CENTER</span></div>
          <div class="nav-submenu-links">
            <a v-for="subItem in productSubItems" :key="subItem.label" :href="subItem.href" role="menuitem" @click="handleNavClick($event, subItem.href)">
              <span class="nav-submenu-scenario-icon" aria-hidden="true">{{ subItem.icon }}</span>
              {{ subItem.label }}
            </a>
          </div>
          <img class="nav-submenu-image" src="/cable-assets/navigation/products.png" alt="产品中心" />
        </div>
        <div v-if="item.key === 'market'" class="nav-submenu" role="menu" aria-label="市场与服务子菜单">
          <div class="nav-submenu-intro"><strong>市场与服务</strong><span>MARKET &amp; SERVICE</span></div>
          <div class="nav-submenu-links">
            <a v-for="subItem in marketSubItems" :key="subItem.label" :href="subItem.href" role="menuitem" @click="handleNavClick($event, subItem.href)">
              {{ subItem.label }}
            </a>
          </div>
          <img class="nav-submenu-image" src="/cable-assets/navigation/market.png" alt="市场与服务" />
        </div>
        <div v-if="item.key === 'news'" class="nav-submenu" role="menu" aria-label="新闻与资讯子菜单">
          <div class="nav-submenu-intro"><strong>新闻与资讯</strong><span>NEWS &amp; INSIGHTS</span></div>
          <div class="nav-submenu-links">
            <a v-for="subItem in newsSubItems" :key="subItem.label" :href="subItem.href" role="menuitem" @click="handleNavClick($event, subItem.href)">
              {{ subItem.label }}
            </a>
          </div>
          <img class="nav-submenu-image" src="/cable-assets/navigation/news.png" alt="新闻资讯" />
        </div>
        <div v-if="item.key === 'honors'" class="nav-submenu" role="menu" aria-label="荣誉资质子菜单">
          <div class="nav-submenu-intro"><strong>荣誉资质</strong><span>HONORS &amp; CREDENTIALS</span></div>
          <div class="nav-submenu-links">
            <a v-for="subItem in honorsSubItems" :key="subItem.label" :href="subItem.href" role="menuitem" @click="handleNavClick($event, subItem.href)">
              {{ subItem.label }}
            </a>
          </div>
          <img class="nav-submenu-image" src="/cable-assets/navigation/honors.png" alt="荣誉资质" />
        </div>
        <div v-if="item.key === 'contact'" class="nav-submenu" role="menu" aria-label="联系我们子菜单">
          <div class="nav-submenu-intro"><strong>联系我们</strong><span>CONTACT US</span></div>
          <div class="nav-submenu-links">
            <a v-for="subItem in contactSubItems" :key="subItem.label" :href="subItem.href" role="menuitem" @click="handleNavClick($event, subItem.href)">
              {{ subItem.label }}
            </a>
          </div>
          <img class="nav-submenu-image" src="/cable-assets/navigation/contact.png" alt="联系我们" />
        </div>
      </div>

      <button class="nav-cta" type="button" @click="handleInquiry">
        产品咨询
        <span>→</span>
      </button>
    </nav>
  </header>
</template>
