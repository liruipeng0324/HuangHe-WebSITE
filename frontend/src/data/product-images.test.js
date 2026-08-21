import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { productCatalog } from './siteContent.js'

const frontendRoot = path.resolve(import.meta.dirname, '..', '..')
const productsRoot = path.join(frontendRoot, 'public', 'cable-assets', 'products')
const homeProductGridPath = path.join(import.meta.dirname, '..', 'components', 'HomeProductGrid.vue')
const siteContentPath = path.join(import.meta.dirname, 'siteContent.js')

const productImageMap = {
  '10kv-power-cable': '/cable-assets/products/10KV三芯电力电缆.jpg?v=20260811-5',
  '35kv-power-cable': '/cable-assets/products/35KV电力电缆.jpg?v=20260810-3',
  'low-voltage-power-cable': '/cable-assets/products/低压电力电缆.jpg?v=20260810-3',
  'control-cable': '/cable-assets/products/控制电缆.png?v=20260810-3',
  'overhead-insulated-conductor': '/cable-assets/products/架空绝缘导线.jpg?v=20260810-3',
  'aluminum-stranded-conductor': '/cable-assets/products/钢芯铝绞线.jpg?v=20260810-3',
  'mineral-insulated-cable': '/cable-assets/products/矿物绝缘电缆.png?v=20260810-3',
  'building-wire': '/cable-assets/products/布电线.png?v=20260810-3',
  'branch-cable': '/cable-assets/products/预分支电缆.jpg?v=20260810-3',
  'photovoltaic-cable': '/cable-assets/products/光伏电缆PV1-F.png?v=20260810-3',
}

const suppliedProductImages = [
  '10KV三芯电力电缆.jpg',
  '10KV单芯电力电缆.jpg',
  '35KV电力电缆.jpg',
  '低压电力电缆.jpg',
  '光伏电缆PV1-F.png',
  '布电线.png',
  '控制电缆.png',
  '架空绝缘导线.jpg',
  '矿物绝缘电缆.png',
  '钢芯铝绞线.jpg',
  '预分支电缆.jpg',
]

const homeProductImages = [
  '35KV电力电缆.jpg?v=20260810-3',
  '矿物绝缘电缆.png?v=20260810-3',
  '光伏电缆PV1-F.png?v=20260810-3',
  '控制电缆.png?v=20260810-3',
  '低压电力电缆.jpg?v=20260810-3',
  '架空绝缘导线.jpg?v=20260810-3',
  '钢芯铝绞线.jpg?v=20260810-3',
  '预分支电缆.jpg?v=20260810-3',
]

describe('product image mapping', () => {
  it('maps every existing product key to a supplied local image', () => {
    assert.deepEqual(
      Object.fromEntries(productCatalog.map(({ key, image }) => [key, image])),
      productImageMap,
    )
    assert.deepEqual(
      productCatalog.map(({ key }) => key),
      Object.keys(productImageMap),
    )
  })

  it('publishes every supplied image with an accessible Vite asset path', () => {
    for (const fileName of suppliedProductImages) {
      assert.equal(existsSync(path.join(productsRoot, fileName)), true, fileName)
    }
  })

  it('uses the refreshed images in the homepage product cards', () => {
    const source = readFileSync(siteContentPath, 'utf8')
    const homeProductSource = readFileSync(homeProductGridPath, 'utf8')

    assert.match(homeProductSource, /image:\s*product\.image/)
    for (const fileName of homeProductImages) {
      assert.match(source, new RegExp(fileName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')))
    }
  })
})
