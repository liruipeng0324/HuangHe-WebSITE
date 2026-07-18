<script setup>
import { computed, reactive, ref } from 'vue'
import ApplicationScenarios from './components/ApplicationScenarios.vue'
import InquiryDrawer from './components/InquiryDrawer.vue'
import ProductSystem from './components/ProductSystem.vue'
import SiteFooter from './components/SiteFooter.vue'
import SiteHeader from './components/SiteHeader.vue'
import { companyProfile, honorItems, newsItems } from './data/siteContent.js'

const currentPath = window.location.pathname
const key = currentPath.split('/').filter(Boolean)[0] || 'about'
const inquiryOpen = ref(false)
const activeProductScenario = ref(new URLSearchParams(window.location.search).get('scenario') || '')

const quickInquiry = reactive({
  name: '',
  phone: '',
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
      { title: '企业介绍', text: companyProfile.intro },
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
      { label: '咨询热线', value: '027-85858233', href: 'tel:02785858233' },
      { label: '移动电话', value: '13971119265', href: 'tel:13971119265' },
      { label: '电子邮箱', value: '447635421@qq.com', href: 'mailto:447635421@qq.com' },
      {
        label: '公司地址',
        value: companyProfile.address,
        href: `https://maps.google.com/?q=${encodeURIComponent(companyProfile.address)}`,
      },
    ],
  },
}

const page = computed(() => pageData[key] || pageData.about)
const heroMeta = computed(() => page.value.heroMeta || [])
const hasNewsItems = computed(() => newsItems.length > 0)
const quickInquirySubmitting = computed(() => quickInquiryStatus.phase === 'submitting')

