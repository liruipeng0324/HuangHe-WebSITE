import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import path from 'node:path'

const frontendRoot = path.resolve(import.meta.dirname, '../..')
const htmlSource = readFileSync(path.join(frontendRoot, 'index.html'), 'utf8')
const styleSource = readFileSync(path.join(frontendRoot, 'src/style.css'), 'utf8')
const themeSource = readFileSync(path.join(frontendRoot, 'src/theme.css'), 'utf8')

describe('launch hardening contracts', () => {
  it('preconnects the remote font origins before loading the stylesheet', () => {
    assert.match(htmlSource, /<link\s+rel="preconnect"\s+href="https:\/\/fonts\.googleapis\.com"\s*\/?\s*>/)
    assert.match(htmlSource, /<link\s+rel="preconnect"\s+href="https:\/\/fonts\.gstatic\.com"\s+crossorigin\s*\/?\s*>/)
  })

  it('defines explicit Chinese and mono fallback stacks for font failure', () => {
    assert.match(themeSource, /--hh-font-sans:\s*'Noto Sans SC'.*'PingFang SC'.*'Microsoft YaHei'.*system-ui.*sans-serif;/s)
    assert.match(themeSource, /--hh-font-mono:\s*'DM Mono'.*'SFMono-Regular'.*Consolas.*monospace;/s)
    assert.match(styleSource, /font-family:\s*var\(--hh-font-sans\);/)
    assert.match(styleSource, /font:\s*10px\s+var\(--hh-font-mono\);/)
  })
})
