import { applicationScenarioPresentation } from './applicationScenarios.js'

const cableAssetPath = (fileName) => `/cable-assets/${fileName}`

export const productCatalog = [
  {
    key: '10kv-power-cable',
    title: '10KV电力电缆',
    voltage: '6/10kV',
    image: cableAssetPath('products/10KV三芯电力电缆.jpg?v=20260811-5'),
    tags: ['交联聚乙烯绝缘', '输配电主干', '工程常备'],
    scenarioKeys: ['power-transmission-projects'],
    featureList: ['适配区域配电、变配电工程主回路', '兼顾稳定载流与现场敷设效率', '适用于常规城市电网与厂区项目'],
  },
  {
    key: '35kv-power-cable',
    title: '35KV电力电缆',
    voltage: '26/35kV',
    image: cableAssetPath('products/35KV电力电缆.jpg?v=20260810-3'),
    tags: ['中压输电', '主干线路', '稳定供电'],
    scenarioKeys: ['power-transmission-projects'],
    featureList: ['面向中压输电与变电配套场景', '强化长期运行稳定性与绝缘可靠性', '适合高要求主干电力工程项目'],
  },
  {
    key: 'low-voltage-power-cable',
    title: '低压电力电缆',
    voltage: '0.6/1kV',
    image: cableAssetPath('products/低压电力电缆.jpg?v=20260810-3'),
    tags: ['低压配电', '建筑机电', '工业动力'],
    scenarioKeys: ['power-transmission-projects', 'building-distribution', 'industrial-control'],
    featureList: ['覆盖建筑配电与工业动力支路', '便于末端供电系统标准化选型', '适用于多类室内外敷设条件'],
  },
  {
    key: 'control-cable',
    title: '控制电缆',
    voltage: '450/750V',
    image: cableAssetPath('products/控制电缆.png?v=20260810-3'),
    tags: ['控制回路', '信号传输', '自动化配套'],
    scenarioKeys: ['industrial-control'],
    featureList: ['面向生产线与控制柜内部连接', '兼顾信号稳定与安装组织效率', '适配自动化设备与工业控制系统'],
  },
  {
    key: 'overhead-insulated-conductor',
    title: '架空绝缘导线',
    voltage: '10kV 及以下',
    image: cableAssetPath('products/架空绝缘导线.jpg?v=20260810-3'),
    tags: ['架空线路', '户外耐候', '配网延伸'],
    scenarioKeys: ['overhead-transmission'],
    featureList: ['适合城乡配网与架空线路改造', '兼顾机械强度与户外运行可靠性', '便于线路延展与维护管理'],
  },
  {
    key: 'aluminum-stranded-conductor',
    title: '钢芯铝绞线',
    voltage: '线路导体',
    image: cableAssetPath('products/钢芯铝绞线.jpg?v=20260810-3'),
    tags: ['长距离输电', '高强度', '架空导体'],
    scenarioKeys: ['overhead-transmission'],
    featureList: ['适用于长距离架空输电线路', '兼顾导电性能与抗拉强度', '适合复杂外部环境持续运行'],
  },
  {
    key: 'mineral-insulated-cable',
    title: '矿物绝缘电缆',
    voltage: '0.6/1kV',
    image: cableAssetPath('products/矿物绝缘电缆.png?v=20260810-3'),
    tags: ['耐火型', '消防回路', '特种用电'],
    scenarioKeys: ['fire-special-use'],
    featureList: ['服务消防、应急照明与关键回路', '强调耐火、耐高温与运行连续性', '适用于高安全等级建筑与设施'],
  },
  {
    key: 'building-wire',
    title: '布电线',
    voltage: '450/750V',
    image: cableAssetPath('products/布电线.png?v=20260810-3'),
    tags: ['末端布线', '建筑配电', '安装灵活'],
    scenarioKeys: ['building-distribution', 'fire-special-use'],
    featureList: ['覆盖建筑内部末端布线需求', '适配住宅、公共建筑与配套改造', '兼顾安装便利与日常维护效率'],
  },
  {
    key: 'branch-cable',
    title: '预分支电缆',
    voltage: '0.6/1kV',
    image: cableAssetPath('products/预分支电缆.jpg?v=20260810-3'),
    tags: ['竖向供电', '高层建筑', '成套交付'],
    scenarioKeys: ['building-distribution'],
    featureList: ['适用于高层建筑竖向配电系统', '减少现场分支制作工作量', '提升安装效率与交付一致性'],
  },
  {
    key: 'photovoltaic-cable',
    title: '光伏电缆',
    voltage: '光伏系统专用',
    image: cableAssetPath('products/光伏电缆PV1-F.png?v=20260810-3'),
    tags: ['新能源应用', '直流侧连接', '耐候运行'],
    scenarioKeys: ['new-energy-application'],
    featureList: ['适用于光伏组件与逆变器之间的直流连接', '兼顾户外耐候、耐紫外与长期运行稳定性'],
  },
]

