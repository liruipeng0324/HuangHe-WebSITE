import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import path from 'node:path'

const componentRoot = path.resolve(import.meta.dirname)
const styleSource = readFileSync(path.resolve(componentRoot, '..', 'style.css'), 'utf8')
const timelineSource = readFileSync(path.join(componentRoot, 'CompanyTimeline.vue'), 'utf8')
const organizationSource = readFileSync(path.join(componentRoot, 'OrganizationChart.vue'), 'utf8')
const capacitySource = readFileSync(path.join(componentRoot, 'ProductionCapacity.vue'), 'utf8')

function componentStyle(source) {
  const match = source.match(/<style scoped>([\s\S]*?)<\/style>/)
  return match?.[1] || ''
}

function mobileRedesignStyle() {
  const marker = '/* Mobile site redesign: reference-informed, native-scroll, phone-first. */'
  const markerIndex = styleSource.indexOf(marker)
  assert.notEqual(markerIndex, -1, 'missing the authoritative mobile redesign layer')
  return styleSource.slice(markerIndex)
}

describe('about diagram responsive fit', () => {
  it('measures the timeline viewport and compensates the frame for scaled marker space', () => {
    assert.match(timelineSource, /timelineViewportEl\.value\.clientWidth/)
    assert.match(timelineSource, /const MIN_READABLE_SCALE\s*=\s*0\.7/)
    assert.match(timelineSource, /timelineFit\s*=\s*ref\(/)
    assert.match(timelineSource, /const designHeight\s*=\s*design\.markerHeight\s*\+\s*design\.trackHeight\s*\+\s*design\.markerHeight/)
    assert.match(timelineSource, /transform:\s*`scale\(\$\{timelineFit\.scale\}\)`/)
    assert.match(timelineSource, /resizeObserver\.observe\(timelineViewportEl\.value\)/)
  })

  it('keeps timeline content readable by switching to discoverable horizontal scrolling below the fit threshold', () => {
    assert.match(timelineSource, /timelineFit\.mode\s*===\s*'scroll'/)
    assert.match(timelineSource, /company-timeline-scroll-hint/)
    assert.match(styleSource, /\.company-timeline\[data-diagram-mode=['"]scroll['"]\][\s\S]*?scrollbar-width:\s*thin/)
    assert.match(styleSource, /\.company-timeline-viewport\s*\{[\s\S]*?overflow-x:\s*auto/)
  })

  it('fits the organization chart from its measured viewport and keeps its frame height in sync', () => {
    assert.match(organizationSource, /viewportEl\.value\.clientWidth/)
    assert.match(organizationSource, /const MIN_READABLE_SCALE\s*=\s*0\.7/)
    assert.match(organizationSource, /organizationFit\s*=\s*ref\(/)
    assert.match(organizationSource, /frameHeight\s*:\s*design\.height/)
    assert.match(organizationSource, /transform:\s*`scale\(\$\{organizationFit\.scale\}\)`/)
    assert.match(organizationSource, /resizeObserver\.observe\(viewportEl\.value\)/)
  })

  it('normalizes organization path coordinates back to design space after canvas scaling', () => {
    assert.match(organizationSource, /function relativeRect\(element, rootRect, scale\s*=\s*1\)/)
    assert.match(organizationSource, /const normalizedScale\s*=\s*Math\.max\(scale\s*\|\|\s*1,\s*Number\.EPSILON\)/)
    assert.match(organizationSource, /\(rect\.left\s*-\s*rootRect\.left\)\s*\/\s*normalizedScale/)
    assert.match(organizationSource, /calculatePath\(parent, child, rootRect, scale\)/)
    assert.match(organizationSource, /relativeRect\(parent, rootRect, scale\)/)
  })

  it('keeps the diagram viewport scrollable without using overflow clipping', () => {
    const organizationStyle = componentStyle(organizationSource)
    assert.match(organizationStyle, /\.organization-chart-viewport\s*\{[\s\S]*?overflow-x:\s*auto/)
    assert.match(organizationStyle, /\.organization-chart\[data-diagram-mode=['"]scroll['"]\][\s\S]*?scrollbar-width:\s*thin/)
    assert.doesNotMatch(organizationStyle, /\.organization-chart-viewport\s*\{[^}]*overflow:\s*hidden/)
    assert.doesNotMatch(styleSource, /\.company-timeline-viewport\s*\{[^}]*overflow:\s*hidden/)
  })

  it('renders a compact semantic organization grid on mobile', () => {
    const css = mobileRedesignStyle()
    assert.match(organizationSource, /const mobileChairman = computed\(\(\) => organizationData\)/)
    assert.match(organizationSource, /const mobileGeneralManager = computed\(/)
    assert.match(organizationSource, /const mobileChiefEngineer = computed\(/)
    assert.match(organizationSource, /const mobileDirectReports = computed\(/)
    assert.match(organizationSource, /const mobileMajorBranches = computed\(/)
    assert.match(organizationSource, /class="organization-chart-mobile-core"[\s\S]*mobileChairman\.name[\s\S]*mobileGeneralManager\.name/)
    assert.match(organizationSource, /class="organization-chart-mobile-compact-list"[\s\S]*mobileChiefEngineer\.name/)
    assert.match(organizationSource, /v-for="branch in mobileMajorBranches"/)
    const mobileMarkup = organizationSource.match(/<div class="organization-chart-mobile"[\s\S]*?<\/div>\s*<div\s+ref="viewportEl"/)?.[0] ?? ''
    assert.doesNotMatch(mobileMarkup, /tabindex=/)
    assert.match(css, /\.organization-chart-mobile-compact-list[\s\S]*grid-template-columns:\s*repeat\(2,\s*minmax\(0,\s*1fr\)/)
    assert.doesNotMatch(css, /\.organization-chart-mobile[^}]*clip-path:\s*polygon\(/)
  })

  it('keeps the scaled PC organization chart legible and inside a safe mobile frame', () => {
    const css = mobileRedesignStyle()
    const organizationStyle = componentStyle(organizationSource)
    const mobileChartMatch = organizationSource.match(/const mobileChart = Object\.freeze\(\{([\s\S]*?)\}\)/)
    assert.ok(mobileChartMatch, 'mobile chart metrics must stay explicit')

    const readMetric = (name) => {
      const match = mobileChartMatch[1].match(new RegExp(`${name}:\\s*(\\d+)`))
      assert.ok(match, `missing mobile chart metric: ${name}`)
      return Number(match[1])
    }
    const readRule = (selector) => {
      const match = organizationStyle.match(new RegExp(`${selector}\\s*\\{([\\s\\S]*?)\\}`))
      assert.ok(match, `missing mobile chart card rule: ${selector}`)
      return match[1]
    }
    const readPixels = (rule, property) => {
      const match = rule.match(new RegExp(`${property}:\\s*(\\d+)px`))
      assert.ok(match, `missing ${property} in mobile card rule`)
      return Number(match[1])
    }

    assert.equal(readMetric('width'), 440)
    assert.equal(readMetric('height'), 360)
    assert.equal(readMetric('centerX'), 220)
    assert.equal(readMetric('majorGap'), 80)
    assert.equal(readMetric('childGap'), 40)
    assert.equal(readMetric('majorTop'), 206)
    assert.equal(readMetric('departmentTop'), 270)
    assert.equal(readMetric('directTop'), 160)

    const majorCard = readRule("\\.organization-chart\\[data-diagram-layout='mobile'\\] \\.organization-chart-node\\.is-major \\.organization-chart-card")
    const departmentCard = readRule("\\.organization-chart\\[data-diagram-layout='mobile'\\] \\.organization-chart-node\\.is-department \\.organization-chart-card")
    const directCard = readRule("\\.organization-chart\\[data-diagram-layout='mobile'\\] \\.organization-chart-node\\.is-direct \\.organization-chart-card")
    const majorCardWidth = readPixels(majorCard, 'width')
    const departmentCardWidth = readPixels(departmentCard, 'width')
    const departmentCardHeight = readPixels(departmentCard, 'height')
    const departmentFontSize = readPixels(departmentCard, 'font-size')
    const directCardWidth = readPixels(directCard, 'width')
    const directCardHeight = readPixels(directCard, 'height')

    const availableMobileWidths = [328, 350, 390]
    const minimumScale = Math.min(...availableMobileWidths.map((width) => width / readMetric('width')))
    assert.ok(minimumScale >= .74, `mobile chart must not fall below 74% scale; got ${minimumScale}`)
    assert.ok(departmentFontSize * minimumScale >= 10, 'department labels must remain at least 10px after scaling')

    const firstMajorCenter = readMetric('centerX') - readMetric('majorGap') * 2
    const lastMajorCenter = readMetric('centerX') + readMetric('majorGap') * 2
    const firstDepartmentCenter = firstMajorCenter - readMetric('childGap') / 2
    const firstDepartmentLeft = firstDepartmentCenter - departmentCardWidth / 2
    const lastMajorRight = lastMajorCenter + majorCardWidth / 2
    const departmentBottom = readMetric('departmentTop') + departmentCardHeight
    const directBottom = readMetric('directTop') + directCardHeight

    assert.ok(firstDepartmentLeft >= 18, `first department needs a safe inset; got ${firstDepartmentLeft}`)
    assert.ok(readMetric('width') - lastMajorRight >= 18, 'last major node needs a safe inset')
    assert.ok(readMetric('height') - departmentBottom >= 18, 'department row needs a bottom inset')
    assert.ok(readMetric('majorGap') - majorCardWidth >= 4, 'major cards must not overlap')
    assert.ok(readMetric('childGap') - departmentCardWidth >= 4, 'department cards must not overlap')
    assert.ok(readMetric('directStep') - directCardWidth >= 4, 'direct-report cards must not overlap')
    assert.ok(readMetric('majorTop') - directBottom >= 8, 'direct reports must clear the major-card row')

    const mobileViewportRule = css.match(/\.organization-chart-viewport\s*\{([\s\S]*?)\n\s*\}/)?.[1] || ''
    assert.match(mobileViewportRule, /display:\s*block\s*!important/)
    assert.match(mobileViewportRule, /overflow:\s*visible\s*!important/)
    assert.doesNotMatch(mobileViewportRule, /overflow:\s*hidden/)
  })

  it('wraps the organization description and keeps the capacity caption out of layout', () => {
    assert.match(
      organizationSource,
      /@media \(max-width:\s*900px\)[\s\S]*\.organization-chart-heading p\s*\{[\s\S]*white-space:\s*normal/,
    )
    assert.match(capacitySource, /<caption class="sr-only">/)
    assert.match(
      capacitySource,
      /@media \(max-width:\s*900px\)[\s\S]*\.production-capacity-table caption\.sr-only\s*\{[\s\S]*position:\s*absolute[\s\S]*width:\s*1px[\s\S]*height:\s*1px[\s\S]*overflow:\s*hidden[\s\S]*white-space:\s*nowrap/,
    )
    assert.match(
      capacitySource,
      /\.production-capacity-table tbody td:nth-child\(3\),[\s\S]*\.production-capacity-table tbody td:nth-child\(4\)\s*\{[\s\S]*white-space:\s*nowrap/,
    )
  })
})
