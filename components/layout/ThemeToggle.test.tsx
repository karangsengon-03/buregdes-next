// Tes ThemeToggle (Fase 3, carry-over): ikon/tombol aktif mengikuti tema HASIL
// resolusi (bug lama: mode Otomatis dianggap gelap), klik menulis mode eksplisit.
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { render, screen, fireEvent, cleanup } from '@testing-library/react'
import { ThemeToggle } from '@/components/layout/ThemeToggle'

function mockSystemDark(dark: boolean) {
  window.matchMedia = ((query: string) => ({
    matches: dark && query.includes('dark'),
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
    onchange: null,
  })) as unknown as typeof window.matchMedia
}

beforeEach(() => {
  window.localStorage.clear()
  document.documentElement.removeAttribute('data-theme')
})
afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

describe('ThemeToggle', () => {
  it('tanpa nilai tersimpan: bawaan Gelap (K6)', () => {
    mockSystemDark(false)
    render(<ThemeToggle />)
    expect(screen.getByLabelText('Tema gelap').getAttribute('aria-pressed')).toBe('true')
    expect(screen.getByLabelText('Tema terang').getAttribute('aria-pressed')).toBe('false')
  })

  it('mode auto + OS terang → tombol Terang aktif (bukan Gelap)', () => {
    mockSystemDark(false)
    window.localStorage.setItem('brTheme', 'auto')
    render(<ThemeToggle />)
    expect(screen.getByLabelText('Tema terang').getAttribute('aria-pressed')).toBe('true')
    expect(screen.getByLabelText('Tema gelap').getAttribute('aria-pressed')).toBe('false')
  })

  it('mode auto + OS gelap → tombol Gelap aktif', () => {
    mockSystemDark(true)
    window.localStorage.setItem('brTheme', 'auto')
    render(<ThemeToggle />)
    expect(screen.getByLabelText('Tema gelap').getAttribute('aria-pressed')).toBe('true')
  })

  it('nilai lama `light` dihormati', () => {
    mockSystemDark(true)
    window.localStorage.setItem('brTheme', 'light')
    render(<ThemeToggle />)
    expect(screen.getByLabelText('Tema terang').getAttribute('aria-pressed')).toBe('true')
  })

  it('klik menulis mode eksplisit ke brTheme + data-theme, dan tombol ikut berganti', () => {
    mockSystemDark(true)
    window.localStorage.setItem('brTheme', 'auto')
    render(<ThemeToggle />)

    fireEvent.click(screen.getByLabelText('Tema terang'))
    expect(window.localStorage.getItem('brTheme')).toBe('light')
    expect(document.documentElement.getAttribute('data-theme')).toBe('light')
    expect(screen.getByLabelText('Tema terang').getAttribute('aria-pressed')).toBe('true')

    fireEvent.click(screen.getByLabelText('Tema gelap'))
    expect(window.localStorage.getItem('brTheme')).toBe('dark')
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark')
    expect(screen.getByLabelText('Tema gelap').getAttribute('aria-pressed')).toBe('true')
  })
})
