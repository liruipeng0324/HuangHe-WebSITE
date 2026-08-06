<script setup>
import { companyProfile } from '../data/siteContent.js'
import { footerNavigationGroups as footerGroups } from '../data/sectionNavigation.js'
import { positionAnchorTarget, resolveSamePageAnchor } from '../utils/navigation-anchor.js'
import BrandMark from './BrandMark.vue'

defineEmits(['open-inquiry'])

function handleFooterLink(event, href) {
  const hash = resolveSamePageAnchor(href, window.location.href)
  if (!hash) return

  if (!document.querySelector(hash)) return

  event.preventDefault()
  const url = new URL(href, window.location.href)
  window.history.pushState(null, '', `${url.pathname}${url.search}${url.hash}`)
  window.dispatchEvent(new Event('hashchange'))
  positionAnchorTarget(hash, { behavior: 'smooth' })
}
</script>

<template>
  <footer class="site-footer section-pad hh-shell-footer">
    <div class="footer-main">
      <div class="footer-brand">
        <a class="logo" href="/">
          <BrandMark class="footer-brand-mark" />
        </a>
        <p>{{ companyProfile.intro }}</p>
        <div class="footer-contact"><small>CONTACT</small><strong>{{ companyProfile.hotline }}</strong><span>{{ companyProfile.address }}</span></div>
      </div>
      <div class="footer-links">
        <div v-for="group in footerGroups" :key="group.title" class="footer-link-group">
          <strong>{{ group.title }}</strong>
          <a
            v-for="item in group.items"
            :key="item.label"
            :href="item.href"
            @click="handleFooterLink($event, item.href)"
          >{{ item.label }}</a>
        </div>
      </div>
    </div>
    <div class="footer-bottom"><span>© 2026 {{ companyProfile.name }} All Rights Reserved</span><span>隐私政策 · 网站地图</span></div>
  </footer>
</template>
