<script setup>
import { computed, ref, watch } from 'vue'
import { companyProfile, rootNavigation } from '../data/siteContent.js'

const props = defineProps({
  activePath: {
    type: String,
    default: '/',
  },
})

const emit = defineEmits(['open-inquiry'])

const menuOpen = ref(false)
const requiredRootPaths = ['/', '/about/', '/products/', '/market/', '/news/', '/honors/', '/contact/']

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
  },
)

function handleInquiry() {
  menuOpen.value = false
  emit('open-inquiry')
}

function closeMenu() {
  menuOpen.value = false
}
</script>

<template>
  <div class="utility-bar hh-shell-utility">
    <span>HUANGHE CABLE · {{ companyProfile.name }}</span>
    <span>
      服务电话
      <strong>{{ companyProfile.hotline }}</strong>
      <a class="admin-access" href="/admin/">后台登录 ↗</a>
    </span>
  </div>

  <header class="site-header hh-shell-header">
    <a class="logo" href="/" @click="closeMenu">
      <span class="logo-symbol">黄</span>
      <span>
        <b>黄鹤电线电缆</b>
        <small>HUANGHE CABLE · EST. 2002</small>
      </span>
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
      <a
        v-for="item in navigationItems"
        :key="item.key"
        :href="item.href"
        :class="{ active: activeKey === item.key }"
        @click="closeMenu"
      >
        {{ item.label }}
      </a>

      <button class="nav-cta" type="button" @click="handleInquiry">
        产品咨询
        <span>↗</span>
      </button>
    </nav>
  </header>
</template>
