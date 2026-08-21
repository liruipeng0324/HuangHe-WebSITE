<script setup>
import { computed, onBeforeUnmount, onMounted, reactive, ref } from 'vue'
import AboutPage from './components/AboutPage.vue'
import ApplicationScenarios from './components/ApplicationScenarios.vue'
import HonorsPage from './components/HonorsPage.vue'
import InquiryDrawer from './components/InquiryDrawer.vue'
import MarketPartners from './components/MarketPartners.vue'
import MarketProjects from './components/MarketProjects.vue'
import MarketNetwork from './components/MarketNetwork.vue'
import NewsCenter from './components/news/NewsCenter.vue'
import NewsDetail from './components/news/NewsDetail.vue'
import PageHero from './components/PageHero.vue'
import ProductSystem from './components/ProductSystem.vue'
import SiteFooter from './components/SiteFooter.vue'
import SiteHeader from './components/SiteHeader.vue'
import { createGsapContext, gsap, prefersReducedMotion, scrollFadeInAll } from './animations/gsap.js'
import { fetchNewsList as fetchSharedNewsList, getFallbackNewsItems, normaliseNewsItem } from './data/newsData.js'
import { newsItems } from './data/siteContent.js'
import { useSiteContent } from './composables/useSiteContent.js'
import { csrfHeaders } from './utils/csrf.js'

const currentPath = window.location.pathname
const newsPathSegments = currentPath.split('/').filter(Boolean)
const key = newsPathSegments[0] || 'about'
const newsId = newsPathSegments[1] || ''
const isNewsDetail = Boolean(key === 'news' && newsId && newsPathSegments.length === 2)
const isInvalidNewsPath = key === 'news' && newsPathSegments.length > 2
const newsDetailView = isNewsDetail || isInvalidNewsPath
const inquiryOpen = ref(false)
const siteContent = useSiteContent()
let ctx = null
let newsAbortController = null
const activeProductScenario = ref(new URLSearchParams(window.location.search).get('scenario') || '')
const scenarioHeaderOverlay = ref(false)

const quickInquiry = reactive({
  name: '',
  phone: '',
  company: '',
  message: '',
})

const quickInquiryStatus = reactive({
  phase: 'idle',
  message: '',
})

