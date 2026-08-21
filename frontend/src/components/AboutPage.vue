<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import { createGsapContext, gsap, prefersReducedMotion } from '../animations/gsap.js'
import { useSiteContent } from '../composables/useSiteContent.js'
import CompanyTimeline from './CompanyTimeline.vue'
import OrganizationChart from './OrganizationChart.vue'
import ProductionCapacity from './ProductionCapacity.vue'
import ProductionEquipment from './ProductionEquipment.vue'
import testingEquipmentData from '../data/testingEquipmentData.js'

const rootEl = ref(null)
const profileExpanded = ref(false)
const isMobileViewport = ref(window.matchMedia('(max-width: 900px)').matches)
const siteContent = useSiteContent()
let ctx = null
let mobileAboutMedia = null
let sectionObserver = null

const sectionNavigation = [
  { id: 'intro', href: '#intro', label: '企业简介' },
  { id: 'history', href: '#history', label: '发展历程' },
  { id: 'organization', href: '#organization', label: '组织机构' },
  { id: 'capacity', href: '#capacity', label: '生产能力' },
  { id: 'equipment', href: '#equipment', label: '生产设备' },
  { id: 'testing', href: '#testing', label: '检测设备' },
]
const sectionIds = new Set(sectionNavigation.map((item) => item.id))

function sectionIdFromHash() {
  const id = decodeURIComponent(window.location.hash.slice(1))
  return sectionIds.has(id) ? id : null
}

const activeSectionId = ref(sectionIdFromHash() || 'intro')

const fallbackProfileParagraphs = [
  '武汉市黄鹤电线电缆一厂有限公司（简称“黄鹤线缆”）地处九省通衢湖北省武汉市，始创于1999年，专业从事电线电缆的研发、生产与销售。公司占地面积3.3万平方米，拥有员工120余人，注册资金2亿元，总资产3亿元，年产销规模可达10亿元，制造车间、生产线设备、检验测试设备均达国内先进水平。',
  '公司产品销售网络遍布全国，并先后出口马来西亚、新加坡、越南等国家，能够生产35kV及以下交联聚乙烯绝缘电力电缆，低烟无卤、低烟低卤、阻燃、耐火系列的电力电缆、控制电缆及消防应急照明用电缆，高低压架空绝缘导线系列、裸导线、布电线、预制分支线电缆、矿物绝缘电缆、光伏电缆等多种产品。',
  '公司不断加强新产品研发和技术支持能力，持续推进产品创新升级，并积极引入新技术和新产品。近两年连续引进高效、节能、环保的自动化线缆装备，为进一步满足客户需求和拓展新市场提供了可靠保障。',
  '“黄鹤人”牌先后荣获国家免检、湖北名牌产品、湖北省著名商标、武汉名牌产品、武汉制造业百强等多项荣誉，并参与城农网改造、水利电力、高速公路、机场、铁路、冶金、石化、轻轨、地铁、隧道、房地产及大专院校等重点工程项目建设。',
]

const aboutSections = computed(() => siteContent.content.pageSections?.about || {})
const profileParagraphs = computed(() => {
  const intro = siteContent.content.companyProfile?.intro
  return [
    typeof intro === 'string' && intro.trim() ? intro : fallbackProfileParagraphs[0],
    ...fallbackProfileParagraphs.slice(1),
  ]
})
const profileSectionTitle = computed(() => (
  aboutSections.value.profile?.title || '企业简介'
))

const qualitySteps = [
  '原材料确认',
  '生产过程检查',
  '成品质量检验',
  '交付信息确认',
]

function syncMobileViewport(event) {
  isMobileViewport.value = event.matches
}

function syncActiveSectionFromHash() {
  const id = sectionIdFromHash()
  if (id) activeSectionId.value = id
}

function handleSectionNavigation(event, item) {
  const targetSection = document.getElementById(item.id)
  if (!targetSection) return

  event.preventDefault()
  activeSectionId.value = item.id
  window.history.pushState(null, '', item.href)
  targetSection.scrollIntoView({
    block: 'start',
    behavior: prefersReducedMotion() ? 'auto' : 'smooth',
  })
}

function setupAboutSectionReveal() {
  const sections = rootEl.value?.querySelectorAll('.about-editorial-section') || []

  sections.forEach((section) => {
    const revealTargets = [...section.querySelectorAll('[data-about-reveal]')]
      .filter((target) => !target.closest('[hidden]') && getComputedStyle(target).display !== 'none')
    if (!revealTargets.length) return

    if (prefersReducedMotion()) {
      gsap.set(revealTargets, { autoAlpha: 1, x: 0, y: 0 })
      return
    }

    const mediaTargets = revealTargets.filter((target) => (
      target.dataset.aboutRevealDirection === 'right'
    ))
    const copyTargets = revealTargets.filter((target) => !mediaTargets.includes(target))
    const sectionTimeline = gsap.timeline({
      defaults: { ease: 'power3.out' },
      scrollTrigger: {
        trigger: section,
        start: 'top 82%',
        once: true,
      },
    })

    if (copyTargets.length) {
      sectionTimeline.fromTo(
        copyTargets,
        { autoAlpha: 0, y: 30 },
        { autoAlpha: 1, y: 0, duration: 0.58, stagger: 0.08 },
        0,
      )
    }

    if (mediaTargets.length) {
      sectionTimeline.fromTo(
        mediaTargets,
        { autoAlpha: 0, x: 48 },
        { autoAlpha: 1, x: 0, duration: 0.68 },
        0.08,
      )
    }
  })
}

