<script setup>
import { computed, ref } from 'vue'
import InternalPage from './InternalPage.vue'
import ApplicationScenarios from './components/ApplicationScenarios.vue'
import BrandStats from './components/BrandStats.vue'
import InquiryDrawer from './components/InquiryDrawer.vue'
import SiteFooter from './components/SiteFooter.vue'
import SiteHeader from './components/SiteHeader.vue'
import { applicationScenarios, companyProfile, productCatalog, rootNavigation } from './data/siteContent.js'

const inquiryOpen = ref(false)
const isHome = window.location.pathname === '/'

const heroHighlights = computed(() => companyProfile.highlights.slice(0, 3))

const brandStats = computed(() => [
  {
    value: productCatalog.length,
    suffix: '类',
    label: '产品目录',
    description: '来自当前前端目录中可直接浏览的产品条目。',
    duration: 900,
  },
  {
    value: applicationScenarios.length,
    suffix: '类',
    label: '应用场景',
    description: '覆盖输配电、建筑、工控、架空与消防等场景。',
    duration: 1060,
  },
  {
    value: rootNavigation.length,
    suffix: '项',
    label: '独立栏目',
    description: '首页与六个独立栏目共用统一信息架构。',
    duration: 1220,
  },
  {
    value: heroHighlights.value.length,
    suffix: '项',
    label: '服务重点',
    description: '基于现有企业信息中已经明确写出的服务重点。',
    duration: 1380,
  },
])

function scrollTo(id) {
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' })
}
</script>

<template>
  <InternalPage v-if="!isHome" />

  <div v-else class="site-shell">
    <SiteHeader active-path="/" @open-inquiry="inquiryOpen = true" />

    <main class="home-main">
      <section class="hero section-pad">
        <div class="hero-copy">
          <p class="kicker">HUANGHE CABLE · HOME</p>
          <p class="hero-company">{{ companyProfile.name }}</p>
          <h1>
            为稳定供电场景提供
            <em>更清晰的连接方案</em>
          </h1>
          <p class="hero-intro">
            {{ companyProfile.intro }}
            页面表达聚焦产品、场景与服务能力本身，不再使用未经确认的面积、人数、金额或年份式数字陈述。
          </p>

          <div class="hero-highlights">
            <span v-for="item in heroHighlights" :key="item">{{ item }}</span>
          </div>

          <div class="hero-actions">
            <a class="button-fill" href="/products/">
              查看产品体系
              <span>→</span>
            </a>
            <button class="button-ghost" type="button" @click="scrollTo('brand-stats')">
              浏览品牌数据
              <span>→</span>
            </button>
          </div>
        </div>

        <div class="hero-visual" aria-hidden="true">
          <div class="hero-visual-frame">
            <img alt="" class="hero-image" src="/cable-assets/hero-cable.jpg" />
            <div class="hero-grid"></div>
            <div class="hero-orbit orbit-a"></div>
            <div class="hero-orbit orbit-b"></div>
            <div class="hero-power-card">
              <span>LOCAL MATERIAL</span>
              <strong>电缆连接主体</strong>
              <small>采用工作区本地素材替换外链视觉。</small>
            </div>
          </div>
          <div class="hero-side-panel">
            <span>SCENE FOCUS</span>
            <strong>产品选型 · 工程支持 · 询价沟通</strong>
            <small>以浅蓝底与低对比工业线框强化信息层次，不遮挡主体图像。</small>
          </div>
        </div>
      </section>

      <BrandStats
        id="brand-stats"
        :image-src="'/cable-assets/workshop-floor.jpg'"
        :stats="brandStats"
      />

      <ApplicationScenarios />

      <section class="home-support section-pad">
        <div class="home-support-copy">
          <p class="kicker">APPLICATION VIEW</p>
          <h2>把产品目录、应用场景与沟通入口放在同一条浏览路径里。</h2>
          <p>
            首页只承担识别品牌与进入业务信息的作用，更多产品、荣誉和资讯继续通过独立栏目浏览，避免单页堆叠过多未经验证的企业口径。
          </p>
        </div>
        <div class="home-support-card">
          <img alt="" src="/cable-assets/power-grid.jpg" />
          <div>
            <span>GO NEXT</span>
            <a href="/market/">查看市场与服务 →</a>
            <a href="/news/">查看资讯栏目 →</a>
            <button type="button" @click="inquiryOpen = true">发起产品咨询 →</button>
          </div>
        </div>
      </section>
    </main>

    <SiteFooter @open-inquiry="inquiryOpen = true" />
    <InquiryDrawer v-model:show="inquiryOpen" />
  </div>
</template>
