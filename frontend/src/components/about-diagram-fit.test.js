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

  it('renders a separate nested semantic organization hierarchy on mobile', () => {
    const css = mobileRedesignStyle()
    assert.match(organizationSource, /const mobileChairman = computed\(\(\) => organizationData\)/)
    assert.match(organizationSource, /const mobileGeneralManager = computed\(/)
    assert.match(organizationSource, /const mobileChiefEngineer = computed\(/)
    assert.match(organizationSource, /const mobileDirectReports = computed\(/)
    assert.match(organizationSource, /const mobileMajorBranches = computed\(/)
    assert.match(organizationSource, /<ol class="organization-chart-mobile-hierarchy">[\s\S]*mobileChairman\.name[\s\S]*mobileGeneralManager\.name[\s\S]*mobileChiefEngineer\.name/)
    assert.match(organizationSource, /<ul class="organization-chart-mobile-direct-list">[\s\S]*v-for="node in mobileDirectReports"/)
    assert.match(organizationSource, /<ul class="organization-chart-mobile-branches">[\s\S]*v-for="branch in mobileMajorBranches"[\s\S]*v-for="department in branch\.children"/)
    const mobileMarkup = organizationSource.match(/<div class="organization-chart-mobile"[\s\S]*?<\/div>\s*<div\s+ref="viewportEl"/)?.[0] ?? ''
    assert.doesNotMatch(mobileMarkup, /tabindex=/)
    assert.match(css, /\.organization-chart-mobile-hierarchy[\s\S]*border-left:\s*2px solid/)
    assert.doesNotMatch(css, /\.organization-chart-mobile[^}]*clip-path:\s*polygon\(/)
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