onMounted(async () => {
  mobileAboutMedia = window.matchMedia('(max-width: 900px)')
  isMobileViewport.value = mobileAboutMedia.matches
  mobileAboutMedia.addEventListener('change', syncMobileViewport)
  window.addEventListener('hashchange', syncActiveSectionFromHash)

  await nextTick()
  ctx = createGsapContext(rootEl.value, () => {
    setupAboutSectionReveal()
  })

  const sections = sectionNavigation
    .map((item) => document.getElementById(item.id))
    .filter(Boolean)

  if (typeof IntersectionObserver !== 'undefined') {
    sectionObserver = new IntersectionObserver((entries) => {
      const visibleSections = entries
        .filter((entry) => entry.isIntersecting)
        .sort((first, second) => first.boundingClientRect.top - second.boundingClientRect.top)

      if (visibleSections.length) activeSectionId.value = visibleSections[0].target.id
    }, {
      rootMargin: '-116px 0px -62% 0px',
      threshold: [0, 0.15, 0.5],
    })
    sections.forEach((section) => sectionObserver.observe(section))
  }

  if (window.location.hash) {
    await Promise.allSettled([
      document.fonts?.ready,
    ])
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        const targetSection = document.getElementById(sectionIdFromHash())
        if (targetSection) {
          gsap.set(targetSection.querySelectorAll('[data-about-reveal]'), { autoAlpha: 1, x: 0, y: 0 })
          targetSection.scrollIntoView({ block: 'start' })
        }
      })
    })
  }
})

onBeforeUnmount(() => {
  ctx?.revert()
  sectionObserver?.disconnect()
  mobileAboutMedia?.removeEventListener('change', syncMobileViewport)
  window.removeEventListener('hashchange', syncActiveSectionFromHash)
})
</script>

<template>
  <div ref="rootEl" class="about-editorial">
    <section id="intro" class="about-editorial-section about-editorial-intro section-pad">
      <div class="about-editorial-intro-layout">
        <div class="about-editorial-intro-copy">
          <div class="about-editorial-section-label" data-about-reveal>
            <span>COMPANY PROFILE</span>
            <b>{{ profileSectionTitle }}</b>
          </div>
          <div class="about-editorial-intro-body" data-about-reveal>
            <p>{{ profileParagraphs[0] }}</p>
            <div
              id="about-profile-details"
              class="about-profile-details"
              :hidden="isMobileViewport && !profileExpanded"
            >
              <p v-for="paragraph in profileParagraphs.slice(1)" :key="paragraph">{{ paragraph }}</p>
            </div>
            <button
              class="about-profile-toggle"
              type="button"
              aria-controls="about-profile-details"
              :aria-expanded="profileExpanded"
              @click="profileExpanded = !profileExpanded"
            >{{ profileExpanded ? '收起企业简介' : '阅读完整企业简介' }}</button>
          </div>
        </div>

        <figure class="about-editorial-intro-video" data-about-reveal data-about-reveal-direction="right">
          <img src="/cable-assets/factory.jpg" alt="黄鹤电缆武汉东西湖生产基地" loading="lazy" decoding="async">
          <div class="about-editorial-intro-video-overlay">
            <span>HUANGHE CABLE</span>
            <strong>武汉东西湖生产基地</strong>
          </div>
        </figure>
      </div>
    </section>

    <section id="history" class="about-editorial-section about-editorial-history section-pad">
      <CompanyTimeline />
    </section>

    <section id="organization" class="about-editorial-section about-editorial-organization section-pad">
      <OrganizationChart />
    </section>

    <section id="capacity" class="about-editorial-section about-editorial-capacity section-pad">
      <ProductionCapacity />
    </section>

    <section id="equipment" class="about-editorial-section about-editorial-equipment section-pad">
      <ProductionEquipment />
    </section>

    <section id="testing" class="about-editorial-section about-editorial-testing about-editorial-equipment section-pad">
      <ProductionEquipment
        :items="testingEquipmentData"
        eyebrow="QUALITY TESTING"
        title="检测设备"
      />
      <div class="about-editorial-testing-media" data-about-reveal style="display: none;">
        <img src="/cable-assets/cable-hero-refined.png" alt="电缆产品质量与应用展示" loading="lazy">
      </div>
      <div class="about-editorial-testing-copy" style="display: none;">
        <div class="about-editorial-section-label" data-about-reveal>
          <span>QUALITY TESTING</span>
          <b>检测设备</b>
        </div>
        <h2 data-about-reveal>质量管理贯穿制造过程</h2>
        <ol>
          <li v-for="(item, index) in qualitySteps" :key="item" data-about-reveal>
            <span>0{{ index + 1 }}</span>
            <strong>{{ item }}</strong>
          </li>
        </ol>
      </div>
    </section>

  </div>
</template>