const pageData = {
  about: {
    code: 'ABOUT / 02',
    title: '重建内部页表达，',
    englishTitle: 'About Huanghe Cable',
    highlight: '让企业信息更可信。',
    intro:
      '围绕企业介绍、制造能力与车间素材组织内容，只保留当前已确认的业务表达与本地视觉素材。',
    image: '/cable-assets/workshop-floor.jpg',
    breadcrumb: '关于我们',
    heroMeta: ['企业介绍', '发展脉络', '制造能力', '车间素材'],
    storyCards: [
      { title: '企业介绍', text: '' },
      {
        title: '制造方向',
        text: '聚焦输配电、建筑配电、工业控制与特种用电等电缆应用场景。',
      },
      {
        title: '交付方式',
        text: '通过产品目录、应用场景与咨询入口形成更清晰的业务浏览路径。',
      },
    ],
    timeline: [
      '以武汉为服务中心持续推进品牌表达更新。',
      '围绕电缆制造主业整理产品、场景与询价信息。',
      '以统一内部页模板承接介绍、市场、荣誉与联系内容。',
    ],
    capabilityList: [
      '产品目录与场景联动浏览',
      '本地工业素材统一替换外链图片',
      '共享询价抽屉与 Django API 咨询通道',
      '页面结构面向桌面与移动端同步适配',
    ],
    gallery: [
      '/cable-assets/workshop-floor.jpg',
      '/cable-assets/power-grid.jpg',
      '/cable-assets/hero-cable.jpg',
    ],
  },
  products: {
    code: 'PRODUCTS / 03',
    title: '按应用场景进入产品体系，',
    englishTitle: 'Product System',
    highlight: '不再维护第二套产品卡片。',
    intro:
      '产品页只复用已经建立的数据目录、场景入口与产品系统组件，让选型信息保持单一来源。',
    image: '/cable-assets/power-grid.jpg',
    breadcrumb: '产品中心',
    heroMeta: ['单一产品目录', '场景联动筛选', '技术咨询入口', '本地素材'],
  },
  market: {
    code: 'MARKET / 04',
    title: '把市场与服务信息，',
    englishTitle: 'Market & Service',
    highlight: '组织成可执行入口。',
    intro:
      '市场页聚焦服务区域、咨询流程与合作入口，不继续展示未经确认的销售数字或规模口径。',
    image: '/cable-assets/hero-cable.jpg',
    breadcrumb: '市场与服务',
    heroMeta: ['服务区域', '咨询流程', '合作入口', '项目沟通'],
    regions: [
      '武汉及湖北周边项目支持',
      '面向全国工程与渠道合作咨询',
      '输配电、建筑配电与工业控制场景沟通',
    ],
    workflow: [
      '提交项目背景与应用场景',
      '顾问确认产品方向与交付要求',
      '进入报价、样品或持续合作沟通',
    ],
    cooperation: [
      {
        title: '工程项目咨询',
        text: '适合正在确认型号、交付周期与技术支持边界的项目团队。',
      },
      {
        title: '渠道合作沟通',
        text: '适合希望建立稳定供货与协同服务机制的合作伙伴。',
      },
      {
        title: '售前资料获取',
        text: '适合需要先了解产品体系、场景匹配关系与咨询路径的访客。',
      },
    ],
  },
  news: {
    code: 'NEWS / 05',
    title: '把资讯内容整理成',
    englishTitle: 'News Center',
    highlight: '分类、日期与详情入口。',
    intro:
      '新闻页保留清晰的分类、日期、状态与详情入口结构；当内容不足时，明确展示为空状态，而不是补写未确认资讯。',
    image: '/cable-assets/power-grid.jpg',
    breadcrumb: '新闻资讯',
    heroMeta: ['分类标签', '发布日期', '空状态', '详情入口'],
    categories: ['公司动态', '行业观察', '产品知识'],
  },
  honors: {
    code: 'HONORS / 06',
    title: '荣誉与能力展示只呈现',
    englishTitle: 'Honors & Preview',
    highlight: '已确认的预览内容。',
    intro:
      '荣誉页采用图片网格与能力预览方式，不将未确认资质直接包装成正式证书或认证展示。',
    image: '/cable-assets/workshop-floor.jpg',
    breadcrumb: '荣誉资质',
    heroMeta: ['图片预览', '能力说明', '保守口径', '继续咨询'],
    previews: [
      { title: '制造现场预览', image: '/cable-assets/workshop-floor.jpg' },
      { title: '输配电场景预览', image: '/cable-assets/power-grid.jpg' },
      { title: '品牌主视觉预览', image: '/cable-assets/hero-cable.jpg' },
    ],
  },
  contact: {
    code: 'CONTACT / 07',
    title: '把沟通入口集中到',
    englishTitle: 'Contact Huanghe',
    highlight: '同一张联系页面。',
    intro:
      '联系页采用三列响应式布局：联系方式、在线表单、地图与品牌卡片并列，移动端改为纵向堆叠。',
    image: '/cable-assets/hero-cable.jpg',
    breadcrumb: '联系我们',
    heroMeta: ['联系方式', '在线表单', '地图品牌卡', '移动端响应式'],
    methods: [
      { label: '联系电话', englishLabel: 'PHONE', values: ['027-85858233', '13971119265'], href: 'tel:02785858233', icon: '☎' },
      { label: '公司地址', englishLabel: 'ADDRESS', value: '武汉市东西湖区将军四路22号', href: 'https://ditu.amap.com/search?query=%E6%AD%A6%E6%B1%89%E5%B8%82%E4%B8%9C%E8%A5%BF%E6%B9%96%E5%8C%BA%E5%B0%86%E5%86%9B%E5%9B%9B%E8%B7%AF22%E5%8F%B7', icon: '⌖' },
      { label: '电子邮箱', englishLabel: 'EMAIL', value: '1084697549@qq.com', href: '', icon: '✉' },
    ],
    mapEmbedUrl: 'https://ditu.amap.com/search?query=%E6%AD%A6%E6%B1%89%E5%B8%82%E4%B8%9C%E8%A5%BF%E6%B9%96%E5%8C%BA%E5%B0%86%E5%86%9B%E5%9B%9B%E8%B7%AF22%E5%8F%B7',
  },
}

