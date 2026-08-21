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
  transparentOverlay: {
    type: Boolean,
    default: false,
  },
})

const emit = defineEmits(['open-inquiry'])
const menuOpen = ref(false)
const openMobileMenuKey = ref('')
const menuButtonRef = ref(null)
const navigationRef = ref(null)
const focusedSubmenu = ref('')
const compact = ref(false)
const expanding = ref(false)
const activeAboutHash = ref(window.location.pathname === '/about/' ? window.location.hash || '#intro' : '')
let bodyScrollState = null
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
const submenuKeys = new Set(['about', 'products', 'market', 'news', 'honors', 'contact'])

const navigationItems = computed(() =>
  rootNavigation.filter((item) => requiredRootPaths.includes(item.href)),
)

const activeRootPath = computed(() => (
  props.activePath.startsWith('/news/') ? '/news/' : props.activePath
))

const activeKey = computed(() => {
  const match = navigationItems.value.find((item) => item.href === activeRootPath.value)
  return match?.key ?? 'home'
})

watch(
  () => props.activePath,
  () => {
    closeMenu(false)
    updateHeaderSize()
  },
)

watch(menuOpen, (isOpen) => syncMenuScrollLock(isOpen))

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
  closeMenu(false)
  emit('open-inquiry')
}

function toggleMenu() {
  menuOpen.value = !menuOpen.value
  if (menuOpen.value) openMobileMenuKey.value = ''
}

function toggleMobileSubmenu(key) {
  openMobileMenuKey.value = openMobileMenuKey.value === key ? '' : key
}

function closeMenu(restoreFocus = true) {
  const wasOpen = menuOpen.value
  menuOpen.value = false
  openMobileMenuKey.value = ''
  focusedSubmenu.value = ''
  if (wasOpen && restoreFocus) requestAnimationFrame(() => menuButtonRef.value?.focus())
}

function trapMenuFocus(event) {
  if (!menuOpen.value || event.key !== 'Tab') return
  const navigationFocusable = [...(navigationRef.value?.querySelectorAll(
    'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])',
  ) ?? [])].filter((element) => element.offsetParent !== null)
  const focusable = [menuButtonRef.value, ...navigationFocusable].filter(Boolean)
  const first = focusable[0]
  const last = focusable.at(-1)
  if (!first || !last) return
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault()
    last.focus()
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault()
    first.focus()
  }
}

function handleMenuKeydown(event) {
  if (event.key === 'Escape') {
    event.preventDefault()
    closeMenu()
    return
  }
  trapMenuFocus(event)
}

function handleSubmenuFocusOut(event, key) {
  if (!event.currentTarget.contains(event.relatedTarget) && focusedSubmenu.value === key) {
    focusedSubmenu.value = ''
  }
}

function syncMenuScrollLock(isOpen) {
  if (!document.body) return

  if (isOpen) {
    if (!bodyScrollState) {
      bodyScrollState = {
        overflow: document.body.style.overflow,
        touchAction: document.body.style.touchAction,
        scrollY: window.scrollY,
      }
    }
    document.documentElement.classList.add('mobile-menu-open')
    document.body.style.overflow = 'hidden'
    document.body.style.touchAction = 'none'
    return
  }

  document.documentElement.classList.remove('mobile-menu-open')
  if (!bodyScrollState) return
  document.body.style.overflow = bodyScrollState.overflow
  document.body.style.touchAction = bodyScrollState.touchAction
  window.scrollTo(0, bodyScrollState.scrollY)
  bodyScrollState = null
}

function unlockBodyScroll() {
  syncMenuScrollLock(false)
}

function handleNavClick(e, href) {
  const hash = resolveSamePageAnchor(href, window.location.href)
  e.preventDefault()
  closeMenu(false)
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
  unlockBodyScroll()
})
</script>

