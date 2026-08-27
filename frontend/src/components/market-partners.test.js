import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import path from 'node:path'

const srcRoot = path.resolve(import.meta.dirname, '..')
const componentSource = readFileSync(path.join(srcRoot, 'components', 'MarketPartners.vue'), 'utf8')
const styleSource = readFileSync(path.join(srcRoot, 'style.css'), 'utf8')

describe('market partners discrete layout', () => {
  it('renders CMS partners as independent accessible modules', () => {
    assert.match(componentSource, /useSiteContent/)
    assert.match(componentSource, /v-for="partner in partners"/)
    assert.match(componentSource, /market-partner-card/)
    assert.match(componentSource, /market-partner-card--tight/)
    assert.match(componentSource, /:alt="partner\.name"/)
    assert.doesNotMatch(componentSource, /<figcaption|<strong|<small/)
    assert.doesNotMatch(componentSource, /market-partners\.png/)
  })

  it('keeps the layout content-driven and able to make room for new partners', () => {
    assert.match(styleSource, /\.market-partner-grid\s*\{[\s\S]*display:\s*flex/)
    assert.match(styleSource, /\.market-partner-grid\s*\{[\s\S]*flex-wrap:\s*wrap/)
    assert.match(styleSource, /\.market-partner-card\s*\{[\s\S]*min-width:/)
    assert.match(styleSource, /\.market-partner-card\s*\{[\s\S]*flex:/)
    assert.match(styleSource, /\.market-partner-card\s*\{[\s\S]*min-height:\s*(?:1\d\d|[89]\d)px/)
    assert.doesNotMatch(styleSource, /\.market-partner-grid\s*\{[^}]*position:\s*absolute/s)
    assert.doesNotMatch(styleSource, /\.market-partner-grid\s*\{[^}]*height:/s)
    assert.doesNotMatch(styleSource, /\.market-partner-logo-sheet\s*\{[^}]*aspect-ratio/s)
  })

  it('gives the partner wall a desktop viewport stage without forcing narrow screens', () => {
    assert.match(styleSource, /\.market-partners\s*\{[^}]*min-height:\s*100svh/)
    assert.match(styleSource, /\.market-partner-card\s*\{[^}]*min-height:\s*clamp\(/)
    assert.match(styleSource, /@media \(max-width:\s*900px\)[\s\S]*\.market-partners,[\s\S]*min-height:\s*auto/)
  })

  it('reflows the wall before the desktop columns become too narrow', () => {
    assert.match(styleSource, /@media \(max-width:\s*1100px\)[\s\S]*\.market-partner-wall\s*\{[^}]*grid-template-columns:\s*1fr/)
  })

  it('reveals the partner wall with a scoped, motion-safe center-axis left-to-right flip', () => {
    assert.match(componentSource, /onBeforeUnmount/)
    assert.match(componentSource, /onMounted/)
    assert.match(componentSource, /createGsapContext/)
    assert.match(componentSource, /new IntersectionObserver/)
    assert.match(componentSource, /prefersReducedMotion/)
    assert.match(componentSource, /rotateY:\s*-86/)
    assert.match(componentSource, /transformOrigin:\s*'50% 50%'/)
    assert.match(componentSource, /stagger:\s*\{\s*each:\s*0\.055,\s*from:\s*'start'/)
    assert.doesNotMatch(componentSource, /rotateX:/)
    assert.match(componentSource, /entryObserver\?\.disconnect\(\)/)
    assert.match(componentSource, /entryContext\?\.revert\(\)/)
  })
})
