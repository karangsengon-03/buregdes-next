import { describe, it, expect } from 'vitest'
import { escapeHtml } from './html'

// Fase audit 2026-08: test ini memverifikasi perbaikan stored-XSS di
// PrintModal.tsx — memastikan tag/karakter HTML dari input user tidak
// pernah lolos ke output mentah.
describe('escapeHtml', () => {
  it('escapes script tags so they cannot execute', () => {
    const input = '<script>alert(1)</script>'
    const result = escapeHtml(input)
    expect(result).not.toContain('<script>')
    expect(result).toBe('&lt;script&gt;alert(1)&lt;/script&gt;')
  })

  it('escapes ampersand, quotes, and apostrophes', () => {
    expect(escapeHtml('Tono & Budi')).toBe('Tono &amp; Budi')
    expect(escapeHtml('"kutipan"')).toBe('&quot;kutipan&quot;')
    expect(escapeHtml("it's")).toBe('it&#39;s')
  })

  it('leaves plain text untouched', () => {
    expect(escapeHtml('Surat Keterangan Domisili')).toBe('Surat Keterangan Domisili')
  })

  it('handles empty string', () => {
    expect(escapeHtml('')).toBe('')
  })

  it('escapes an img onerror XSS attempt', () => {
    const input = '<img src=x onerror=alert(1)>'
    const result = escapeHtml(input)
    expect(result).not.toContain('<img')
    expect(result).toContain('&lt;img')
  })
})
