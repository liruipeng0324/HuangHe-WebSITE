import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import path from 'node:path'

const root = path.resolve(import.meta.dirname)
const theme = readFileSync(path.join(root, 'theme.css'), 'utf8')
const style = readFileSync(path.join(root, 'style.css'), 'utf8')
const contact = readFileSync(path.join(root, 'contact.css'), 'utf8')

describe('global brand palette', () => {
  it('defines the deep blue and milk apricot theme tokens', () => {
    assert.match(theme, /--hh-brand-primary:\s*#0e61ac/i)
    assert.match(theme, /--hh-brand-deep:\s*#073b6d/i)
    assert.match(theme, /--hh-brand-soft:\s*#faf2e0/i)
    assert.match(theme, /--hh-surface-soft:\s*var\(--hh-brand-soft\)/)
    assert.match(theme, /--hh-shell-accent:\s*var\(--hh-brand-primary\)/)
  })

  it('does not leave the previous blue theme as a hard-coded global color', () => {
    const globalStyles = `${style}\n${contact}`
    assert.doesNotMatch(globalStyles, /#337ecc|#2868a8|rgba\(51,\s*126,\s*204\b/i)
  })
})
