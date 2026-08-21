import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'

const repoRoot = path.resolve(import.meta.dirname, '../../..')
const componentPath = path.join(import.meta.dirname, 'BrandMark.vue')
const stylePath = path.join(repoRoot, 'frontend', 'src', 'style.css')
const themePath = path.join(repoRoot, 'frontend', 'src', 'theme.css')
const assetPath = path.join(repoRoot, 'frontend', 'public', 'cable-assets', 'huanghe-brand-20260812.png')
const retiredAssetPath = path.join(repoRoot, 'frontend', 'public', 'cable-assets', 'huanghe-trademark-2.png')
const sourceAssetPath = path.join(repoRoot, '电缆素材照片', '商标.png')

describe('brand mark asset', () => {
  it('uses the supplied 商标.png image in the shared brand component', () => {
    const component = readFileSync(componentPath, 'utf8')
    assert.match(component, /src="\/cable-assets\/huanghe-brand-20260812\.png"/)
    assert.equal(existsSync(assetPath), true)
    assert.equal(existsSync(retiredAssetPath), false, 'the cache-colliding historical URL must be removed')
    const assetBytes = readFileSync(assetPath)
    const sourceHash = createHash('sha256').update(readFileSync(sourceAssetPath)).digest('hex')
    const assetHash = createHash('sha256').update(assetBytes).digest('hex')
    assert.notEqual(assetHash, sourceHash)
    assert.equal(assetBytes[25], 6, 'served logo must retain an RGBA transparency channel')
  })

  it('crops the source padding and keeps the header mark consistent across browser widths', () => {
    const style = readFileSync(stylePath, 'utf8')
    const theme = readFileSync(themePath, 'utf8')
    assert.match(style, /\.brand-mark\s*\{[^}]*aspect-ratio:\s*5\.17\s*\/\s*1/s)
    assert.match(style, /\.brand-mark img\s*\{[^}]*transform:\s*translateY\(-39%\)/s)
    assert.match(style, /\.header-brand-mark\s*\{[^}]*width:\s*300px/s)
    assert.match(style, /\.site-header--compact \.header-brand-mark\s*\{\s*width:\s*270px/s)
    assert.match(style, /@media \(min-width: 901px\) and \(max-width: 1200px\)[\s\S]*?\.site-header \.header-brand-mark\s*\{\s*width:\s*clamp\(250px,\s*26vw,\s*290px\)/s)
    assert.match(style, /@media \(min-width: 1201px\) and \(max-width: 1400px\)[\s\S]*?\.site-header \.header-brand-mark\s*\{\s*width:\s*300px/s)
    assert.ok(
      (style.match(/width:\s*min\(360px,\s*calc\(100vw - 96px\)\)/g) || []).length >= 3,
      'all narrow-screen logo overrides must preserve the shared 360px target width',
    )
    assert.match(style, /--hh-mobile-header-height:\s*calc\(76px \+ env\(safe-area-inset-top, 0px\)\)/)
    assert.match(theme, /--hh-mobile-header-height:\s*calc\(76px \+ env\(safe-area-inset-top, 0px\)\)/)
    assert.doesNotMatch(style, /filter:\s*grayscale\(1\) brightness\(0\) invert\(1\)/)
    assert.match(style, /\.site-header--hero\s*\{[^}]*background:\s*transparent/s)
    assert.match(style, /\.site-header--hero\s*\{[^}]*backdrop-filter:\s*none/s)
    assert.match(style, /\.site-header--hero\s*\{[^}]*color:\s*#ffffff/s)
    assert.match(style, /\.site-header--hero \.hh-shell-menu > a,[\s\S]*color:\s*#ffffff/s)
    assert.match(style, /\.site-header--hero:not\(:hover\):not\(:focus-within\):not\(\.site-header--compact\) \.header-brand-mark img\s*\{[^}]*filter:\s*brightness\(0\) invert\(1\)/s)
    assert.match(style, /\.site-header--hero:hover[\s\S]*background:\s*rgba\(255,\s*255,\s*255,\s*0\.98\)/s)
    assert.match(style, /\.site-header--hero \.hh-shell-menu > a,[\s\S]*?\{[^}]*color:\s*var\(--hh-text-primary\)/s)
  })
})
