import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'

const componentPath = path.join(import.meta.dirname, 'SiteFooter.vue')
const stylePath = path.join(import.meta.dirname, '..', 'style.css')
const assets = [
  path.join(import.meta.dirname, '..', '..', 'public', 'cable-assets', 'social', 'wechat-qr.jpg'),
  path.join(import.meta.dirname, '..', '..', 'public', 'cable-assets', 'social', 'douyin-qr.jpg'),
]

const read = (filePath) => readFileSync(filePath, 'utf8')

describe('footer social QR layout', () => {
  it('ships both social QR assets and renders the social block below the brand content', () => {
    for (const asset of assets) assert.equal(existsSync(asset), true)

    const source = read(componentPath)
    assert.match(source, /footer-social/)
    assert.match(source, /wechatQr/)
    assert.match(source, /douyinQr/)
    assert.match(source, /activeSocialKey = ref\(wechatQr\.key\)/)
    assert.match(source, /footer-social-mobile-title/)
    assert.match(source, /<div\s+id="footer-social-mobile-panel"/)
    assert.doesNotMatch(source, /mobileSocialOpen/)
    assert.match(source, /footer-social-mobile-grid/)
  })

  it('keeps desktop switching separate from the always-visible mobile QR block', () => {
    const source = read(componentPath)
    const styles = read(stylePath)

    assert.match(source, /footer-social--desktop/)
    assert.match(source, /@click="activeSocialKey = item\.key"/)
    assert.doesNotMatch(source, /footer-social-toggle/)
    assert.doesNotMatch(source, /role="tablist"/)
    assert.doesNotMatch(source, /role="tab"/)
    assert.match(source, /footer-social-desktop/)
    assert.match(styles, /\.footer-social-desktop[\s\S]*display:\s*flex/)
    assert.match(styles, /\.footer-social-desktop[\s\S]*max-height:\s*0/)
    assert.doesNotMatch(styles, /\.footer-social-desktop\s*\{[^}]*position:\s*absolute/)
    assert.match(styles, /\.footer-social:hover \.footer-social-desktop[\s\S]*visibility:\s*visible/)
    assert.match(styles, /\.footer-social:focus-within \.footer-social-desktop[\s\S]*visibility:\s*visible/)
    assert.match(styles, /@media \(max-width: 900px\)[\s\S]*\.footer-social-mobile-grid[\s\S]*display:\s*grid/)
  })
})
