<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { createGsapContext, gsap, prefersReducedMotion } from '../animations/gsap.js'
import { useSiteContent } from '../composables/useSiteContent.js'

const siteContent = useSiteContent()
const root = ref(null)
const tightPartnerKeys = new Set([
  'state-grid',
  'wuhan-railway',
  'shanhe-group',
  'jieneng-electric',
  'vanke',
  'worldwide',
  'powerchina',
  'baosteel',
])
const partners = computed(() => (
  Array.isArray(siteContent.content?.partners)
    ? siteContent.content.partners.filter((partner) => partner?.key && partner?.name && partner?.image)
    : []
))

let entryObserver
let entryContext
let entryTimeline

function playPartnerEntry() {
  const cards = root.value?.querySelectorAll('.market-partner-card')
  if (!cards?.length || entryTimeline || prefersReducedMotion()) return

  entryContext = createGsapContext(root.value, () => {
    entryTimeline = gsap.timeline({ paused: true, defaults: { ease: 'power3.out' } })
      .fromTo(cards,
        {
          autoAlpha: 0,
          rotateY: -86,
          scale: 0.94,
          transformOrigin: '50% 50%',
          transformPerspective: 900,
          filter: 'blur(4px)',
          willChange: 'transform, opacity, filter',
        },
        {
          autoAlpha: 1,
          rotateY: 0,
          scale: 1,
          filter: 'blur(0px)',
          duration: 0.68,
          stagger: { each: 0.055, from: 'start' },
          clearProps: 'opacity,visibility,transform,filter,willChange',
        })
  })

  entryTimeline.play()
}

onMounted(() => {
  if (!root.value || prefersReducedMotion()) return

  entryObserver = new IntersectionObserver((entries) => {
    if (!entries.some((entry) => entry.isIntersecting)) return
    playPartnerEntry()
    entryObserver?.disconnect()
  }, { threshold: 0.18, rootMargin: '0px 0px -10% 0px' })

  entryObserver.observe(root.value)
})

onBeforeUnmount(() => {
  entryObserver?.disconnect()
  entryTimeline?.kill()
  entryContext?.revert()
  entryObserver = null
  entryTimeline = null
  entryContext = null
})
</script>

<template>
  <section ref="root" id="partners" class="market-partners section-pad" aria-labelledby="market-partners-title">
    <div class="market-partner-wall">
      <header class="market-partner-wall-heading">
        <p class="kicker">PARTNERS</p>
        <h2 id="market-partners-title">合作伙伴</h2>
        <p>合作伙伴涵盖工程建设、能源电力与产业服务领域。</p>
      </header>

      <div class="market-partner-grid" aria-label="合作伙伴列表">
        <figure
          v-for="partner in partners"
          :key="partner.key"
          class="market-partner-card"
          :class="{ 'market-partner-card--tight': tightPartnerKeys.has(partner.key) }"
        >
          <div class="market-partner-card-media">
            <img
              :src="partner.image"
              :alt="partner.name"
              loading="lazy"
              decoding="async"
            />
          </div>
        </figure>

        <p v-if="!partners.length" class="market-partner-empty" role="status">
          暂无合作伙伴资料。
        </p>
      </div>
    </div>
  </section>
</template>