function textOrFallback(value, fallback) {
  return typeof value === 'string' && value.trim() ? value.trim() : fallback
}

function sectionLines(section, fallback) {
  const lines = typeof section?.body === 'string'
    ? section.body.split(/\r?\n/).map((line) => line.trim()).filter(Boolean)
    : []
  return lines.length ? lines : fallback
}

function getPageSection(pageKey, sectionKey) {
  const pageSections = siteContent.content.pageSections || {}
  return pageSections?.[pageKey]?.[sectionKey] || {}
}

function buildPageData(pageKey) {
  const base = pageData[pageKey] || pageData.about
  if (!['about', 'market', 'contact'].includes(pageKey)) return base

  const overview = getPageSection(pageKey, 'overview')
  const overviewPage = {
    ...base,
    title: textOrFallback(overview.title, base.title),
    englishTitle: textOrFallback(overview.subtitle, base.englishTitle),
    intro: textOrFallback(overview.body, base.intro),
    image: textOrFallback(overview.image, base.image),
  }

  if (pageKey === 'about') {
    const profile = siteContent.content.companyProfile || {}
    const profileSection = getPageSection('about', 'profile')
    const directionSection = getPageSection('about', 'direction')
    const deliverySection = getPageSection('about', 'delivery')
    const timelineSection = getPageSection('about', 'timeline')
    const capabilitiesSection = getPageSection('about', 'capabilities')
    return {
      ...overviewPage,
      storyCards: [
        {
          ...base.storyCards[0],
          title: textOrFallback(profileSection.title, base.storyCards[0].title),
          text: textOrFallback(profile.intro, textOrFallback(profileSection.body, base.storyCards[0].text)),
        },
        {
          ...base.storyCards[1],
          title: textOrFallback(directionSection.title, base.storyCards[1].title),
          text: textOrFallback(directionSection.body, base.storyCards[1].text),
        },
        {
          ...base.storyCards[2],
          title: textOrFallback(deliverySection.title, base.storyCards[2].title),
          text: textOrFallback(deliverySection.body, base.storyCards[2].text),
        },
      ],
      timeline: sectionLines(timelineSection, base.timeline),
      capabilityList: sectionLines(capabilitiesSection, base.capabilityList),
    }
  }

  if (pageKey === 'market') {
    const cooperationKeys = ['cooperation-engineering', 'cooperation-channel', 'cooperation-materials']
    return {
      ...overviewPage,
      regions: sectionLines(getPageSection('market', 'regions'), base.regions),
      workflow: sectionLines(getPageSection('market', 'workflow'), base.workflow),
      cooperation: base.cooperation.map((card, index) => {
        const section = getPageSection('market', cooperationKeys[index])
        return {
          ...card,
          title: textOrFallback(section.title, card.title),
          text: textOrFallback(section.body, card.text),
        }
      }),
    }
  }

  const phoneSection = getPageSection('contact', 'phone')
  const addressSection = getPageSection('contact', 'address')
  const emailSection = getPageSection('contact', 'email')
  const mapSection = getPageSection('contact', 'map')
  const profile = siteContent.content.companyProfile || {}
  const phoneValues = sectionLines(phoneSection, base.methods[0].values)
  const address = textOrFallback(addressSection.body, textOrFallback(profile.address, base.methods[1].value))
  const email = textOrFallback(emailSection.body, profile.email || base.methods[2].value)
  const mapEmbedUrl = textOrFallback(mapSection.body, base.mapEmbedUrl)

  return {
    ...overviewPage,
    methods: [
      {
        ...base.methods[0],
        label: textOrFallback(phoneSection.title, base.methods[0].label),
        values: phoneValues,
        href: phoneValues[0] ? `tel:${phoneValues[0].replace(/[^\d+]/g, '')}` : base.methods[0].href,
      },
      {
        ...base.methods[1],
        label: textOrFallback(addressSection.title, base.methods[1].label),
        value: address,
        href: mapEmbedUrl,
      },
      {
        ...base.methods[2],
        label: textOrFallback(emailSection.title, base.methods[2].label),
        value: email,
        href: `mailto:${email}`,
      },
    ],
    mapEmbedUrl,
  }
}

