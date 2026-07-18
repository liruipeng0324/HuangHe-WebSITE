import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import path from 'node:path'

const srcRoot = path.resolve(import.meta.dirname, '..')
const internalPagePath = path.join(srcRoot, 'InternalPage.vue')
const stylePath = path.join(srcRoot, 'style.css')
const contactStylePath = path.join(srcRoot, 'contact.css')

const read = (filePath) => readFileSync(filePath, 'utf8')

describe('task 6 internal page rebuild', () => {
  it('uses a unified internal hero with breadcrumb, bilingual heading, and local imagery', () => {
    const internalSource = read(internalPagePath)

    assert.match(internalSource, /internal-breadcrumb/)
    assert.match(internalSource, /page\.englishTitle/)
    assert.match(internalSource, /heroMeta/)
    assert.doesNotMatch(internalSource, /unsplash|hh1x\.com/)
  })

  it('reuses ProductSystem and ApplicationScenarios without maintaining a duplicate product card grid', () => {
    const internalSource = read(internalPagePath)

    assert.match(internalSource, /<ProductSystem/)
    assert.match(internalSource, /<ApplicationScenarios/)
    assert.match(internalSource, /v-if="key !== 'products'"/)
  })

  it('builds the contact page as a responsive three-column layout with contact methods, inline form, and brand map panel', () => {
    const internalSource = read(internalPagePath)
    const styleSource = read(stylePath)
    const contactStyleSource = read(contactStylePath)

    assert.match(internalSource, /contact-three-column/)
    assert.match(internalSource, /contact-form-card/)
    assert.match(internalSource, /contact-brand-panel/)
    assert.match(styleSource, /contact-three-column/)
    assert.match(contactStyleSource, /grid-template-columns:\s*repeat\(3,\s*minmax\(0,\s*1fr\)\)/)
    assert.match(contactStyleSource, /@media\s*\(max-width:\s*900px\)[\s\S]*contact-three-column[\s\S]*grid-template-columns:\s*1fr/)
  })
})
