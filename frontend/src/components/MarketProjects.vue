<script setup>
import { computed, nextTick, onBeforeUnmount, ref } from 'vue'
import { gsap, prefersReducedMotion } from '../animations/gsap.js'

const featuredProjects = [
  {
    name: '武汉天河机场三期项目',
    category: '重点工程',
    partner: '武汉市政建设工程有限公司',
    image: '/cable-assets/project-wuhan-tianhe-airport-cropped.png',
    alt: '武汉天河机场项目资料图',
    description: '服务大型交通枢纽建设，以稳定的产品交付与工程协同支持机场配套项目。',
  },
  {
    name: '宜昌三峡工程项目',
    category: '重点工程',
    partner: '宜昌三峡送变电工程有限责任公司',
    image: '/cable-assets/project-three-gorges-south-bank-cropped.png',
    alt: '宜昌三峡工程项目资料图',
    description: '参与三峡相关重点工程建设，为复杂工程环境提供电缆产品与配套服务。',
  },
]

const projectGroups = [
  {
    name: '电力系统',
    tone: 'power',
    color: '#1769aa',
    softColor: '#e0effc',
    projects: [
      ['2020年武汉供电公司新居配电项目', '国网湖北省电力有限公司武汉供电公司'],
      ['中海国际锦城项目', '鄂州电力集团有限公司'],
      ['襄阳市中心城区高压入地项目', '襄阳电力集团有限公司'],
      ['2019年国网湖北省电力有限公司协议库存', '国网湖北省电力有限公司'],
      ['杨泗港快速通道青菱段电力迁改项目', '武汉华源电力集团有限公司'],
      ['葛洲坝集团公司东湖片区改造项目', '宜昌三峡送变电工程有限责任公司'],
      ['广州路10kV线路迁改工程', '黄石电力集团有限公司'],
      ['武汉三环线杆线迁移工程', '武汉华源电力集团有限公司'],
    ],
  },
  {
    name: '重点工程',
    tone: 'landmark',
    color: '#c94b45',
    softColor: '#f9e6e3',
    projects: [
      ['武汉雷神山、火神山医院项目', '国网湖北省电力有限公司武汉供电公司'],
      ['湖北省联通公司4G升级改造项目', '中国联通公司湖北分公司'],
      ['宜昌三峡工程项目', '宜昌三峡送变电工程有限责任公司'],
      ['武汉天河机场三期项目', '武汉市政建设工程有限公司'],
      ['中国航天武汉产业园项目', '湖北三江航天科技有限公司'],
      ['第七届世界军人运动会武汉体育中心项目', '武汉华源电力集团有限公司'],
      ['黄石市奥体中心10kV进线工程', '黄石电力集团有限公司'],
      ['湖北饭店', '湖北省工业建筑集团有限公司'],
    ],
  },
  {
    name: '房地产项目',
    tone: 'urban',
    color: '#16847d',
    softColor: '#dff2ef',
    projects: [
      ['万科城市花园项目', '武汉万科房地产开发有限公司'],
      ['武汉统建锦绣江南项目', '武汉统建城市开发有限责任公司'],
      ['武汉百步亭集团雅庭项目', '武汉百步亭集团'],
      ['武钢新建办公楼项目', '中博建设集团'],
      ['武汉卷烟厂新建办公楼项目', '中建三局集团有限公司'],
    ],
  },
  {
    name: '铁路系统',
    tone: 'rail',
    color: '#4d5fae',
    softColor: '#e6e9f8',
    projects: [
      ['宜万铁路、金丽温铁路、西宝客专项目', '中铁十六局集团'],
      ['武汉轨道交通项目', '武汉地铁集团有限公司'],
      ['中铁四局集团武汉市轨道交通', '中铁四局集团'],
    ],
  },
  {
    name: '综合项目',
    tone: 'industry',
    color: '#b96d27',
    softColor: '#f8eadb',
    projects: [
      ['武汉协和医院主体大楼改造工程', '武汉协和医院'],
      ['海军工程大学新建校区', '海军工程大学'],
      ['湖北大学逸夫楼供电工程', '湖北大学'],
      ['中南民族大学新建综合楼供电项目', '中南民族大学'],
      ['武钢一炼钢转炉薄板坯连铸连轧工程项目', '武汉钢铁工程技术（集团）'],
      ['宝武集团安全隐患改造工程', '宝武环科武汉金属资源有限责任公司'],
      ['湖南海客科技有限公司厂房新建项目', '湖南海客科技有限公司'],
      ['湖北容百锂电材料有限公司厂房鄂州项目', '湖北容百锂电材料有限公司'],
      ['江西省南昌市昌南工业园新建项目', '九州通集团有限公司'],
    ],
  },
]

const activeFeaturedIndex = ref(0)
const activeGroupName = ref('重点工程')
const archiveRoot = ref(null)
const archivePanel = ref(null)
let groupChangeAnimation
let groupChangeToken = 0

const activeFeatured = computed(() => featuredProjects[activeFeaturedIndex.value])
const activeGroup = computed(() => (
  projectGroups.find((group) => group.name === activeGroupName.value) || projectGroups[0]
))
const projectTotal = projectGroups.reduce((total, group) => total + group.projects.length, 0)