const page = computed(() => buildPageData(key))
const navigationHero = {
  about: { eyebrow: 'ABOUT US', title: '关于我们', englishTitle: 'ABOUT HUANGHE CABLE', image: '/cable-assets/navigation-hero/about.png', position: 'left-upper' },
  products: { eyebrow: 'PRODUCT CENTER', title: '产品中心', englishTitle: 'PRODUCT CENTER', image: '/cable-assets/navigation-hero/products.png', position: 'left-upper' },
  market: { eyebrow: 'MARKET & SERVICE', title: '市场与服务', englishTitle: 'MARKET & SERVICE', image: '/cable-assets/navigation-hero/market.png', position: 'left-center' },
  news: { eyebrow: 'NEWS CENTER', title: '新闻资讯', englishTitle: 'NEWS CENTER', image: '/cable-assets/navigation-hero/news.png', position: 'left-center' },
  honors: { eyebrow: 'HONORS & QUALIFICATIONS', title: '荣誉资质', englishTitle: 'HONORS & QUALIFICATIONS', image: '/cable-assets/navigation-hero/honors.png', position: 'left-center' },
  contact: { eyebrow: 'CONTACT US', title: '联系我们', englishTitle: 'CONTACT US', image: '/cable-assets/navigation-hero/contact.png', position: 'left-center' },
}
const heroMeta = computed(() => page.value.heroMeta || [])
const newsRecords = ref(newsItems.slice())
const newsDetail = ref(isNewsDetail ? newsItems.find((item) => String(item.id) === String(newsId)) || null : null)
const newsLoading = ref(false)
const newsNotFound = ref(isInvalidNewsPath)
const newsStatus = reactive({
  phase: 'idle',
  message: '',
})
const hasNewsItems = computed(() => newsRecords.value.length > 0)
const newsNeighbors = computed(() => {
  if (!newsDetail.value) return { previous: null, next: null }
  const index = newsRecords.value.findIndex((item) => String(item.id) === String(newsDetail.value.id))
  return {
    previous: index > 0 ? newsRecords.value[index - 1] : null,
    next: index >= 0 && index < newsRecords.value.length - 1 ? newsRecords.value[index + 1] : null,
  }
})
const previousNews = computed(() => newsNeighbors.value.previous)
const nextNews = computed(() => newsNeighbors.value.next)
const quickInquirySubmitting = computed(() => quickInquiryStatus.phase === 'submitting')

function findNewsItem(id, records) {
  return records.find((item) => String(item.id) === String(id)) || null
}

function setNewsError(message) {
  newsStatus.phase = 'error'
  newsStatus.message = message
}

async function fetchNewsList(signal) {
  const records = await fetchSharedNewsList({ signal })
  newsRecords.value = records
  return records
}

async function fetchNewsDetail(records, signal) {
  const fallback = findNewsItem(newsId, newsItems) || findNewsItem(newsId, records)

  try {
    const response = await fetch(`/api/news/${encodeURIComponent(newsId)}/`, { credentials: 'same-origin', signal })
    if (!response.ok) throw new Error(`News detail request failed: ${response.status}`)

    const result = await response.json()
    const article = normaliseNewsItem(result)
    if (!article) throw new Error('News detail response is empty')
    newsDetail.value = article
    newsNotFound.value = false
  } catch (error) {
    if (error?.name === 'AbortError') return
    newsDetail.value = fallback
    newsNotFound.value = !fallback
    setNewsError(fallback ? '在线详情暂时不可用，已显示本地内容。' : '暂时无法找到这条新闻，请返回新闻中心重试。')
  }
}