async function submitQuickInquiry() {
  quickInquiryStatus.phase = 'submitting'
  quickInquiryStatus.message = '提交中…'

  try {
    const response = await fetch('/api/contact-inquiries/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: quickInquiry.name,
        phone: quickInquiry.phone,
        company: '',
        message: quickInquiry.message,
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
    quickInquiry.message = ''
  } catch {
    quickInquiryStatus.phase = 'error'
    quickInquiryStatus.message = '网络异常，请检查后重试。'
  }
}
</script>

<template>
  <div class="site-shell">
    <SiteHeader :active-path="currentPath" @open-inquiry="inquiryOpen = true" />

    <main class="internal-page">
      <div class="internal-hero section-pad">
        <div class="internal-hero-copy">
          <nav class="internal-breadcrumb" aria-label="Breadcrumb">
            <a href="/">首页</a>
            <span>/</span>
            <span>{{ page.breadcrumb }}</span>
          </nav>
          <p class="kicker">{{ page.code }}</p>
          <h1>{{ page.title }}<em>{{ page.highlight }}</em></h1>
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

      <div v-if="key !== 'products'" class="internal-body section-pad">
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
                <img v-for="image in page.gallery" :key="image" :src="image" alt="" />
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

        <template v-else-if="key === 'news'">
          <div class="section-label"><span>NEWS BOARD</span><b>资讯组织方式</b></div>
          <div class="internal-tag-row">
            <span v-for="category in page.categories" :key="category">{{ category }}</span>
          </div>

          <div class="news-layout">
            <article
              v-for="item in newsItems"
              :key="`${item.date}-${item.title}`"
              class="news-card"
            >
              <p class="news-card-meta">{{ item.tag }} · {{ item.date }}</p>
              <h2>{{ item.title }}</h2>
              <p>{{ item.summary }}</p>
              <a href="/contact/">查看详情入口 ↗</a>
            </article>

            <div v-if="!hasNewsItems" class="news-empty-state">
              <p class="kicker">EMPTY STATE</p>
              <h2>暂无更多已确认资讯</h2>
              <p>
                当缺少已确认内容时，页面明确给出空状态，而不是补写未经核实的新闻条目。
              </p>
            </div>
          </div>
        </template>

        <template v-else-if="key === 'honors'">
          <div class="section-label"><span>PREVIEW GRID</span><b>荣誉与能力预览</b></div>
          <div class="honor-preview-grid">
            <article
              v-for="item in page.previews"
              :key="item.title"
              class="honor-preview-card"
            >
              <img :src="item.image" alt="" />
              <div>
                <small>PREVIEW ONLY</small>
                <h2>{{ item.title }}</h2>
                <p>
                  使用图片网格承接能力预览，不将未确认内容展示为正式资质文件。
                </p>
              </div>
            </article>
          </div>

          <div class="detail-panel">
            <div>
              <p class="kicker">CAPABILITY NOTES</p>
              <h2>正式口径只保留已经确定的能力说明。</h2>
              <p>
                这一区域延续已有数据中的能力表述，避免把“预览”误写成“证书结论”。
              </p>
            </div>
            <ol>
              <li v-for="(item, index) in honorItems" :key="item.title">
                <span>0{{ index + 1 }}</span>{{ item.title }}：{{ item.description }}
              </li>
            </ol>
          </div>
        </template>

        <template v-else-if="key === 'contact'">
          <div class="section-label">
            <span>CONTACT PORTAL</span><b>联系方式、表单与地图品牌卡</b>
          </div>

          <div class="contact-three-column">
            <section class="contact-methods-card">
              <p class="kicker">DIRECT CONTACT</p>
              <h2>先找到合适的联系方式。</h2>
              <div class="contact-method-list">
                <a
                  v-for="item in page.methods"
                  :key="item.label"
                  :href="item.href"
                  class="contact-method-item"
                >
                  <small>{{ item.label }}</small>
                  <strong>{{ item.value }}</strong>
                </a>
              </div>
            </section>

            <section class="contact-form-card">
              <p class="kicker">ONLINE FORM</p>
              <h2>直接在线提交需求。</h2>
              <form class="contact-inline-form" @submit.prevent="submitQuickInquiry">
                <label>
                  <span>姓名</span>
                  <input v-model="quickInquiry.name" type="text" placeholder="请输入姓名" />
                </label>
                <label>
                  <span>联系电话</span>
                  <input
                    v-model="quickInquiry.phone"
                    type="text"
                    placeholder="请输入联系电话"
                  />
                </label>
                <label>
                  <span>需求描述</span>
                  <textarea
                    v-model="quickInquiry.message"
                    rows="5"
                    placeholder="请描述应用场景、产品方向或交付需求"
                  ></textarea>
                </label>
                <p
                  v-if="quickInquiryStatus.message"
                  class="contact-form-status"
                  :class="`is-${quickInquiryStatus.phase}`"
                >
                  {{ quickInquiryStatus.message }}
                </p>
                <button class="button-fill" type="submit" :disabled="quickInquirySubmitting">
                  {{ quickInquirySubmitting ? '提交中…' : '提交在线表单' }}
                  <span>↗</span>
                </button>
              </form>
            </section>

            <section class="contact-brand-panel">
              <p class="kicker">MAP & BRAND</p>
              <h2>地图方位与品牌卡片一起展示。</h2>
              <div class="contact-map-card">
                <span class="map-label">WUHAN / HQ</span>
                <i class="map-pin"></i>
                <div class="map-route route-a"></div>
                <div class="map-route route-b"></div>
                <div class="map-coordinates">30°39' N<br />114°15' E</div>
              </div>
              <div class="contact-brand-image">
                <img src="/cable-assets/workshop-floor.jpg" alt="" />
                <div>
                  <small>BRAND CARD</small>
                  <strong>{{ companyProfile.name }}</strong>
                  <p>需要更完整的项目沟通时，也可以继续使用统一的咨询抽屉。</p>
                </div>
              </div>
              <button class="button-ghost" type="button" @click="inquiryOpen = true">
                打开咨询抽屉
                <span>↗</span>
              </button>
            </section>
          </div>
        </template>
      </div>

      <ProductSystem
        v-if="key === 'products'"
        :selected-scenario="activeProductScenario"
        @open-inquiry="inquiryOpen = true"
      />

      <ApplicationScenarios
        v-if="key === 'products'"
        context="products"
        @select-scenario="activeProductScenario = $event"
      />
    </main>

    <SiteFooter @open-inquiry="inquiryOpen = true" />
    <InquiryDrawer v-model:show="inquiryOpen" />
  </div>
</template>
