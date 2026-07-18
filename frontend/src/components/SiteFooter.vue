<script setup>
import { companyProfile, rootNavigation } from '../data/siteContent.js'

defineEmits(['open-inquiry'])
</script>

<template>
  <footer
    class="site-footer section-pad hh-shell-footer"
    style="background: var(--hh-shell-footer-bg); color: var(--hh-shell-footer-text);"
  >
    <div class="footer-main">
      <div>
        <a class="logo" href="/">
          <span class="logo-symbol">黄</span>
          <span>
            <b>黄鹤电线电缆</b>
            <small>HUANGHE CABLE · EST. 2002</small>
          </span>
        </a>
        <p>{{ companyProfile.intro }}</p>
      </div>

      <div class="footer-contact">
        <small>咨询热线</small>
        <strong>{{ companyProfile.hotline }}</strong>
        <span>{{ companyProfile.address }}</span>
      </div>

      <div class="footer-links">
        <small>快速链接</small>
        <div>
          <a v-for="item in rootNavigation" :key="item.key" :href="item.href">
            {{ item.label }}
          </a>
        </div>
      </div>

      <button class="button-fill" type="button" @click="$emit('open-inquiry')">
        产品咨询
        <span>↗</span>
      </button>
    </div>

    <div class="footer-bottom">
      <span>© 2026 {{ companyProfile.name }}</span>
      <span>鄂ICP备19008246号-1</span>
    </div>
  </footer>
</template>