async function loadNewsPage() {
  if (key !== 'news') return
  newsAbortController?.abort()
  const controller = new AbortController()
  newsAbortController = controller
  newsLoading.value = true
  newsStatus.phase = 'loading'
  newsStatus.message = ''

  let records = newsRecords.value
  try {
    records = await fetchNewsList(controller.signal)
  } catch (error) {
    if (error?.name === 'AbortError') return
    newsRecords.value = getFallbackNewsItems()
    records = newsRecords.value
    setNewsError('在线新闻暂时不可用，已显示本地内容。')
  }

  if (isInvalidNewsPath) {
    newsDetail.value = null
    newsNotFound.value = true
  } else if (isNewsDetail) {
    await fetchNewsDetail(records, controller.signal)
    if (controller.signal.aborted) return
    if (newsStatus.phase === 'loading') {
      newsStatus.phase = 'idle'
      newsStatus.message = ''
    }
  } else {
    newsStatus.phase = 'idle'
    newsStatus.message = ''
  }

  newsLoading.value = false
  if (newsAbortController === controller) newsAbortController = null
}

async function submitQuickInquiry() {
  quickInquiryStatus.phase = 'submitting'
  quickInquiryStatus.message = '提交中…'

  try {
    const response = await fetch('/api/contact-inquiries/', {
      method: 'POST',
      headers: csrfHeaders({ 'Content-Type': 'application/json' }),
      credentials: 'same-origin',
      body: JSON.stringify({
        name: quickInquiry.name,
        phone: quickInquiry.phone,
        message: [
          quickInquiry.company ? `公司：${quickInquiry.company}` : '',
          quickInquiry.message,
        ].filter(Boolean).join('\n'),
      }),
    })

    let result = null
    try {
      result = await response.json()
    } catch {
      result = null
    }

    if (!response.ok || result?.ok === false) {
      quickInquiryStatus.phase = 'error'
      quickInquiryStatus.message = result?.message || '提交失败，请稍后重试。'
      return
    }

    quickInquiryStatus.phase = 'success'
    quickInquiryStatus.message = result?.message || '提交成功，我们会尽快联系您。'
    quickInquiry.name = ''
    quickInquiry.phone = ''
    quickInquiry.company = ''
    quickInquiry.message = ''
  } catch {
    quickInquiryStatus.phase = 'error'
    quickInquiryStatus.message = '网络异常，请检查后重试。'
  }
}

function setupInternalPageReveal(scope) {
  const reveal = (selector, { from = {}, duration = 0.68, stagger = 0, start = 'top 82%', triggerSelector = selector } = {}) => {
    const targets = [...scope.querySelectorAll(selector)]
    if (!targets.length) return

    const trigger = scope.querySelector(triggerSelector) || targets[0]
    if (prefersReducedMotion()) {
      gsap.set(targets, { autoAlpha: 1, x: 0, y: 0, clearProps: 'transform' })
      return
    }

    gsap.fromTo(
      targets,
      { autoAlpha: 0, x: 0, y: 34, ...from },
      {
        autoAlpha: 1,
        x: 0,
        y: 0,
        duration,
        stagger,
        ease: 'power3.out',
        scrollTrigger: {
          trigger,
          start,
          once: true,
        },
      },
    )
  }

  // Keep MarketNetwork's map timeline isolated while revealing the following
  // partner and project sections as they enter the viewport.
  reveal('.market-partners .market-partner-wall-heading', { from: { x: -42, y: 0 } })
  reveal('.market-partners .market-partner-logo-sheet', { from: { x: 42, y: 0 } })
  reveal('.market-projects .market-project-heading', { from: { x: -42, y: 0 } })
  reveal('.market-projects .market-project-featured', { from: { y: 44 } })
  reveal('.market-project-archive .market-project-archive-header', { from: { x: -42, y: 0 } })
  reveal('.market-project-archive .market-project-archive-layout', { from: { y: 44 } })

  reveal('.internal-page--news .news-archive-heading', { from: { x: -42, y: 0 } })
  reveal('.internal-page--news .news-archive-featured', { from: { y: 44 } })
  reveal('.internal-page--news .news-archive-timeline-item', {
    from: { y: 34 },
    stagger: 0.08,
    triggerSelector: '.internal-page--news .news-archive-timeline',
  })
  reveal('.internal-page--news .news-empty-state', { from: { y: 34 } })
  reveal('.internal-page--news .news-detail-header', { from: { x: -42, y: 0 } })
  reveal('.internal-page--news .news-detail-cover', { from: { x: 42, y: 0 } })
  reveal('.internal-page--news .news-detail-body', { from: { y: 42 } })
  reveal('.internal-page--news .news-detail-navigation', { from: { y: 34 } })

  reveal('.internal-page--contact .contact-page-heading', { from: { x: -42, y: 0 } })
  reveal('.internal-page--contact .contact-method-card', {
    from: { y: 40 },
    stagger: 0.08,
    triggerSelector: '.internal-page--contact .contact-methods-grid',
  })
  reveal('.internal-page--contact .contact-map-section', { from: { x: 42, y: 0 } })
  reveal('.internal-page--contact .contact-message-intro', { from: { x: -42, y: 0 } })
  reveal('.internal-page--contact .contact-message-form', { from: { x: 42, y: 0 } })
}

