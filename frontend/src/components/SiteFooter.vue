<script setup>
import { computed, ref } from 'vue'
import { useSiteContent } from '../composables/useSiteContent.js'
import { footerNavigationGroups as footerGroups } from '../data/sectionNavigation.js'
import { positionAnchorTarget, resolveSamePageAnchor } from '../utils/navigation-anchor.js'
import BrandMark from './BrandMark.vue'
import FooterContactIcon from './FooterContactIcon.vue'

defineEmits(['open-inquiry'])

const siteContent = useSiteContent()
const companyProfile = computed(() => siteContent.content.companyProfile || {})

const wechatQr = {
  key: 'wechat',
  label: '微信',
  src: '/cable-assets/social/wechat-qr.jpg',
  alt: '微信二维码',
}
const douyinQr = {
  key: 'douyin',
  label: '抖音',
  src: '/cable-assets/social/douyin-qr.jpg',
  alt: '抖音二维码',
}
const socialQrItems = [wechatQr, douyinQr]
const activeSocialKey = ref(wechatQr.key)
const activeSocialQr = computed(() => (
  socialQrItems.find((item) => item.key === activeSocialKey.value) || null
))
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
        <div class="footer-contact">
          <a class="footer-contact-row footer-contact-row--phone" :href="`tel:${companyProfile.hotline}`">
            <FooterContactIcon type="phone" />
            <span class="footer-contact-prefix">电话：</span>
            <span>{{ companyProfile.hotline }}</span>
          </a>
          <div id="footer-contact-details" class="footer-contact-details">
            <a class="footer-contact-row footer-contact-row--email" :href="`mailto:${companyProfile.email}`">
              <FooterContactIcon type="email" />
              <span class="footer-contact-prefix">E-mail：</span>
              <span>{{ companyProfile.email }}</span>
            </a>
            <span class="footer-contact-row footer-contact-row--address">
              <FooterContactIcon type="address" />
              <span class="footer-contact-prefix">地址：</span>
              <span>{{ companyProfile.address }}</span>
            </span>
          </div>
        </div>
        <section class="footer-social footer-social--desktop" aria-labelledby="footer-social-title">
          <div class="footer-social-toolbar">
            <h3 id="footer-social-title" class="footer-social-title">关注我们</h3>

            <div class="footer-social-tabs" aria-label="社交媒体二维码">
              <button
                v-for="item in socialQrItems"
                :key="item.key"
                class="footer-social-tab"
                :class="{ active: activeSocialKey === item.key }"
                type="button"
                :aria-label="`${item.label}二维码`"
                @click="activeSocialKey = item.key"
              >
                <svg v-if="item.key === 'wechat'" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M8.2 5.2C4.8 5.2 2 7.4 2 10.2c0 1.6.9 3.1 2.4 4.2l-.7 2.5 2.7-1.4c.6.2 1.2.3 1.8.3h.4c-.1-.4-.2-.8-.2-1.2 0-2.7 2.7-5 6.1-5 .3 0 .6 0 .9.1-.7-2.6-3.4-4.5-7.2-4.5Zm-2.1 5.1c-.5 0-.9-.4-.9-.9s.4-.9.9-.9.9.4.9.9-.4.9-.9.9Zm3.9 0c-.5 0-.9-.4-.9-.9s.4-.9.9-.9.9.4.9.9-.4.9-.9.9Z" />
                  <path d="M15.4 10.5c-3 0-5.4 1.9-5.4 4.3 0 2.4 2.4 4.3 5.4 4.3.6 0 1.2-.1 1.8-.3l2.5 1.3-.6-2.2c1.1-.8 1.7-1.9 1.7-3.1 0-2.4-2.4-4.3-5.4-4.3Zm-1.8 4.1c-.4 0-.7-.3-.7-.7s.3-.7.7-.7.7.3.7.7-.3.7-.7.7Zm3.4 0c-.4 0-.7-.3-.7-.7s.3-.7.7-.7.7.3.7.7-.3.7-.7.7Z" />
                </svg>
                <svg v-else viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M14.2 3v10.3a3.4 3.4 0 1 1-2.4-3.2V7.6a6 6 0 1 0 5.1 5.9V8.2c1.3 1 2.8 1.5 4.5 1.5V7.2c-1.9 0-3.5-1.7-3.5-3.6h-3.7Z" />
                </svg>
              </button>
            </div>
          </div>

          <div class="footer-social-desktop">
            <Transition v-if="activeSocialQr" name="footer-qr-fade" mode="out-in">
              <img
                :key="activeSocialQr.key"
                class="footer-social-qr"
                :src="activeSocialQr.src"
                :alt="activeSocialQr.alt"
              />
            </Transition>
          </div>

        </section>
      </div>
      <nav class="footer-links" aria-label="页脚导航">
        <section v-for="group in footerGroups" :key="group.title" class="footer-link-group" :aria-labelledby="`footer-link-${group.key}-title`">
          <h2 :id="`footer-link-${group.key}-title`">{{ group.title }}</h2>
          <a
            v-for="item in group.items"
            :key="item.label"
            :href="item.href"
            @click="handleFooterLink($event, item.href)"
          >{{ item.label }}</a>
        </section>
      </nav>
      <section class="footer-social footer-social--mobile" aria-label="关注我们">
        <h3 class="footer-social-title footer-social-mobile-title">关注我们</h3>
        <div id="footer-social-mobile-panel" class="footer-social-mobile-grid footer-social-mobile-panel">
          <figure v-for="item in socialQrItems" :key="item.key" class="footer-social-mobile-card">
            <img class="footer-social-qr" :src="item.src" :alt="item.alt" />
            <figcaption>{{ item.label }}</figcaption>
          </figure>
        </div>
      </section>
    </div>
    <div class="footer-bottom"><span>© 2026 {{ companyProfile.name }} All Rights Reserved</span></div>
  </footer>
</template>
