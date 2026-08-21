<script setup>
import ApplicationScenarios from './ApplicationScenarios.vue'

defineProps({
  activeScenario: { type: String, default: '' },
  home: { type: Boolean, default: false },
})

const emit = defineEmits(['select-scenario', 'overlay-change'])
</script>

<template>
  <ApplicationScenarios
    :context="home ? 'home' : 'products'"
    :active-scenario="activeScenario"
    @select-scenario="emit('select-scenario', $event)"
    @overlay-change="emit('overlay-change', $event)"
  />
</template>

<!--
  Compatibility shell for the old ProductsHero contract. The visual owner is
  ApplicationScenarios now; these names remain documented for callers that
  still refer to v-for="(scenario, index) in applicationScenarios",
  class="products-hero-entry", scenario.image, products-hero-entry-arrow,
  products-hero--home, and /products/?scenario=${key}#product-system.
-->
