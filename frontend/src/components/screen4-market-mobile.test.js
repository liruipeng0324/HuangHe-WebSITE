import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import path from 'node:path'

const srcRoot = path.resolve(import.meta.dirname, '..')
const componentSource = readFileSync(path.join(import.meta.dirname, 'MarketNetwork.vue'), 'utf8')
const styleSource = readFileSync(path.join(srcRoot, 'style.css'), 'utf8')
const mobileMarker = '/* Mobile site redesign: reference-informed, native-scroll, phone-first. */'
const mobileStyle = styleSource.slice(styleSource.indexOf(mobileMarker))

describe('screen 4 mobile market network', () => {
  it('removes the deprecated homepage fact block while keeping the actions', () => {
    assert.doesNotMatch(componentSource, /class="market-facts"/)
    assert.doesNotMatch(componentSource, /公司立足湖北|驻外办事处 30 余家|产品销售网络遍布全国|出口马来西亚、新加坡、越南等国家/)
    assert.match(componentSource, /class="market-primary-action"/)
    assert.match(componentSource, /class="market-secondary-action"/)
  })

  it('keeps the approved map and mobile overflow safeguards', () => {
    assert.match(componentSource, /标准地图审图号：GS\(2023\)2762号/)
    assert.match(componentSource, /if \(prefersReducedMotion\(\)\)/)
    assert.match(styleSource, /@media \(prefers-reduced-motion:\s*reduce\)/)
    assert.match(mobileStyle, /html,[\s\S]*body\s*\{[\s\S]*overflow-x:\s*clip/)
    assert.match(styleSource, /@media \(min-width:\s*1101px\)[\s\S]*\.home-main\s*>\s*\.market-network\s+\.market-map-panel\s*\{[^}]*transform:\s*scale\(1\.02\)/)
  })

})