export const applicationScenarios = [
  {
    key: 'power-transmission-projects',
    title: '输配电工程',
    englishTitle: 'Power Transmission Projects',
    description: '面向输电线路、变配电工程与区域电网建设，强调主干供电的稳定连接。',
    icon: '⚡',
    accentLabel: '主干供电',
    image: applicationScenarioPresentation['power-transmission-projects'].image,
    relatedProductKeys: ['10kv-power-cable', '35kv-power-cable', 'low-voltage-power-cable'],
  },
  {
    key: 'building-distribution',
    title: '建筑配电',
    englishTitle: 'Building Distribution',
    description: '覆盖建筑内部配电、末端布线与竖向供电，兼顾安全、效率与可维护性。',
    icon: '🏢',
    accentLabel: '楼宇系统',
    image: applicationScenarioPresentation['building-distribution'].image,
    relatedProductKeys: ['low-voltage-power-cable', 'building-wire', 'branch-cable'],
  },
  {
    key: 'industrial-control',
    title: '工业控制',
    englishTitle: 'Industrial Control',
    description: '服务自动化设备、控制柜与产线系统，确保信号与动力传输连续可靠。',
    icon: '🛠',
    accentLabel: '自动化场景',
    image: applicationScenarioPresentation['industrial-control'].image,
    relatedProductKeys: ['low-voltage-power-cable', 'control-cable'],
  },
  {
    key: 'overhead-transmission',
    title: '架空输电',
    englishTitle: 'Overhead Transmission',
    description: '面向架空线路与远距离输送场景，兼顾机械强度、耐候性与持续运行能力。',
    icon: '🗼',
    accentLabel: '户外线路',
    image: applicationScenarioPresentation['overhead-transmission'].image,
    relatedProductKeys: ['overhead-insulated-conductor', 'aluminum-stranded-conductor'],
  },
  {
    key: 'fire-special-use',
    title: '消防与特种用电',
    englishTitle: 'Fire & Special Use',
    description: '满足耐火、应急供电与特种工况下的稳定运行要求，突出关键回路安全保障。',
    icon: '🛡',
    accentLabel: '关键回路',
    image: applicationScenarioPresentation['fire-special-use'].image,
    relatedProductKeys: ['mineral-insulated-cable', 'building-wire'],
  },
  {
    key: 'new-energy-application',
    title: '新能源应用',
    englishTitle: 'New Energy Application',
    description: '面向光伏发电与新能源系统连接，兼顾户外耐候、直流传输与长期运行稳定性。',
    icon: '☀',
    accentLabel: '新能源系统',
    image: applicationScenarioPresentation['new-energy-application'].image,
    relatedProductKeys: ['photovoltaic-cable'],
  },
]

export const productCategories = [
  {
    key: 'power',
    title: '35kV及以下塑料绝缘电力电缆',
    label: '电力电缆',
    note: '主干供电',
    productKeys: ['10kv-power-cable', '35kv-power-cable', 'low-voltage-power-cable'],
  },
  {
    key: 'building',
    title: '建筑配电与末端布线',
    label: '建筑配电',
    note: '楼宇系统',
    productKeys: ['low-voltage-power-cable', 'building-wire', 'branch-cable'],
  },
  {
    key: 'control',
    title: '工业控制与自动化连接',
    label: '工业控制',
    note: '自动化场景',
    productKeys: ['control-cable', 'low-voltage-power-cable'],
  },
  {
    key: 'overhead',
    title: '10kV及1KV架空导线',
    label: '架空导线',
    note: '户外线路',
    productKeys: ['overhead-insulated-conductor', 'aluminum-stranded-conductor'],
  },
  {
    key: 'mineral',
    title: '矿物质绝缘电缆',
    label: '矿物绝缘',
    note: '耐火与特种',
    productKeys: ['mineral-insulated-cable'],
  },
  {
    key: 'pv',
    title: '光伏电缆',
    label: '光伏电缆',
    note: '新能源应用',
    productKeys: ['photovoltaic-cable'],
  },
]

export const rootNavigation = [
  { label: '首页', href: '/', key: 'home' },
  { label: '关于我们', href: '/about/', key: 'about' },
  { label: '产品中心', href: '/products/', key: 'products' },
  { label: '市场与服务', href: '/market/', key: 'market' },
  { label: '新闻资讯', href: '/news/', key: 'news' },
  { label: '荣誉资质', href: '/honors/', key: 'honors' },
  { label: '联系我们', href: '/contact/', key: 'contact' },
]

export const newsItems = [
  {
    id: 1,
    date: '2026-07-01',
    tag: '行业观察',
    title: '电线电缆产品选型与检测要点',
    summary: '围绕电压等级、使用环境和质量要求，整理采购与工程选型关注点。',
    image: '/cable-assets/power-grid.jpg',
    content: '围绕电压等级、使用环境和质量要求，整理采购与工程选型关注点。\n\n选型时应先确认使用场景、敷设条件与持续运行要求，再结合产品规格和检测资料进行比对。',
    author: '',
    publishedAt: '2026-07-01T00:00:00+08:00',
    isFeatured: false,
  },
]

export const honorItems = [
  {
    title: '质量管理',
    description: '以原材料、生产过程和成品检测为核心的质量管理能力。',
  },
]

export const honors = honorItems

export const companyProfile = {
  name: '武汉市黄鹤电线电缆一厂有限公司',
  englishName: 'Wuhan Huanghe Cable Factory Co., Ltd.',
  intro: '专注电线电缆制造，服务输配电、建筑配电、工业控制与特种用电场景。',
  address: '武汉市东西湖区将军四路 22 号',
  hotline: '027-85858233',
  email: '1084697549@qq.com',
  highlights: ['电力电缆制造', '工程项目支持', '产品选型咨询'],
}

export const pageSections = {
  about: {},
  market: {},
  contact: {},
}

export const defaultSiteContent = {
  companyProfile,
  productCatalog,
  applicationScenarios,
  productCategories,
  honors,
  pageSections,
}

export default {
  productCatalog,
  applicationScenarios,
  productCategories,
  rootNavigation,
  newsItems,
  honorItems,
  honors,
  companyProfile,
  pageSections,
  defaultSiteContent,
}