<template>
  <header
    class="site-header hh-shell-header"
    :class="{
      'site-header--hero': activePath === '/',
      'site-header--page-hero': activePath !== '/',
      'site-header--immersive': transparentOverlay,
      'site-header--menu-open': menuOpen,
      'site-header--compact': compact,
      'site-header--expanding': expanding,
    }"
  >
    <a class="logo" href="/" @click.prevent="handleNavClick($event, '/')">
      <BrandMark class="header-brand-mark" />
    </a>

    <button
      ref="menuButtonRef"
      class="menu-button"
      :class="{ open: menuOpen }"
      :aria-expanded="menuOpen"
      aria-controls="site-navigation"
      :aria-label="menuOpen ? '关闭主菜单' : '打开主菜单'"
      @click="toggleMenu"
      @keydown.esc="closeMenu"
    >
      <i></i>
      <i></i>
    </button>

    <nav ref="navigationRef" id="site-navigation" class="hh-shell-menu" :class="{ open: menuOpen }" @keydown="handleMenuKeydown" @keydown.esc="closeMenu">
      <div v-for="item in navigationItems" :key="item.key" class="nav-item" :class="{ 'nav-item--has-submenu': submenuKeys.has(item.key) }" @focusin="submenuKeys.has(item.key) && (focusedSubmenu = item.key)" @focusout="submenuKeys.has(item.key) && handleSubmenuFocusOut($event, item.key)">
        <a
          :href="item.href"
          @click.prevent="handleNavClick($event, item.href)"
          :class="{ active: activeKey === item.key }"
          :aria-current="activeKey === item.key ? 'page' : undefined"
          :aria-haspopup="submenuKeys.has(item.key) ? 'true' : undefined"
          :aria-controls="submenuKeys.has(item.key) ? `submenu-${item.key}` : undefined"
          :aria-expanded="submenuKeys.has(item.key) ? (openMobileMenuKey === item.key || focusedSubmenu === item.key) : undefined"
        >
          {{ item.label }}
        </a>
        <button
          v-if="submenuKeys.has(item.key)"
          type="button"
          class="mobile-submenu-toggle"
          :aria-label="`${openMobileMenuKey === item.key ? '收起' : '展开'}${item.label}子菜单`"
          :aria-expanded="openMobileMenuKey === item.key"
          :aria-controls="`submenu-${item.key}`"
          @click="toggleMobileSubmenu(item.key)"
        >
          <span aria-hidden="true"></span>
        </button>
        <div v-if="item.key === 'about'" :id="`submenu-${item.key}`" class="nav-submenu" :class="{ 'is-mobile-collapsed': openMobileMenuKey !== item.key }" role="menu" aria-label="关于我们子菜单">
          <div class="nav-submenu-intro"><strong>关于我们</strong><span>ABOUT US</span></div>
          <div class="nav-submenu-links">
            <a
              v-for="subItem in aboutSubItems"
              :key="subItem.label"
              :href="subItem.href"
              :class="{ 'is-current': activeAboutHash === subItem.anchor }"
              :aria-current="activeAboutHash === subItem.anchor ? 'location' : undefined"
              role="menuitem"
              @click.prevent="handleNavClick($event, subItem.href)"
            >
              {{ subItem.label }}
            </a>
          </div>
          <img class="nav-submenu-image" src="/cable-assets/navigation/about.png" alt="关于我们" />
        </div>
        <div v-if="item.key === 'products'" :id="`submenu-${item.key}`" class="nav-submenu" :class="{ 'is-mobile-collapsed': openMobileMenuKey !== item.key }" role="menu" aria-label="产品中心子菜单">
          <div class="nav-submenu-intro"><strong>产品中心</strong><span>PRODUCT CENTER</span></div>
          <div class="nav-submenu-links">
            <a v-for="subItem in productSubItems" :key="subItem.label" :href="subItem.href" role="menuitem" @click="handleNavClick($event, subItem.href)">
              <span class="nav-submenu-scenario-icon" aria-hidden="true">{{ subItem.icon }}</span>
              {{ subItem.label }}
            </a>
          </div>
          <img class="nav-submenu-image" src="/cable-assets/navigation/products.png" alt="产品中心" />
        </div>
        <div v-if="item.key === 'market'" :id="`submenu-${item.key}`" class="nav-submenu" :class="{ 'is-mobile-collapsed': openMobileMenuKey !== item.key }" role="menu" aria-label="市场与服务子菜单">
          <div class="nav-submenu-intro"><strong>市场与服务</strong><span>MARKET &amp; SERVICE</span></div>
          <div class="nav-submenu-links">
            <a v-for="subItem in marketSubItems" :key="subItem.label" :href="subItem.href" role="menuitem" @click="handleNavClick($event, subItem.href)">
              {{ subItem.label }}
            </a>
          </div>
          <img class="nav-submenu-image" src="/cable-assets/navigation/market.png" alt="市场与服务" />
        </div>
        <div v-if="item.key === 'news'" :id="`submenu-${item.key}`" class="nav-submenu" :class="{ 'is-mobile-collapsed': openMobileMenuKey !== item.key }" role="menu" aria-label="新闻与资讯子菜单">
          <div class="nav-submenu-intro"><strong>新闻与资讯</strong><span>NEWS &amp; INSIGHTS</span></div>
          <div class="nav-submenu-links">
            <a v-for="subItem in newsSubItems" :key="subItem.label" :href="subItem.href" role="menuitem" @click="handleNavClick($event, subItem.href)">
              {{ subItem.label }}
            </a>
          </div>
          <img class="nav-submenu-image" src="/cable-assets/navigation/news.png" alt="新闻资讯" />
        </div>
        <div v-if="item.key === 'honors'" :id="`submenu-${item.key}`" class="nav-submenu" :class="{ 'is-mobile-collapsed': openMobileMenuKey !== item.key }" role="menu" aria-label="荣誉资质子菜单">
          <div class="nav-submenu-intro"><strong>荣誉资质</strong><span>HONORS &amp; CREDENTIALS</span></div>
          <div class="nav-submenu-links">
            <a v-for="subItem in honorsSubItems" :key="subItem.label" :href="subItem.href" role="menuitem" @click="handleNavClick($event, subItem.href)">
              {{ subItem.label }}
            </a>
          </div>
          <img class="nav-submenu-image" src="/cable-assets/navigation/honors.png" alt="荣誉资质" />
        </div>
        <div v-if="item.key === 'contact'" :id="`submenu-${item.key}`" class="nav-submenu" :class="{ 'is-mobile-collapsed': openMobileMenuKey !== item.key }" role="menu" aria-label="联系我们子菜单">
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

<style scoped>
@media (max-width: 900px) {
  .site-header--immersive:not(.site-header--menu-open) {
    background: transparent !important;
    backdrop-filter: none !important;
    border-bottom-color: rgba(255, 255, 255, .18) !important;
    box-shadow: none !important;
    color: #fff !important;
  }

  .site-header--immersive:not(.site-header--menu-open) .menu-button {
    color: #fff !important;
  }

  .site-header--immersive:not(.site-header--menu-open) .menu-button i {
    background: currentColor !important;
  }

  .site-header--immersive:not(.site-header--menu-open) :deep(.header-brand-mark img) {
    filter: brightness(0) invert(1) !important;
  }
}

@media (prefers-reduced-motion: reduce) {
  .site-header {
    transition: none !important;
  }
}
</style>
