import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import path from 'node:path'

const componentPath = path.join(import.meta.dirname, 'SiteFooter.vue')
const stylePath = path.join(import.meta.dirname, '..', 'style.css')

const read = (filePath) => readFileSync(filePath, 'utf8')

describe('SiteFooter mobile direct content', () => {
  it('shows all three contact details without a mobile disclosure control', () => {
    const source = read(componentPath)
    const styles = read(stylePath)

    assert.match(source, /class="footer-contact-details"/)
    assert.match(source, /footer-contact-row--email/)
    assert.match(source, /footer-contact-row--address/)
    assert.doesNotMatch(source, /footer-contact-more-toggle/)
    assert.doesNotMatch(source, /mobileContactOpen/)
    assert.match(styles, /\.footer-contact-details\s*\{[^}]*display:\s*flex\s*!important/s)
    assert.match(styles, /\.footer-contact-row--phone,\s*\.footer-contact-row--email\s*\{[^}]*min-height:\s*44px/s)
  })

  it('removes the three mobile shortcut and navigation rows', () => {
    const source = read(componentPath)
    const styles = read(stylePath)

    assert.doesNotMatch(source, /footer-mobile-quick-links/)
    assert.doesNotMatch(source, /footer-mobile-browse-trigger/)
    assert.doesNotMatch(source, /footer-mobile-navigation/)
    assert.match(styles, /\.footer-mobile-quick-links,\s*\.footer-mobile-navigation/)
  })

  it('renders both social QR codes directly without a disclosure trigger', () => {
    const source = read(componentPath)
    const styles = read(stylePath)

    assert.match(source, />关注我们<\/h3>/)
    assert.match(source, /footer-social-mobile-title/)
    assert.match(source, /footer-social-mobile-panel/)
    assert.match(source, /v-for="item in socialQrItems"/)
    assert.doesNotMatch(source, /footer-social-toggle/)
    assert.doesNotMatch(source, /mobileSocialOpen/)
    assert.doesNotMatch(source, /v-show="mobileSocialOpen"/)
    assert.match(styles, /\.footer-social-mobile-panel\s*\{[^}]*display:\s*grid\s*!important/s)
  })

  it('keeps mobile touch targets and desktop footer protection', () => {
    const source = read(componentPath)
    const styles = read(stylePath)

    assert.match(source, /class="footer-bottom"[\s\S]*All Rights Reserved/)
    assert.match(styles, /@media \(max-width: 900px\)[\s\S]*\.footer-bottom\s*\{[^}]*font-size:\s*12px/s)
    assert.match(styles, /@media \(min-width: 901px\)[\s\S]*\.footer-links\s*\{[^}]*grid-template-columns:\s*repeat\(6, minmax\(0, 1fr\)/s)
    assert.match(styles, /\.footer-mobile-quick-link,\s*\.footer-mobile-browse-trigger,\s*\.footer-mobile-link-group-trigger,\s*\.footer-social-toggle\s*\{[^}]*min-height:\s*44px/s)
    assert.match(styles, /\.footer-social:hover \.footer-social-desktop[\s\S]*visibility:\s*visible/)
  })
})
