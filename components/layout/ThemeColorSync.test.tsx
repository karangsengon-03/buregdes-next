// Tes ThemeColorSync (Fase 7, B1): setelah hidrasi SEMUA salinan meta theme-color ikut tema tersimpan.
import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { render, cleanup } from '@testing-library/react'
import { ThemeColorSync } from './ThemeColorSync'

const addMeta = (content: string) => {
  const m = document.createElement('meta')
  m.setAttribute('name', 'theme-color'); m.setAttribute('content', content)
  document.head.appendChild(m)
}
const contents = () => Array.from(document.querySelectorAll('meta[name="theme-color"]')).map(m => m.getAttribute('content'))

beforeEach(() => { document.head.querySelectorAll('meta[name="theme-color"]').forEach(m => m.remove()); localStorage.clear() })
afterEach(() => { cleanup(); document.head.querySelectorAll('meta[name="theme-color"]').forEach(m => m.remove()) })

describe('ThemeColorSync', () => {
  it('tidak merender apa pun', () => {
    const { container } = render(<ThemeColorSync />)
    expect(container.innerHTML).toBe('')
  })

  it('brTheme=light: kedua salinan meta (SSR + salinan hidrasi) → #F3F4FA', () => {
    localStorage.setItem('brTheme', 'light')
    addMeta('#F3F4FA'); addMeta('#080A16')   // keadaan terukur di browser: skrip inline memperbarui yang pertama saja
    render(<ThemeColorSync />)
    expect(contents()).toEqual(['#F3F4FA', '#F3F4FA'])
  })

  it('tanpa brTheme (bawaan Gelap) → #080A16; brTheme=dark → #080A16', () => {
    addMeta('#F3F4FA')
    render(<ThemeColorSync />)
    expect(contents()).toEqual(['#080A16'])
    cleanup(); localStorage.setItem('brTheme', 'dark'); document.head.querySelector('meta[name="theme-color"]')?.setAttribute('content', '#F3F4FA')
    render(<ThemeColorSync />)
    expect(contents()).toEqual(['#080A16'])
  })

  it('tanpa meta → tidak melempar', () => {
    expect(() => render(<ThemeColorSync />)).not.toThrow()
  })
})
