import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

const srcRoot = path.resolve(import.meta.dirname, '..')
const appVuePath = path.join(srcRoot, 'App.vue')
const internalPagePath = path.join(srcRoot, 'InternalPage.vue')
const stylePath = path.join(srcRoot, 'style.css')
const dataPath = path.join(srcRoot, 'data', 'siteContent.js')
const productSystemPath = path.join(import.meta.dirname, 'ProductSystem.vue')
const scenariosPath = path.join(import.meta.dirname, 'ApplicationScenarios.vue')

const read = (filePath) => readFileSync(filePath, 'utf8')

describe('task 5 product system and scenario integration', () => {
  it('keeps the scenario and product components available to the current page architecture', () => {
    assert.equal(existsSync(productSystemPath), true)
    assert.equal(existsSync(scenariosPath), true)

    const appSource = read(appVuePath)
    const internalSource = read(internalPagePath)

    assert.match(appSource, /<InternalPage v-if="!isHome" \/>/)
    assert.match(internalSource, /ProductSystem from '\.\/components\/ProductSystem\.vue'/)
    assert.match(internalSource, /<ProductSystem/)
  })

  it('keeps ProductSystem data-driven and free of duplicate UI-library wiring', () => {
    const productSystemSource = read(productSystemPath)

    assert.match(productSystemSource, /applicationScenarios, productCatalog/)
    assert.doesNotMatch(productSystemSource, /naive-ui|element-plus/)
  })

  it('keeps product data in siteContent and product images on local cable asset paths', async () => {
    const dataModule = await import(pathToFileURL(dataPath).href)

    assert.ok(dataModule.applicationScenarios.length >= 5)
    assert.ok(dataModule.productCatalog.length >= 5)

    for (const product of dataModule.productCatalog) {
      assert.match(product.image, /^\/cable-assets\//)
      assert.equal(Array.isArray(product.tags), true)
      assert.equal(Array.isArray(product.featureList), true)
      assert.equal(typeof product.voltage, 'string')
    }
  })

  it('implements the approved scenario layout breakpoints in CSS', () => {
    const styleSource = read(stylePath)

    assert.match(styleSource, /grid-template-columns:\s*repeat\(5,\s*minmax\(0,\s*1fr\)\)/)
    assert.match(styleSource, /@media \(max-width: 900px\)[\s\S]*application-scenarios-grid[\s\S]*repeat\(2,\s*minmax\(0,\s*1fr\)\)/)
    assert.match(styleSource, /@media \(max-width: 700px\)[\s\S]*application-scenarios-grid[\s\S]*grid-template-columns:\s*1fr/)
  })
})
