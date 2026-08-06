import { aboutNavigationItems as aboutAnchors } from './aboutNavigation.js'
import { applicationScenarios } from './siteContent.js'

export const aboutNavigationItems = aboutAnchors.map((item) => ({
  ...item,
  anchor: item.href,
  href: `/about/${item.href}`,
}))

export const productNavigationItems = applicationScenarios.map((scenario) => ({
  label: scenario.title,
  icon: scenario.icon,
  href: `/products/?scenario=${scenario.key}#product-system`,
}))

export const marketNavigationItems = [
  { label: '销售网点', href: '/market/#network' },
  { label: '合作伙伴', href: '/market/#partners' },
  { label: '项目案例', href: '/market/#projects' },
]

export const newsNavigationItems = [
  { label: '新闻中心', href: '/news/#news-center' },
]

export const honorsNavigationItems = [
  { label: '资质及荣誉', href: '/honors/#qualifications' },
  { label: '技术实力', href: '/honors/#technology' },
]

export const contactNavigationItems = [
  { label: '联系我们', href: '/contact/#contact' },
  { label: '公司位置', href: '/contact/#location' },
  { label: '在线留言', href: '/contact/#message' },
]

export const sectionNavigation = {
  about: aboutNavigationItems,
  products: productNavigationItems,
  market: marketNavigationItems,
  news: newsNavigationItems,
  honors: honorsNavigationItems,
  contact: contactNavigationItems,
}

export const footerNavigationGroups = [
  { key: 'about', title: '关于我们', items: sectionNavigation.about },
  { key: 'products', title: '产品中心', items: sectionNavigation.products },
  { key: 'market', title: '市场与服务', items: sectionNavigation.market },
  { key: 'news', title: '新闻资讯', items: sectionNavigation.news },
  { key: 'honors', title: '荣誉资质', items: sectionNavigation.honors },
  { key: 'contact', title: '联系我们', items: sectionNavigation.contact },
]
