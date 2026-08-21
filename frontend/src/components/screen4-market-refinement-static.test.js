import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import path from 'node:path'

const srcRoot = path.resolve(import.meta.dirname, '..')
const componentSource = readFileSync(path.join(import.meta.dirname, 'MarketNetwork.vue'), 'utf8')
const styleSource = readFileSync(path.join(srcRoot, 'style.css'), 'utf8')
const packageSource = readFileSync(path.resolve(srcRoot, '..', 'package.json'), 'utf8')

describe('screen 4 visual refinement', () => {
  it('uses a two-line market statement and an Asia-focused map layer', () => {
    assert.match(componentSource, /<span>立足湖北，服务全国<\/span>/)
    assert.match(componentSource, /<span>连接海外市场<\/span>/)
    assert.match(componentSource, /market-world-map/)
    assert.match(componentSource, /market-asia-focus/)
    assert.match(componentSource, /market-node-label/)
  })

  it('places verified locations inside their actual map regions', () => {
    assert.match(componentSource, /name: '武汉总部', lat: 30\.53, lon: 114\.36, x: '69\.44%', y: '46\.16%'/)
    assert.match(componentSource, /name: '西宁', lat: 36\.62, lon: 101\.78, x: '48\.8%', y: '35\.4%'/)
    assert.match(componentSource, /M69\.44 46\.16/)
  })

  it('anchors route coordinates to the node dot center rather than the label width', () => {
    assert.match(styleSource, /\.market-node\s*\{[^}]*transform:\s*translateY\(-50%\)/s)
    assert.match(styleSource, /\.market-node i\s*\{[^}]*transform:\s*translateX\(-50%\)/s)
  })

  it('uses the approved standard map without recoloring or cropping it', () => {
    assert.match(componentSource, /china-standard-map-gs2023-2762-optimized\.jpg/)
    assert.match(componentSource, /GS\(2023\)2762号/)
    assert.match(styleSource, /\.market-map-sheet\s*\{[^}]*aspect-ratio:\s*6849\s*\/\s*8073/s)
    assert.doesNotMatch(styleSource, /\.market-map-image\s*\{[^}]*(?:filter|clip-path|object-fit:\s*cover)/s)
  })

  it('uses the approved exhibition layout with restrained business overlays', () => {
    assert.doesNotMatch(componentSource, /Q70\.8 38 70\.67/)
    assert.match(componentSource, /market-network-heading[\s\S]*market-route-console[\s\S]*market-route-flow[\s\S]*market-actions/)
    assert.match(styleSource, /\.market-map-sheet\s*\{[^}]*border:\s*1px solid[^}]*box-shadow:/s)
    assert.match(styleSource, /\.market-node--hq b\s*\{[^}]*position:\s*absolute/s)
    assert.match(styleSource, /\.market-node--overseas b\s*\{[^}]*border:\s*1px solid/s)
  })

  it('uses restrained desktop proportions and a border-light fact matrix', () => {
    assert.match(styleSource, /\.market-network\s*\{[^}]*padding:\s*88px clamp\(24px,\s*5vw,\s*92px\) 30px/s)
    assert.match(styleSource, /\.market-network-layout\s*\{[^}]*grid-template-columns:\s*minmax\(470px,\s*1\.08fr\)\s+minmax\(430px,\s*1fr\)/s)
    assert.match(styleSource, /\.market-network-layout\s*\{[^}]*gap:\s*clamp\(48px,\s*4\.5vw,\s*64px\)/s)
    assert.match(styleSource, /\.market-map-canvas\s*\{[^}]*height:\s*min\(72vh,\s*560px\)[^}]*justify-content:\s*center/s)
    assert.match(styleSource, /\.market-network-heading h2\s*\{[^}]*color:\s*var\(--hh-blue-500\)[^}]*font-size:\s*clamp\(36px,\s*2\.4vw,\s*46px\)/s)
    assert.match(styleSource, /\.market-fact strong\s*\{[^}]*color:\s*var\(--hh-text-primary\)/s)
    assert.match(styleSource, /\.market-map-approval\s*\{[^}]*text-align:\s*center/s)
    assert.match(
      styleSource,
      /\.home-main\s*>\s*\.market-network\s+\.market-map-approval\s*\{[^}]*width:\s*fit-content[^}]*margin:\s*8px auto 0[^}]*text-align:\s*center/s,
    )
    assert.match(styleSource, /\.market-facts\s*\{[^}]*border-top:/s)
    assert.doesNotMatch(styleSource, /\.market-facts\s*\{[^}]*border-left:/s)
    assert.doesNotMatch(styleSource, /\.market-fact\s*\{[^}]*background:/s)
  })

  it('keeps both actions readable and complete in the viewport', () => {
    assert.match(styleSource, /\.market-primary-action\s*\{[^}]*color:\s*#fff[^}]*background:\s*var\(--hh-blue-500\)/s)
    assert.match(styleSource, /\.market-secondary-action\s*\{[^}]*color:\s*var\(--hh-text-primary\)[^}]*border:/s)
    assert.match(
      styleSource,
      /@media\s*\(min-width:\s*701px\)[\s\S]*?\.home-main\s*>\s*\.market-network\s+\.market-actions\s*\{[^}]*grid-template-columns:\s*repeat\(2,\s*minmax\(0,\s*1fr\)\)/s,
    )
    assert.match(styleSource, /\.market-network-layout\s*\{[^}]*transform:\s*translateY\(-10px\)/s)
  })

  it('centers the map at rest and keeps its homepage desktop scale restrained', () => {
    assert.match(styleSource, /\.market-map-panel\s*\{[^}]*transform-origin:\s*center center[^}]*transition:\s*transform 420ms cubic-bezier\(0\.16,\s*1,\s*0\.3,\s*1\)/s)
    assert.match(styleSource, /\.market-map-canvas\s*\{[^}]*justify-content:\s*center/s)
    assert.match(styleSource, /@media\s*\(min-width:\s*1101px\)[\s\S]*\.home-main\s*>\s*\.market-network\s+\.market-map-panel\s*\{[^}]*transform:\s*scale\(1\.02\)/s)
  })

  it('keeps the standard-map approval number visible below the scaled map', () => {
    assert.match(
      styleSource,
      /@media\s*\(min-width:\s*1101px\)[\s\S]*?\.home-main\s*>\s*\.market-network\s+\.market-network-shell\s*\{[^}]*padding-bottom:\s*clamp\(44px,\s*4vw,\s*60px\)/s,
    )
    assert.match(
      styleSource,
      /\.home-main\s*>\s*\.market-network\s+\.market-map-approval\s*\{[^}]*position:\s*relative[^}]*z-index:\s*2/s,
    )
  })

  it('turns the right side into an interactive market route console', () => {
    assert.match(componentSource, /market-route-console/)
    assert.match(componentSource, /武汉总部[\s\S]*国内网络[\s\S]*东南亚市场/)
    assert.match(componentSource, /market-route-flow-node--overseas/)
    assert.match(styleSource, /\.market-network--active \.market-route-node--overseas/)
    assert.match(styleSource, /\.market-network--active \.market-route-node--overseas[\s\S]*color:\s*var\(--hh-blue-500\)/s)
  })

  it('uses the open-source PrimeVue line without a license banner', () => {
    assert.match(packageSource, /"primevue":\s*"\^4\.5\.4"/)
  })
})
