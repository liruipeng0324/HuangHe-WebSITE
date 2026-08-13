import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import path from 'node:path'

const componentsRoot = path.resolve(import.meta.dirname)
const read = (fileName) => readFileSync(path.join(componentsRoot, fileName), 'utf8')
const headerSource = read('SiteHeader.vue')
const marketSource = read('MarketNetwork.vue')
const productSource = read('ProductSystem.vue')

test('mobile menu handles Escape on the trigger and keeps submenu aria state independent', () => {
  const menuButton = headerSource.match(/<button\s+ref="menuButtonRef"[\s\S]*?<\/button>/)?.[0]
  assert.ok(menuButton, 'the mobile menu trigger must be present')
  assert.match(
    menuButton,
    /@keydown\.esc="closeMenu"/,
    'the mobile menu trigger must close the menu when Escape is pressed while focused',
  )
  assert.match(
    headerSource,
    /:aria-expanded="submenuKeys\.has\(item\.key\) \? \(openMobileMenuKey === item\.key \|\| focusedSubmenu === item\.key\) : undefined"/,
    'each navigation link must expose its own submenu state',
  )
  assert.doesNotMatch(
    headerSource,
    /:aria-expanded="submenuKeys\.has\(item\.key\) \? \(menuOpen \|\| focusedSubmenu === item\.key\)/,
    'the main menu state must not make every submenu appear expanded',
  )
})

test('product catalog inquiry actions meet the mobile touch target baseline', () => {
  assert.match(
    productSource,
    /@media\s*\(max-width:\s*900px\)[\s\S]*?\.product-catalog-action\s*\{[\s\S]*?min-height:\s*44px\s*;/,
    'product catalog actions need a 44px minimum height on mobile',
  )
})

test('market animation filters optional targets before calling GSAP', () => {
  assert.match(
    marketSource,
    /gsap\.utils\.toArray\(selector, root\.value\)/,
    'market animation targets must be resolved within the current page variant',
  )
  assert.match(
    marketSource,
    /if\s*\(!targets\.length\)\s*return/,
    'missing optional targets must be skipped before animation',
  )
  assert.match(
    marketSource,
    /entryTimeline\.fromTo\(targets,/,
    'GSAP must animate the filtered target collection',
  )
})
