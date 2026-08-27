import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import path from 'node:path'

const root = path.resolve(import.meta.dirname, '..')
const component = readFileSync(path.join(root, 'components', 'HonorsPage.vue'), 'utf8')
const gallery = readFileSync(path.join(root, 'data', 'honorGallery.js'), 'utf8')
const technologyGallery = readFileSync(path.join(root, 'data', 'technologyGallery.js'), 'utf8')
const internalPage = readFileSync(path.join(root, 'InternalPage.vue'), 'utf8')
const app = readFileSync(path.join(root, 'App.vue'), 'utf8')
const style = readFileSync(path.join(root, 'style.css'), 'utf8')

describe('honors page three-screen design', () => {
  it('renders qualifications and technology as two dedicated screens', () => {
    assert.match(component, /id="qualifications"[\s\S]*class="honors-screen honors-screen--archive/)
    assert.match(component, /<h2 id="honors-qualifications-title">资质及荣誉<\/h2>/)
    assert.match(component, /id="technology"[\s\S]*class="honors-screen honors-screen--technology/)
    assert.match(component, /<h2 id="honors-technology-title">技术实力<\/h2>/)
  })

  it('builds a main-secondary exhibition carousel from all supplied files', () => {
    assert.equal((gallery.match(/id: '/g) || []).length, 19)
    assert.match(component, /import \{ honorGallery \} from/)
    assert.match(component, /class="honors-stage"/)
    assert.match(component, /stagePosition\(index\)/)
    assert.match(component, /class="honors-stage-item"/)
    assert.match(component, /honors-stage-item--\$\{item\.orientation\}/)
    assert.match(component, /@click="selectHonor\(index\)"/)
    assert.match(component, /@click="stepHonor\(-1\)"/)
    assert.match(component, /@click="stepHonor\(1\)"/)
    assert.match(component, /const HONORS_AUTOPLAY_DELAY = 4500/)
    assert.match(component, /honorAutoplayTimer = window\.setTimeout\(advance, remaining\)/)
    assert.match(component, /class="honors-autoplay-progress"/)
    assert.match(component, /:key="activeIndex"/)
  })

  it('keeps the exhibition copy minimal and places each certificate name directly below its frame', () => {
    assert.doesNotMatch(component, /QUALIFICATIONS & HONORS|项真实档案|主次轮播浏览|查看原图/)
    assert.doesNotMatch(component, /class="honors-category-nav"/)
    assert.doesNotMatch(component, /class="honors-stage-caption"/)
    assert.match(component, /<span class="honors-stage-frame">[\s\S]*<\/span>\s*<strong class="honors-stage-name"/)
    assert.match(component, /:style="\{ '--honor-ratio': item\.ratio \}"/)
    assert.match(component, /\.honors-stage-frame::before/)
    assert.match(component, /\.honors-stage-frame::after/)
    assert.match(component, /padding:\s*6px/)
    assert.match(component, /border-radius:\s*12px/)
  })

  it('builds the technology screen as a second exhibition carousel from all supplied files', () => {
    assert.equal((technologyGallery.match(/id: '/g) || []).length, 21)
    assert.match(component, /siteContent\.content\.technicalAchievements/)
    assert.match(component, /filteredTechnicalAchievements/)
    assert.doesNotMatch(component, /import \{ technologyGallery \} from/)
    assert.match(component, /ref="technologyStage"/)
    assert.match(component, /class="honors-stage honors-technology-stage"/)
    assert.match(component, /technologyStagePosition\(index\)/)
    assert.match(component, /:data-technology-index="index"/)
    assert.match(component, /@click="selectTechnology\(index\)"/)
    assert.match(component, /@click="stepTechnology\(-1\)"/)
    assert.match(component, /@click="stepTechnology\(1\)"/)
    assert.match(component, /class="honors-stage-frame technology-stage-frame"/)
    assert.match(component, /<strong class="honors-stage-name"[\s\S]*\{\{ item\.title \}\}/)
    assert.match(component, /technologyAutoplayTimer = window\.setTimeout\(advance, remaining\)/)
    assert.match(component, /@pointerenter="pauseAutoplay\('technology'\)"/)
    assert.match(component, /@pointerleave="resumeAutoplay\('technology'\)"/)
    assert.match(component, /class="honors-autoplay-progress honors-autoplay-progress--technology"/)
    assert.match(component, /:key="activeTechnologyIndex"/)
    assert.doesNotMatch(component, /honors-technology-visual|honors-capability-metrics|honors-capability-columns/)
  })

  it('mounts the dedicated page and keeps the footer as screen three', () => {
    assert.match(internalPage, /<HonorsPage v-else-if="key === 'honors'"/)
    assert.match(internalPage, /'site-shell--honors': key === 'honors'/)
    assert.doesNotMatch(app, /addEventListener\(['"]wheel['"]|handleHomeWheel|handleBranchWheel/)
    assert.doesNotMatch(style, /\.branch-scroll-lock \.site-shell--honors > \.site-footer/)
    assert.match(style, /\.site-shell--honors \.footer-links\s*\{[^}]*grid-template-columns:\s*repeat\(6, minmax\(0, 1fr\)\)/s)
  })

  it('uses motion-safe GSAP transitions and responsive fallbacks', () => {
    assert.match(component, /createGsapContext, gsap, prefersReducedMotion/)
    assert.match(component, /const reducedMotion = prefersReducedMotion\(\)/)
    assert.match(component, /carouselTimeline = gsap\.timeline/)
    assert.match(component, /scrollTrigger:\s*\{[\s\S]*trigger: screen/)
    assert.match(component, /onBeforeUnmount\(\(\) => \{[\s\S]*ctx\?\.revert\(\)/)
    assert.match(component, /@media \(max-width: 900px\)[\s\S]*\.honors-screen\s*\{[^}]*min-height:\s*auto/s)
  })

  it('pauses both PC exhibition carousels while interacting and cleans up autoplay', () => {
    assert.match(component, /@pointerenter="pauseAutoplay\('honors'\)"/)
    assert.match(component, /@pointerleave="resumeAutoplay\('honors'\)"/)
    assert.match(component, /@focusin="pauseAutoplay\('honors'\)"/)
    assert.match(component, /@focusout="resumeAutoplay\('honors'\)"/)
    assert.match(component, /clearAutoplay\('honors'\)[\s\S]*clearAutoplay\('technology'\)/)
    assert.match(component, /stageVisibilityObserver = new IntersectionObserver/)
    assert.match(component, /window\.requestAnimationFrame/)
    assert.match(component, /window\.setTimeout/)
    assert.doesNotMatch(component, /animation:\s*honors-autoplay-progress/)
    assert.match(component, /\.honors-autoplay-progress-bar\s*\{[\s\S]*transform:/)
    assert.match(component, /\.honors-autoplay-progress\.is-paused\s+\.honors-autoplay-progress-bar\s*\{[\s\S]*opacity:/s)
  })
})
