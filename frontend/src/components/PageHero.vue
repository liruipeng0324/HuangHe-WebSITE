<script setup>
defineProps({
  eyebrow: { type: String, default: '' },
  title: { type: String, required: true },
  englishTitle: { type: String, default: '' },
  description: { type: String, default: '' },
  image: { type: String, required: true },
  position: { type: String, default: 'left-center' },
})
</script>

<template>
  <section class="page-hero-screen">
    <div class="page-hero" :class="`page-hero--${position}`" :style="{ '--page-hero-image': `url(${image})` }">
      <div class="page-hero-copy">
        <h1>{{ title }}</h1>
        <p v-if="englishTitle" class="page-hero-english">{{ englishTitle }}</p>
        <p v-if="description" class="page-hero-description">{{ description }}</p>
      </div>
    </div>
  </section>
</template>
