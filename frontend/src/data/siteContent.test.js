import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { applicationScenarios, companyProfile, honorItems, newsItems, partners, productCatalog, rootNavigation } from './siteContent.js'

const productKeys = ['10kv-power-cable', '35kv-power-cable', 'low-voltage-power-cable', 'control-cable', 'overhead-insulated-conductor', 'aluminum-stranded-conductor', 'mineral-insulated-cable', 'building-wire', 'branch-cable', 'photovoltaic-cable']
const productTitles = ['10KV电力电缆', '35KV电力电缆', '低压电力电缆', '控制电缆', '架空绝缘导线', '钢芯铝绞线', '矿物绝缘电缆', '布电线', '预分支电缆', '光伏电缆']
const scenarioKeys = ['power-transmission-projects', 'building-distribution', 'industrial-control', 'overhead-transmission', 'fire-special-use', 'new-energy-application']
const scenarioTitles = ['输配电工程', '建筑配电', '工业控制', '架空输电', '消防与特种用电', '新能源应用']
const rootPaths = [{ href: '/', key: 'home' }, { href: '/about/', key: 'about' }, { href: '/products/', key: 'products' }, { href: '/market/', key: 'market' }, { href: '/news/', key: 'news' }, { href: '/honors/', key: 'honors' }, { href: '/contact/', key: 'contact' }]

describe('site content data', () => {
  it('defines the exact product catalog and local asset paths', () => {
    assert.deepEqual(productCatalog.map(({ key }) => key), productKeys)
    assert.deepEqual(productCatalog.map(({ title }) => title), productTitles)
    for (const product of productCatalog) {
      assert.ok(product.image.startsWith('/cable-assets/'))
      assert.ok(product.scenarioKeys.every((key) => scenarioKeys.includes(key)))
    }
  })

  it('keeps the 10KV product voltage consistent across its card and detail copy', () => {
    const product = productCatalog.find(({ key }) => key === '10kv-power-cable')

    assert.equal(product.voltage, '8.7/15kV')
    assert.match(product.specification, /额定电压 8\.7\/15kV/)
  })

  it('defines exactly six scenarios with valid product references', () => {
    assert.deepEqual(applicationScenarios.map(({ key }) => key), scenarioKeys)
    assert.deepEqual(applicationScenarios.map(({ title }) => title), scenarioTitles)
    for (const scenario of applicationScenarios) {
      assert.ok(scenario.description)
      assert.ok(scenario.icon)
      assert.ok(scenario.relatedProductKeys.length > 0)
      assert.ok(scenario.relatedProductKeys.every((key) => productKeys.includes(key)))
    }
  })

  it('defines the exact independent root navigation paths', () => {
    assert.deepEqual(rootNavigation.map(({ href, key }) => ({ href, key })), rootPaths)
    assert.equal(rootNavigation.find((item) => item.key === 'market').label, '市场与服务')
  })

  it('exposes replaceable content without unverified numeric claims', () => {
    assert.ok(newsItems.length > 0 && honorItems.length > 0)
    assert.ok(companyProfile.name && companyProfile.englishName && companyProfile.intro)
    assert.equal(companyProfile.email, '1084697549@qq.com')
    assert.ok(Array.isArray(companyProfile.highlights) && companyProfile.highlights.length > 0)
    assert.equal(Object.hasOwn(companyProfile, 'foundedYear'), false)
    assert.equal(Object.hasOwn(companyProfile, 'stats'), false)
  })

  it('defines the fourteen local partner assets for offline rendering', () => {
    assert.deepEqual(partners.map(({ key }) => key), [
      'baowu',
      'state-grid',
      'national-energy',
      'powerchina',
      'china-unicom',
      'energy-china',
      'petrochina',
      'wuhan-railway',
      'shanhe-group',
      'jieneng-electric',
      'vanke',
      'worldwide',
      'cccc-third-construction',
      'baosteel',
    ])
    assert.ok(partners.every(({ name, image }) => name && image.startsWith('/cable-assets/partners/')))
  })
})
