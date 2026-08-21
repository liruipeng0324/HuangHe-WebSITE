import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'

const srcRoot = path.resolve(import.meta.dirname, '..')
const componentPath = path.join(import.meta.dirname, 'MarketNetwork.vue')
const appSource = readFileSync(path.join(srcRoot, 'App.vue'), 'utf8')
const styleSource = readFileSync(path.join(srcRoot, 'style.css'), 'utf8')
const componentSource = existsSync(componentPath) ? readFileSync(componentPath, 'utf8') : ''

describe('screen 4 market network', () => {
  it('replaces the homepage scenario grid with a dedicated market network', () => {
    assert.ok(existsSync(componentPath), 'MarketNetwork.vue must exist')
    assert.match(appSource, /import MarketNetwork from '\.\/components\/MarketNetwork\.vue'/)
    assert.match(appSource, /'market-network': MarketNetwork/)
    assert.match(appSource, /@open-inquiry="inquiryOpen = true"/)
    assert.doesNotMatch(appSource, /<ApplicationScenarios \/>/)
  })

  it('contains the approved market content and conversion actions', () => {
    assert.match(componentSource, /MARKET NETWORK/)
    assert.match(componentSource, /立足湖北，服务全国/)
    assert.match(componentSource, /连接海外市场/)
    assert.doesNotMatch(componentSource, /class="market-facts"/)
    assert.doesNotMatch(componentSource, /公司立足湖北|驻外办事处 30 余家|产品销售网络遍布全国|出口马来西亚、新加坡、越南等国家/)
    assert.match(componentSource, /武汉总部/)
    assert.match(componentSource, /马来西亚/)
    assert.match(componentSource, /新加坡/)
    assert.match(componentSource, /越南/)
    assert.match(componentSource, /招商合作/)
    assert.match(componentSource, /emit\('open-inquiry'\)/)
  })

  it('uses the approved asymmetric and responsive layout', () => {
    assert.match(styleSource, /\.market-network-layout\s*\{[^}]*grid-template-columns:\s*minmax\(470px,\s*1\.08fr\)\s+minmax\(430px,\s*1fr\)/s)
    assert.match(styleSource, /\.market-facts\s*\{[^}]*grid-template-columns:\s*repeat\(2,\s*minmax\(0,\s*1fr\)\)/s)
    assert.match(styleSource, /@media\s*\(max-width:\s*900px\)[\s\S]*\.market-network-layout\s*\{[^}]*grid-template-columns:\s*1fr/s)
    assert.match(styleSource, /@media\s*\(max-width:\s*1100px\)[\s\S]*\.market-network-layout\s*\{[^}]*grid-template-columns:\s*1fr/s)
    assert.match(styleSource, /@media\s*\(min-width:\s*1101px\)[\s\S]*\.market-network--active \.market-map-panel/s)
    assert.match(styleSource, /@media\s*\(max-width:\s*700px\)[\s\S]*\.market-facts\s*\{[^}]*grid-template-columns:\s*1fr/s)
  })

  it('replays the restrained entrance sequence whenever screen 4 re-enters view', () => {
    assert.match(componentSource, /new IntersectionObserver/)
    assert.match(componentSource, /entryTimeline\?\.restart\(\)/)
    assert.match(componentSource, /entryTimeline\?\.pause\(0\)/)
    assert.match(componentSource, /gsap\.timeline\(\{ paused:\s*true/)
    assert.match(componentSource, /\.market-network-heading/)
    assert.doesNotMatch(componentSource, /fromTo\('\.market-map-sheet'/)
    assert.match(componentSource, /\.market-node--hq/)
    assert.match(componentSource, /\.market-node--domestic/)
    assert.match(componentSource, /\.market-node--overseas/)
    assert.doesNotMatch(componentSource, /\.market-route-overseas'[\s\S]*duration: 0\.4/)
    assert.match(componentSource, /\.market-fact/)
    assert.match(componentSource, /\.market-actions/)
    assert.match(componentSource, /if \(prefersReducedMotion\(\)\)\s*\{[\s\S]*isActive\.value = true/)
    assert.match(componentSource, /market-map-image/)
    assert.match(componentSource, /image\.decode\(\)/)
    assert.match(componentSource, /mapReady/)
    assert.match(componentSource, /lastIntersectionState/)
    assert.match(componentSource, /duration: 0\.32/)
    assert.match(componentSource, /duration: 0\.24/)
    assert.match(componentSource, /duration: 0\.25/)
    assert.match(componentSource, /onBeforeUnmount\(\(\) => \{[\s\S]*ctx\?\.revert\(\)[\s\S]*observer\?\.disconnect\(\)/)
  })

  it('expands the map and draws routes when the screen enters view', () => {
    assert.match(componentSource, /const isActive = ref\(false\)/)
    assert.match(componentSource, /isActive\.value = true[\s\S]*entryTimeline\?\.restart\(\)/)
    assert.match(componentSource, /isActive\.value = false[\s\S]*entryTimeline\?\.pause\(0\)/)
    assert.match(componentSource, /'market-network--active': isActive/)
    assert.match(styleSource, /\.market-routes \.market-route-overseas\s*\{[^}]*opacity:\s*0/s)
    assert.match(styleSource, /\.home-main\s*>\s*\.market-network\s+\.market-map-panel\s*\{[^}]*transform:\s*scale\(1\.02\)/s)
    assert.match(styleSource, /\.market-network--active \.market-route-overseas\s*\{[^}]*opacity:\s*1[^}]*animation:\s*market-route-draw/s)
    assert.match(styleSource, /@keyframes market-route-draw[\s\S]*stroke-dashoffset/s)
    assert.match(styleSource, /\.market-network--active \.market-route-node--overseas/)
    assert.doesNotMatch(styleSource, /\.market-map-panel:hover/)
  })

  it('adds domestic market nodes with blue entry routes', () => {
    for (const city of ['成都', '广州', '北京', '上海', '济南', '福州', '西安', '呼和浩特', '沈阳', '昆明', '南宁', '西宁', '兰州', '南昌', '长沙']) assert.match(componentSource, new RegExp(city))
    assert.match(componentSource, /market-route-domestic/)
    assert.match(styleSource, /\.market-routes \.market-route-domestic\s*\{[^}]*opacity:\s*0/s)
    assert.match(styleSource, /\.market-network--active \.market-route-domestic\s*\{[^}]*animation:\s*market-route-draw/s)
  })
})