const selectProjectGroup = async (group) => {
  if (group.name === activeGroupName.value) return

  const token = ++groupChangeToken
  const root = archiveRoot.value
  const panel = archivePanel.value
  if (!root || !panel || prefersReducedMotion()) {
    activeGroupName.value = group.name
    return
  }

  groupChangeAnimation?.kill()
  const previousGroup = activeGroup.value
  const previousHeight = panel.offsetHeight
  const outgoing = panel.querySelectorAll('.market-project-list-title, .market-project-list li')

  groupChangeAnimation = gsap.to(outgoing, {
    opacity: 0,
    y: -7,
    duration: 0.14,
    stagger: 0.012,
    ease: 'power2.in',
  })
  await groupChangeAnimation
  if (token !== groupChangeToken) return

  panel.style.height = `${previousHeight}px`
  panel.style.overflow = 'hidden'
  activeGroupName.value = group.name
  await nextTick()
  if (token !== groupChangeToken) return

  gsap.set(root, {
    '--archive-accent': previousGroup.color,
    '--archive-soft': previousGroup.softColor,
  })

  panel.style.height = 'auto'
  const nextHeight = panel.offsetHeight
  panel.style.height = `${previousHeight}px`
  const incomingTitle = panel.querySelector('.market-project-list-title')
  const incomingRows = panel.querySelectorAll('.market-project-list li')

  groupChangeAnimation = gsap.timeline({
    defaults: { ease: 'power3.out' },
    onComplete: () => {
      gsap.set(panel, { clearProps: 'height,overflow' })
      groupChangeAnimation = null
    },
  })
    .to(root, {
      '--archive-accent': group.color,
      '--archive-soft': group.softColor,
      duration: 0.34,
      ease: 'power2.inOut',
    }, 0)
    .to(panel, {
      height: nextHeight,
      duration: 0.38,
      ease: 'power2.inOut',
    }, 0)
    .fromTo(incomingTitle,
      { opacity: 0, y: 8 },
      { opacity: 1, y: 0, duration: 0.26, clearProps: 'opacity,transform' },
      0.05)
    .fromTo(incomingRows,
      { opacity: 0, y: 10 },
      {
        opacity: 1,
        y: 0,
        duration: 0.3,
        stagger: 0.025,
        clearProps: 'opacity,transform',
      },
      0.08)
}

onBeforeUnmount(() => {
  groupChangeToken += 1
  groupChangeAnimation?.kill()
})
</script>

<template>
  <section id="projects" class="market-projects section-pad" aria-labelledby="market-projects-title">
    <div class="market-project-shell">
      <header class="market-section-heading market-project-heading">
        <p class="kicker">PROJECT CASES</p>
        <h2 id="market-projects-title">项目案例</h2>
        <p>覆盖电力、重点工程、房地产、铁路与综合建设领域，以长期项目实践验证产品与服务能力。</p>
      </header>

      <div class="market-project-featured">
        <Transition name="project-feature" mode="out-in">
          <figure :key="activeFeatured.image" class="market-project-featured-media">
            <img
              :src="activeFeatured.image"
              :alt="activeFeatured.alt"
              loading="lazy"
              decoding="async"
            />
          </figure>
        </Transition>

        <div class="market-project-featured-copy">
          <p class="market-project-featured-meta">{{ activeFeatured.category }} / SELECTED PROJECT</p>
          <Transition name="project-feature" mode="out-in">
            <div :key="activeFeatured.name">
              <h3>{{ activeFeatured.name }}</h3>
              <p>{{ activeFeatured.description }}</p>
              <dl>
                <div>
                  <dt>合作单位</dt>
                  <dd>{{ activeFeatured.partner }}</dd>
                </div>
                <div>
                  <dt>项目领域</dt>
                  <dd>{{ activeFeatured.category }}</dd>
                </div>
              </dl>
            </div>
          </Transition>

          <div class="market-project-featured-tabs" role="tablist" aria-label="重点案例">
            <button
              v-for="(project, index) in featuredProjects"
              :key="project.name"
              type="button"
              role="tab"
              :aria-selected="activeFeaturedIndex === index"
              :class="{ 'is-active': activeFeaturedIndex === index }"
              @click="activeFeaturedIndex = index"
            >
              <span>{{ String(index + 1).padStart(2, '0') }}</span>
              {{ project.name }}
            </button>
          </div>
        </div>
      </div>

    </div>
  </section>

  <section
    ref="archiveRoot"
    id="performance-archive"
    class="market-project-archive section-pad"
    :class="`market-project-archive--${activeGroup.tone}`"
    :style="{ '--archive-accent': activeGroup.color, '--archive-soft': activeGroup.softColor }"
    aria-labelledby="market-project-archive-title"
  >
    <div class="market-project-archive-shell">
        <div class="market-project-archive-header">
          <div>
            <p class="kicker">PERFORMANCE ARCHIVE</p>
            <h2 id="market-project-archive-title">主要业绩档案</h2>
          </div>
          <p><strong>{{ projectTotal }}</strong> 项已收录项目</p>
        </div>

        <div class="market-project-archive-layout">
          <div class="market-project-group-tabs" role="tablist" aria-label="项目分类">
            <button
              v-for="group in projectGroups"
              :key="group.name"
              type="button"
              role="tab"
              :aria-selected="activeGroupName === group.name"
              :class="{ 'is-active': activeGroupName === group.name }"
              :style="{ '--group-color': group.color, '--group-soft': group.softColor }"
              @click="selectProjectGroup(group)"
            >
              <span>{{ group.name }}</span>
              <b>{{ String(group.projects.length).padStart(2, '0') }}</b>
            </button>
          </div>

          <div ref="archivePanel" class="market-project-list-panel">
            <div class="market-project-list-title">
              <strong>{{ activeGroup.name }}</strong>
              <span>{{ String(activeGroup.projects.length).padStart(2, '0') }} PROJECTS</span>
            </div>
            <ol :key="activeGroup.name" class="market-project-list">
              <li v-for="(project, index) in activeGroup.projects" :key="project[0]">
                <span>{{ String(index + 1).padStart(2, '0') }}</span>
                <strong>{{ project[0] }}</strong>
                <small>{{ project[1] }}</small>
              </li>
            </ol>
          </div>
        </div>
    </div>
  </section>
</template>
