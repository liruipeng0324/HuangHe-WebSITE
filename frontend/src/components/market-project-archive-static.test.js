import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import path from 'node:path'

const root = path.resolve(import.meta.dirname, '..')
const component = readFileSync(path.join(root, 'components', 'MarketProjects.vue'), 'utf8')
const style = readFileSync(path.join(root, 'style.css'), 'utf8')
const app = readFileSync(path.join(root, 'App.vue'), 'utf8')

describe('market performance archive screen', () => {
  it('renders the performance archive as its own top-level section', () => {
    assert.match(component, /<section[\s\S]*id="performance-archive"[\s\S]*class="market-project-archive section-pad"/)
    assert.match(component, /aria-labelledby="market-project-archive-title"/)
    assert.match(component, /<h2 id="market-project-archive-title">主要业绩档案<\/h2>/)
  })

  it('keeps the archive in normal document flow without page snap rules', () => {
    assert.doesNotMatch(style, /\.branch-scroll-lock \.internal-page > \.market-project-archive/)
    assert.match(style, /\.market-project-archive-shell\s*\{[^}]*width:\s*min\(1480px, 100%\)/s)
    assert.match(style, /@media \(min-width: 901px\) and \(max-height: 780px\)[\s\S]*\.market-project-list li\s*\{[^}]*padding-top:\s*9px/s)
  })

  it('does not register the archive in a custom branch wheel sequence', () => {
    assert.doesNotMatch(app, /\.internal-page > \.market-projects, \.internal-page > \.market-project-archive/)
  })

  it('uses a controlled category color system with an active archive accent', () => {
    for (const tone of ['power', 'landmark', 'urban', 'rail', 'industry']) {
      assert.match(component, new RegExp(`tone: '${tone}'`))
    }
    assert.match(component, /'--archive-accent': activeGroup\.color/)
    assert.match(component, /'--group-color': group\.color/)
    assert.match(style, /\.market-project-group-tabs button\.is-active\s*\{[^}]*background:\s*var\(--group-color\)/s)
    assert.match(style, /\.market-project-list-panel\s*\{[^}]*border-top:\s*4px solid var\(--archive-accent\)/s)
  })

  it('uses soft glow decoration instead of a full-width vertical grid', () => {
    assert.match(style, /\.market-partners::before,[\s\S]*background:\s*radial-gradient\(circle at 82% 18%/s)
    assert.match(style, /\.market-project-archive::before\s*\{[\s\S]*background:\s*radial-gradient\(circle at 88% 16%/s)
    assert.doesNotMatch(style, /\.market-project-archive::before[\s\S]*background-image:[\s\S]*linear-gradient\(90deg/s)
    assert.match(style, /\.market-projects::after\s*\{[\s\S]*radial-gradient\(ellipse at 38% 42%/s)
    assert.match(style, /\.market-project-archive::after\s*\{[\s\S]*background:[\s\S]*linear-gradient\(90deg/s)
  })

  it('uses a motion-safe GSAP transition without collapsing the list panel', () => {
    assert.match(component, /import \{ gsap, prefersReducedMotion \} from '\.\.\/animations\/gsap\.js'/)
    assert.match(component, /const selectProjectGroup = async \(group\) =>/)
    assert.match(component, /panel\.style\.height = `\$\{previousHeight\}px`/)
    assert.match(component, /panel\.style\.height = 'auto'[\s\S]*const nextHeight = panel\.offsetHeight/)
    assert.match(component, /\.to\(panel, \{[\s\S]*height: nextHeight[\s\S]*duration: 0\.38/)
    assert.match(component, /\.fromTo\(incomingRows,[\s\S]*stagger: 0\.025/)
    assert.match(component, /if \(!root \|\| !panel \|\| prefersReducedMotion\(\)\)/)
    assert.match(component, /onBeforeUnmount\(\(\) => \{[\s\S]*groupChangeAnimation\?\.kill\(\)/)
    assert.doesNotMatch(component, /<Transition name="project-list" mode="out-in">/)
  })
})
