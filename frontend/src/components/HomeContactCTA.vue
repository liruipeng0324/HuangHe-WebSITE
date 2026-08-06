<script setup>
import { companyProfile } from '../data/siteContent.js'

defineEmits(['open-inquiry'])
</script>

<template>
  <section class="home-contact-cta section-pad" aria-labelledby="home-contact-title">
    <div>
      <p class="kicker">PROJECT SUPPORT</p>
      <h2 id="home-contact-title">从产品选型到项目沟通，建立更清晰的连接。</h2>
      <p>{{ companyProfile.intro }}</p>
    </div>
    <div class="home-contact-actions">
      <a class="button-fill" href="/contact/">查看联系方式 <span>→</span></a>
      <button class="button-ghost" type="button" @click="$emit('open-inquiry')">发起产品咨询 <span>→</span></button>
    </div>
  </section>
</template>
