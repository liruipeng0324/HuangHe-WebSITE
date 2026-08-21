import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import path from 'node:path'
import viteConfig from '../../vite.config.js'

const componentsRoot = path.resolve(import.meta.dirname)
const srcRoot = path.resolve(componentsRoot, '..')
const frontendRoot = path.resolve(srcRoot, '..')
const themePath = path.join(srcRoot, 'theme.css')
const mainPath = path.join(srcRoot, 'main.js')
const aboutPagePath = path.join(componentsRoot, 'AboutPage.vue')
const productSystemPath = path.join(componentsRoot, 'ProductSystem.vue')
const productionEquipmentPath = path.join(componentsRoot, 'ProductionEquipment.vue')

const read = (filePath) => readFileSync(filePath, 'utf8')

function collectSourceFiles(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const entryPath = path.join(directory, entry.name)
    if (entry.isDirectory()) return collectSourceFiles(entryPath)
    if (!/\.(?:css|vue|js)$/.test(entry.name) || /\.(?:test|spec)\.js$/.test(entry.name)) return []
    return [entryPath]
  })
}

function tokensIn(source, pattern) {
  return new Set([...source.matchAll(pattern)].map((match) => match[1] || match[0]))
}

function transitionValues(source) {
  return [...source.matchAll(/\btransition(?:-[a-z-]+)?\s*:\s*([^;]+)/g)].map((match) => match[1])
}

const layoutProperties = /\b(?:min-|max-)?(?:width|height)|grid-template-(?:columns|rows)|(?:padding|margin)(?:-[a-z-]+)?\b/i

describe('task 3 theme and performance contract', () => {
  it('defines every consumed hh token in the shared light theme', () => {
    const themeSource = read(themePath)
    const themeDefinitions = tokensIn(themeSource, /(--hh-[a-z0-9-]+)\s*:/g)
    const consumedTokens = new Set()

    for (const filePath of collectSourceFiles(srcRoot)) {
      const source = read(filePath).replace(/--hh-[a-z0-9-]+\s*:/g, '')
      for (const token of tokensIn(source, /--hh-[a-z0-9-]+/g)) consumedTokens.add(token)
    }

    const missingTokens = [...consumedTokens].filter((token) => !themeDefinitions.has(token)).sort()

    assert.deepEqual(missingTokens, [], `Every consumed --hh-* token needs a theme.css definition: ${missingTokens.join(', ')}`)
    assert.match(themeSource, /--hh-blue-600:\s*#0a4f8d/i)
    assert.match(themeSource, /--hh-blue-700:\s*var\(--hh-brand-deep\)/)
    assert.match(themeSource, /--hh-ink-600:\s*var\(--hh-text-secondary\)/)
    assert.match(themeSource, /--hh-ink-900:\s*var\(--hh-text-primary\)/)
    assert.match(themeSource, /--hh-page-gutter:\s*clamp\(24px,\s*7vw,\s*120px\)/)
    assert.match(themeSource, /--hh-mobile-header-height:\s*90px/)
  })

  it('configures PrimeVue as intentionally light-only', () => {
    const mainSource = read(mainPath)

    assert.match(mainSource, /intentionally light-only/i)
    assert.match(mainSource, /darkModeSelector:\s*['"]none['"]/
    )
    assert.doesNotMatch(mainSource, /darkModeSelector:\s*['"]system['"]/
    )
  })

  it('keeps ProductSystem and ProductionEquipment transitions off layout properties', () => {
    const productSystemSource = read(productSystemPath)
    const productionEquipmentSource = read(productionEquipmentPath)
    const transitionViolations = [
      ...transitionValues(productSystemSource),
      ...transitionValues(productionEquipmentSource),
    ].filter((value) => layoutProperties.test(value))

    assert.deepEqual(transitionViolations, [], 'Layout properties must not be transitioned in these components')
    assert.match(productSystemSource, /--product-category-shift/)
    assert.match(productSystemSource, /transform:\s*translateX\(var\(--product-category-shift\)\)/)
    assert.match(productionEquipmentSource, /\.production-equipment-dots button::before/)
    assert.match(productionEquipmentSource, /transition:\s*transform\s+180ms/)
    assert.doesNotMatch(productionEquipmentSource, /transition:[^;]*\bwidth\b/)
    assert.match(productionEquipmentSource, /@media\s*\(prefers-reduced-motion:\s*reduce\)/)
  })

  it('keeps audited shell and news interactions off layout properties', () => {
    const styleSource = read(path.join(srcRoot, 'style.css'))
    const auditedTransitions = [
      ...styleSource.matchAll(/\.footer-social-desktop[\s\S]*?transition:\s*([^;]+)/g),
      ...styleSource.matchAll(/\.news-desk-timeline a[\s\S]*?transition:\s*([^;]+)/g),
      ...styleSource.matchAll(/\.internal-page--news \.news-archive-timeline-item[\s\S]*?transition:\s*([^;]+)/g),
    ].map((match) => match[1])

    assert.ok(auditedTransitions.length >= 3)
    assert.doesNotMatch(
      auditedTransitions.join(';'),
      /\b(?:max-height|height|padding|margin|width|top|left|grid-template)\b/i,
    )
    assert.match(
      styleSource,
      /\.news-desk-timeline a:hover\s*\{[^}]*transform:\s*translateX\(4px\)/s,
    )
    assert.match(
      styleSource,
      /\.internal-page--news \.news-archive-timeline-item:hover\s*\{[^}]*transform:\s*translateX\(6px\)/s,
    )
  })

  it('renders equipment headings without the removed description paragraphs', () => {
    const aboutPageSource = read(aboutPagePath)
    const productionEquipmentSource = read(productionEquipmentPath)
    const equipmentSources = `${aboutPageSource}\n${productionEquipmentSource}`

    assert.equal(
      equipmentSources.includes('从导体加工到成缆装配，设备阵列记录黄鹤线缆稳定、连续的制造能力。'),
      false,
    )
    assert.equal(
      equipmentSources.includes('从局放、耐压到材料性能测试，检测设备为每一段电缆建立可追溯的质量依据。'),
      false,
    )
    assert.doesNotMatch(
      productionEquipmentSource,
      /<header class="production-equipment-heading"[\s\S]*?<p>/,
      '设备标题区不应保留说明段落节点',
    )
    assert.match(productionEquipmentSource, /default:\s*'生产设备'/)
    assert.match(aboutPageSource, /title="检测设备"/)
  })

  it('retains reduced-motion protection and splits the warned vendor payload', () => {
    const themeSource = read(themePath)
    const output = viteConfig.build.rolldownOptions?.output ?? {}
    const manualChunks = output.manualChunks

    assert.match(themeSource, /@media\s*\(prefers-reduced-motion:\s*reduce\)/)
    assert.equal(typeof manualChunks, 'function')
    assert.equal(manualChunks('E:/repo/frontend/node_modules/vue/index.mjs'), 'vendor-vue')
    assert.equal(manualChunks('E:/repo/frontend/node_modules/primevue/config/index.mjs'), 'vendor-primevue')
    assert.equal(manualChunks('E:/repo/frontend/node_modules/gsap/index.js'), 'vendor-gsap')
    assert.equal(manualChunks('E:/repo/frontend/src/App.vue'), null)
  })
})