onMounted(() => {
  if (key === 'news') loadNewsPage()
  const scope = document.querySelector('.internal-page')
  if (!scope) return

  const internalImage = scope.querySelector('.internal-image')
  const internalHero = scope.querySelector('.internal-hero')
  const fadeTargets = scope.querySelectorAll('.internal-body h2, .internal-hero-copy h2')
  ctx = createGsapContext(scope, () => {
    setupInternalPageReveal(scope)

    // Preserve the legacy generic internal-page motion for any future route
    // that still uses the original internal hero template.
    if (internalImage && internalHero) {
      gsap.fromTo(internalImage, { backgroundPositionY: '0%' }, {
        backgroundPositionY: '15%',
        ease: 'none',
        scrollTrigger: { trigger: internalHero, start: 'top top', end: 'bottom top', scrub: 0.6 },
      })
    }
    if (fadeTargets.length) {
      scrollFadeInAll(fadeTargets, scope, { fromY: 18, stagger: 0.1, start: 'top 90%' })
    }
  })
})

onBeforeUnmount(() => {
  newsAbortController?.abort()
  ctx?.revert()
})
</script>

<template>
  <div class="site-shell" :class="{ 'site-shell--honors': key === 'honors', 'site-shell--page-hero': true }">
    <SiteHeader :active-path="currentPath" :transparent-overlay="scenarioHeaderOverlay" @open-inquiry="inquiryOpen = true" />

    <main class="internal-page" :class="{ 'internal-page--products': key === 'products', 'internal-page--market': key === 'market', 'internal-page--news': key === 'news', 'internal-page--honors': key === 'honors', 'internal-page--contact': key === 'contact' }">
      <PageHero v-if="key !== 'products'" v-bind="navigationHero[key]" />
      <AboutPage v-if="key === 'about'" />
      <HonorsPage v-else-if="key === 'honors'" @open-inquiry="inquiryOpen = true" />

      <template v-else>
        <div v-if="key !== 'products' && key !== 'market' && key !== 'contact' && key !== 'news'" class="internal-hero section-pad">
        <div class="internal-hero-copy">
          <nav class="internal-breadcrumb" aria-label="Breadcrumb">
            <a href="/">首页</a>
            <span>/</span>
            <span>{{ page.breadcrumb }}</span>
          </nav>
          <p class="kicker">{{ page.code }}</p>
          <h2>{{ page.title }}<em>{{ page.highlight }}</em></h2>
          <p class="internal-english">{{ page.englishTitle }}</p>
          <p>{{ page.intro }}</p>
          <div class="internal-hero-meta">
            <span v-for="item in heroMeta" :key="item">{{ item }}</span>
          </div>
          <button class="button-fill" type="button" @click="inquiryOpen = true">
            获取项目支持
            <span>↗</span>
          </button>
        </div>

        <div
          class="internal-image"
          :style="{ backgroundImage: `linear-gradient(180deg, rgba(16, 50, 79, 0.18), rgba(16, 50, 79, 0.36)), url(${page.image})` }"
        >
          <span class="image-index">LOCAL / CABLE-ASSETS</span>
          <div class="internal-image-card">
            <small>RIGHT VISUAL</small>
            <strong>{{ page.englishTitle }}</strong>
            <p>统一使用工作区本地工业图片，保持内部页视觉与内容来源一致。</p>
          </div>
        </div>
      </div>

      <div
        v-if="key !== 'products' && key !== 'market'"
        :id="key === 'news' ? 'news-center' : undefined"
        :class="{ 'contact-page-body': key === 'contact' }"
        class="internal-body section-pad"
      >
        <template v-if="key === 'about'">
          <div class="section-label"><span>OVERVIEW</span><b>企业介绍与制造表达</b></div>
          <div class="internal-cards">
            <article v-for="card in page.storyCards" :key="card.title">
              <h2>{{ card.title }}</h2>
              <p>{{ card.text }}</p>
            </article>
          </div>

          <div class="detail-panel">
            <div>
              <p class="kicker">DEVELOPMENT NOTE</p>
              <h2>介绍、制造能力与车间素材在同一页里形成闭环。</h2>
              <p>
                通过统一的信息结构呈现企业定位、工作方式与视觉素材，减少重复陈述与跳转负担。
              </p>
            </div>
            <ol>
              <li v-for="(item, index) in page.timeline" :key="item">
                <span>0{{ index + 1 }}</span>{{ item }}
              </li>
            </ol>
          </div>

          <div class="internal-split-grid">
            <section class="internal-panel">
              <p class="kicker">MANUFACTURING CAPABILITY</p>
              <h2>制造能力强调“能做什么”，而非堆叠未经确认数字。</h2>
              <ul class="internal-list">
                <li v-for="item in page.capabilityList" :key="item">{{ item }}</li>
              </ul>
            </section>

            <section class="internal-panel">
              <p class="kicker">WORKSHOP MATERIAL</p>
              <h2>车间素材预览</h2>
              <div class="internal-gallery">
                <img v-for="image in page.gallery" :key="image" :src="image" alt="" loading="lazy" decoding="async" />
              </div>
            </section>
          </div>
        </template>

        <template v-else-if="key === 'market'">
          <div class="section-label"><span>SERVICE REGION</span><b>市场与服务</b></div>
          <div class="internal-split-grid">
            <section class="internal-panel">
              <p class="kicker">REGIONS</p>
              <h2>服务区域以场景与沟通范围描述，不写未确认销量数字。</h2>
              <ul class="internal-list">
                <li v-for="item in page.regions" :key="item">{{ item }}</li>
              </ul>
            </section>

            <section class="internal-panel">
              <p class="kicker">CONSULT FLOW</p>
              <h2>咨询流程</h2>
              <ol class="internal-step-list">
                <li v-for="(item, index) in page.workflow" :key="item">
                  <span>0{{ index + 1 }}</span>{{ item }}
                </li>
              </ol>
            </section>
          </div>

          <div class="internal-cards internal-cards--three">
            <article v-for="card in page.cooperation" :key="card.title">
              <h2>{{ card.title }}</h2>
              <p>{{ card.text }}</p>
              <button class="text-link-button" type="button" @click="inquiryOpen = true">
                进入沟通 ↗
              </button>
            </article>
          </div>
        </template>

        <NewsCenter
          v-else-if="key === 'news' && !newsDetailView"
          :items="newsRecords"
          :loading="newsLoading"
          :status="newsStatus"
          @retry="loadNewsPage"
        />

        <NewsDetail
          v-else-if="key === 'news' && newsDetailView"
          :article="newsDetail"
          :loading="newsLoading"
          :not-found="newsNotFound"
          :status="newsStatus"
          :previous="previousNews"
          :next="nextNews"
          @retry="loadNewsPage"
        />

        <template v-else-if="key === 'contact'">
          <section id="contact" class="contact-screen contact-overview-screen" aria-labelledby="contact-title">
            <div class="contact-page-heading">
              <div>
                <p class="kicker">CONTACT US</p>
                <h2 id="contact-title">联系我们</h2>
              </div>
            </div>

            <div class="contact-overview-content">
              <div class="contact-methods-grid">
                <a
                  v-for="item in page.methods"
                  :key="item.label"
                  :href="item.href"
                  class="contact-method-card"
                >
                  <span class="contact-card-icon" aria-hidden="true">{{ item.icon }}</span>
                  <small>{{ item.englishLabel }}</small>
                  <h2>{{ item.label }}</h2>
                  <div class="contact-card-values">
                    <strong v-for="value in (item.values || [item.value])" :key="value">{{ value }}</strong>
                  </div>
                </a>
              </div>

              <section id="location" class="contact-map-section" aria-label="武汉市东西湖区将军四路22号">
                <div class="contact-embedded-map">
                  <iframe
                    title="武汉市黄鹤电线电缆一厂有限公司位置地图"
                    :src="page.mapEmbedUrl"
                    loading="lazy"
                    referrerpolicy="no-referrer-when-downgrade"
                  ></iframe>
                </div>
                <div class="contact-map-footer">
                  <span>HUANGHE CABLE · WUHAN HQ</span>
                </div>
              </section>
            </div>
          </section>

          <section id="message" class="contact-screen contact-message-section" aria-labelledby="contact-message-title">
            <div class="contact-message-layout">
              <div class="contact-message-intro">
                <div class="contact-message-heading">
                  <p class="kicker">ONLINE MESSAGE</p>
                  <h2 id="contact-message-title">在线留言</h2>
                  <p>留下项目需求，我们会尽快与您联系。</p>
                </div>
              </div>

              <form class="contact-message-form" @submit.prevent="submitQuickInquiry">
              <label>
                <span>姓名 <b>*</b></span>
                <input v-model="quickInquiry.name" type="text" placeholder="请输入您的姓名" required />
              </label>
              <label>
                <span>电话 <b>*</b></span>
                <input v-model="quickInquiry.phone" type="tel" placeholder="请输入您的电话" required />
              </label>
              <label class="contact-message-form-wide">
                <span>公司</span>
                <input v-model="quickInquiry.company" type="text" placeholder="请输入您的公司" />
              </label>
              <label class="contact-message-form-wide">
                <span>需求 <b>*</b></span>
                <textarea v-model="quickInquiry.message" rows="5" placeholder="请简要输入您的需求或留言" required></textarea>
              </label>

              <p
                v-if="quickInquiryStatus.message"
                class="contact-form-status contact-message-status"
                :class="`is-${quickInquiryStatus.phase}`"
                :role="quickInquiryStatus.phase === 'error' ? 'alert' : 'status'"
                :aria-live="quickInquiryStatus.phase === 'error' ? 'assertive' : 'polite'"
                aria-atomic="true"
              >
                {{ quickInquiryStatus.message }}
              </p>
              <button class="contact-message-submit" type="submit" :disabled="quickInquirySubmitting">
                {{ quickInquirySubmitting ? '提交中…' : '提交留言' }}
                <span>↗</span>
              </button>
              </form>
            </div>
          </section>
        </template>
      </div>

      <template v-if="key === 'market'">
          <MarketNetwork variant="market-page" @open-inquiry="inquiryOpen = true" />
          <MarketPartners />
        <MarketProjects />
      </template>

      <ApplicationScenarios
        v-if="key === 'products'"
        context="products"
        :active-scenario="activeProductScenario"
        @select-scenario="activeProductScenario = $event"
        @overlay-change="scenarioHeaderOverlay = $event"
      />

      <ProductSystem
        v-if="key === 'products'"
        :selected-scenario="activeProductScenario"
        @select-scenario="activeProductScenario = $event"
        @open-inquiry="inquiryOpen = true"
      />
      </template>
    </main>

    <SiteFooter @open-inquiry="inquiryOpen = true" />
    <InquiryDrawer v-model:show="inquiryOpen" />
  </div>
</template>

<style scoped>
.internal-hero-copy h2 {
  margin: 24px 0 14px;
  color: var(--hh-text-primary);
  font-size: clamp(45px, 5.5vw, 82px);
  line-height: 1.12;
  letter-spacing: -0.08em;
  font-weight: 700;
}

.internal-hero-copy h2 em {
  color: var(--hh-blue-500);
}

.contact-page-heading h2 {
  margin: 12px 0 0;
  color: #0b2f4b;
  font-size: clamp(42px, 4vw, 56px);
  letter-spacing: -0.06em;
  line-height: .98;
}

@media (max-width: 900px) {
  .internal-hero-copy h2 { font-size: 46px; }
}
</style>
