// ─────────────────────────────────────────────
// Registra Desa — tes lib/theme.ts
// Memastikan: kunci localStorage lama tidak berubah, nilai `brTheme`
// lama (dark/light) tetap dihormati, nilai baru `auto` bekerja, default
// Gelap, dan skrip inline di <head> (THEME_INIT_SCRIPT) berperilaku
// sama dengan logika TypeScript-nya.
// ─────────────────────────────────────────────

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  DEFAULT_THEME_MODE,
  SIDEBAR_KEY,
  TEXT_SIZE_KEY,
  THEME_COLOR_DARK,
  THEME_COLOR_LIGHT,
  THEME_INIT_SCRIPT,
  THEME_KEY,
  parseTextSize,
  parseThemeMode,
  readSidebarCollapsed,
  readTextSize,
  readThemeMode,
  resolveTheme,
  subscribeViewPrefs,
  themeColorFor,
  writeSidebarCollapsed,
  writeTextSize,
  writeThemeMode,
} from './theme'

const root = () => document.documentElement

function mockSystemDark(matches: boolean) {
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    matches,
    media: query,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  })) as unknown as typeof window.matchMedia
}

function runInitScript() {
  new Function(THEME_INIT_SCRIPT)()
}

beforeEach(() => {
  localStorage.clear()
  root().setAttribute('data-theme', 'dark') // meniru atribut bawaan dari server
  root().removeAttribute('data-text-size')
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe('kunci penyimpanan (kompatibilitas data lama)', () => {
  it('memakai kunci yang sama dengan versi lama untuk tema', () => {
    expect(THEME_KEY).toBe('brTheme')
  })
  it('kunci baru sesuai spesifikasi', () => {
    expect(TEXT_SIZE_KEY).toBe('brTextSize')
    expect(SIDEBAR_KEY).toBe('brSidebar')
  })
})

describe('parseThemeMode / readThemeMode', () => {
  it('default Gelap bila tidak ada nilai tersimpan', () => {
    expect(DEFAULT_THEME_MODE).toBe('dark')
    expect(readThemeMode()).toBe('dark')
  })
  it('menghormati nilai lama dark dan light', () => {
    localStorage.setItem('brTheme', 'light')
    expect(readThemeMode()).toBe('light')
    localStorage.setItem('brTheme', 'dark')
    expect(readThemeMode()).toBe('dark')
  })
  it('mengenali nilai baru auto', () => {
    localStorage.setItem('brTheme', 'auto')
    expect(readThemeMode()).toBe('auto')
  })
  it('nilai tak dikenal jatuh ke Gelap', () => {
    expect(parseThemeMode('biru')).toBe('dark')
    expect(parseThemeMode(null)).toBe('dark')
    expect(parseThemeMode(undefined)).toBe('dark')
    expect(parseThemeMode(42)).toBe('dark')
  })
  it('tidak melempar error bila localStorage tidak bisa dibaca', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    expect(readThemeMode()).toBe('dark')
  })
})

describe('resolveTheme', () => {
  it('light/dark diteruskan apa adanya', () => {
    expect(resolveTheme('light')).toBe('light')
    expect(resolveTheme('dark')).toBe('dark')
  })
  it('auto mengikuti pengaturan sistem', () => {
    mockSystemDark(true)
    expect(resolveTheme('auto')).toBe('dark')
    mockSystemDark(false)
    expect(resolveTheme('auto')).toBe('light')
  })
})

describe('writeThemeMode', () => {
  it('menyimpan ke brTheme dan memasang atribut data-theme', () => {
    writeThemeMode('light')
    expect(localStorage.getItem('brTheme')).toBe('light')
    expect(root().getAttribute('data-theme')).toBe('light')
    writeThemeMode('dark')
    expect(localStorage.getItem('brTheme')).toBe('dark')
    expect(root().getAttribute('data-theme')).toBe('dark')
  })
  it('auto menyimpan "auto" dan menghapus atribut (CSS mengikuti sistem)', () => {
    writeThemeMode('auto')
    expect(localStorage.getItem('brTheme')).toBe('auto')
    expect(root().hasAttribute('data-theme')).toBe(false)
  })
  it('nilai tidak valid disimpan sebagai Gelap, bukan sampah', () => {
    writeThemeMode('ungu' as never)
    expect(localStorage.getItem('brTheme')).toBe('dark')
    expect(root().getAttribute('data-theme')).toBe('dark')
  })
})

describe('THEME_INIT_SCRIPT (skrip inline di <head>)', () => {
  it('tanpa nilai tersimpan → Gelap', () => {
    root().removeAttribute('data-theme')
    runInitScript()
    expect(root().getAttribute('data-theme')).toBe('dark')
  })
  it('nilai lama light → Terang', () => {
    localStorage.setItem('brTheme', 'light')
    runInitScript()
    expect(root().getAttribute('data-theme')).toBe('light')
  })
  it('nilai lama dark → Gelap', () => {
    localStorage.setItem('brTheme', 'dark')
    root().setAttribute('data-theme', 'light')
    runInitScript()
    expect(root().getAttribute('data-theme')).toBe('dark')
  })
  it('auto → atribut dihapus', () => {
    localStorage.setItem('brTheme', 'auto')
    runInitScript()
    expect(root().hasAttribute('data-theme')).toBe(false)
  })
  it('nilai sampah → Gelap', () => {
    localStorage.setItem('brTheme', '???')
    runInitScript()
    expect(root().getAttribute('data-theme')).toBe('dark')
  })
  it('brTextSize=large → data-text-size="large"; selain itu tanpa atribut', () => {
    localStorage.setItem('brTextSize', 'large')
    runInitScript()
    expect(root().getAttribute('data-text-size')).toBe('large')
    root().removeAttribute('data-text-size')
    localStorage.setItem('brTextSize', 'normal')
    runInitScript()
    expect(root().hasAttribute('data-text-size')).toBe(false)
  })
  it('localStorage error → tidak melempar, atribut bawaan server tetap', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    expect(() => runInitScript()).not.toThrow()
    expect(root().getAttribute('data-theme')).toBe('dark')
  })
})

describe('ukuran teks', () => {
  it('default normal; nilai tak dikenal → normal', () => {
    expect(readTextSize()).toBe('normal')
    expect(parseTextSize('raksasa')).toBe('normal')
  })
  it('large disimpan dan diterapkan; normal menghapus atribut', () => {
    writeTextSize('large')
    expect(localStorage.getItem('brTextSize')).toBe('large')
    expect(root().getAttribute('data-text-size')).toBe('large')
    expect(readTextSize()).toBe('large')
    writeTextSize('normal')
    expect(localStorage.getItem('brTextSize')).toBe('normal')
    expect(root().hasAttribute('data-text-size')).toBe(false)
  })
})

describe('sidebar diciutkan', () => {
  it('default tidak diciutkan', () => {
    expect(readSidebarCollapsed()).toBe(false)
  })
  it('menyimpan collapsed / expanded di brSidebar', () => {
    writeSidebarCollapsed(true)
    expect(localStorage.getItem('brSidebar')).toBe('collapsed')
    expect(readSidebarCollapsed()).toBe(true)
    writeSidebarCollapsed(false)
    expect(localStorage.getItem('brSidebar')).toBe('expanded')
    expect(readSidebarCollapsed()).toBe(false)
  })
})

describe('subscribeViewPrefs', () => {
  it('memberi tahu pelanggan saat preferensi ditulis, dan berhenti setelah berhenti berlangganan', () => {
    const listener = vi.fn()
    const unsubscribe = subscribeViewPrefs(listener)
    writeThemeMode('light')
    writeTextSize('large')
    writeSidebarCollapsed(true)
    expect(listener).toHaveBeenCalledTimes(3)
    unsubscribe()
    writeThemeMode('dark')
    expect(listener).toHaveBeenCalledTimes(3)
  })
})

// ── Fase 7 (B1): <meta name="theme-color"> ikut tema yang tampil ─────────
// Hanya PENAMBAHAN kasus; tes di atas tidak diubah.
describe('themeColorFor (B1)', () => {
  it('Terang #F3F4FA, Gelap #080A16 (= --bg-app tiap tema)', () => {
    expect(themeColorFor('light')).toBe('#F3F4FA')
    expect(themeColorFor('dark')).toBe('#080A16')
    expect(THEME_COLOR_LIGHT).toBe('#F3F4FA')
    expect(THEME_COLOR_DARK).toBe('#080A16')
  })
})

describe('sinkron <meta name="theme-color"> (B1)', () => {
  const metaEl = () => document.querySelector('meta[name="theme-color"]')
  const content = () => metaEl()?.getAttribute('content')

  beforeEach(() => {
    document.head.querySelectorAll('meta[name="theme-color"]').forEach((m) => m.remove())
    const m = document.createElement('meta')
    m.setAttribute('name', 'theme-color')
    m.setAttribute('content', '#080A16') // nilai statis dari app/layout.tsx
    document.head.appendChild(m)
  })
  afterEach(() => {
    document.head.querySelectorAll('meta[name="theme-color"]').forEach((m) => m.remove())
  })

  it('applyThemeMode / writeThemeMode: light → #F3F4FA, dark → #080A16', () => {
    writeThemeMode('light')
    expect(content()).toBe('#F3F4FA')
    writeThemeMode('dark')
    expect(content()).toBe('#080A16')
  })

  it('auto mengikuti tema sistem (gelap → #080A16, terang → #F3F4FA)', () => {
    mockSystemDark(false)
    writeThemeMode('auto')
    expect(content()).toBe('#F3F4FA')
    mockSystemDark(true)
    writeThemeMode('auto')
    expect(content()).toBe('#080A16')
  })

  it('SEMUA salinan meta ikut diperbarui (Next menambah meta kedua ke <head> setelah hidrasi)', () => {
    const dup = document.createElement('meta')
    dup.setAttribute('name', 'theme-color')
    dup.setAttribute('content', '#080A16')
    document.head.appendChild(dup)
    writeThemeMode('light')
    const all = Array.from(document.querySelectorAll('meta[name="theme-color"]')).map(m => m.getAttribute('content'))
    expect(all).toEqual(['#F3F4FA', '#F3F4FA'])
    localStorage.setItem('brTheme', 'dark')
    runInitScript()
    expect(Array.from(document.querySelectorAll('meta[name="theme-color"]')).map(m => m.getAttribute('content'))).toEqual(['#080A16', '#080A16'])
  })

  it('tanpa elemen meta → tidak melempar dan tidak membuat meta baru', () => {
    metaEl()?.remove()
    expect(() => writeThemeMode('light')).not.toThrow()
    expect(metaEl()).toBeNull()
  })

  it('tema sistem berganti saat mode auto → meta ikut; mode bukan auto → meta tidak disentuh', () => {
    let systemDark = false
    let changeHandler: (() => void) | undefined
    window.matchMedia = vi.fn().mockImplementation((query: string) => ({
      get matches() { return systemDark },
      media: query,
      addEventListener: (_: string, h: () => void) => { changeHandler = h },
      removeEventListener: vi.fn(),
    })) as unknown as typeof window.matchMedia

    const listener = vi.fn()
    const unsubscribe = subscribeViewPrefs(listener)

    writeThemeMode('auto')
    expect(content()).toBe('#F3F4FA')
    systemDark = true
    changeHandler?.()
    expect(content()).toBe('#080A16')
    expect(listener).toHaveBeenCalled()

    writeThemeMode('light')
    expect(content()).toBe('#F3F4FA')
    systemDark = true
    changeHandler?.() // mode light: sistem berganti tidak boleh mengubah warna
    expect(content()).toBe('#F3F4FA')
    unsubscribe()
  })

  describe('THEME_INIT_SCRIPT', () => {
    it('light → #F3F4FA; dark/kosong/sampah → #080A16', () => {
      localStorage.setItem('brTheme', 'light')
      runInitScript()
      expect(content()).toBe('#F3F4FA')
      localStorage.setItem('brTheme', 'dark')
      runInitScript()
      expect(content()).toBe('#080A16')
      localStorage.removeItem('brTheme')
      runInitScript()
      expect(content()).toBe('#080A16')
      localStorage.setItem('brTheme', '???')
      runInitScript()
      expect(content()).toBe('#080A16')
    })

    it('auto mengikuti tema sistem', () => {
      localStorage.setItem('brTheme', 'auto')
      mockSystemDark(false)
      runInitScript()
      expect(content()).toBe('#F3F4FA')
      mockSystemDark(true)
      runInitScript()
      expect(content()).toBe('#080A16')
    })

    it('localStorage error → bawaan server (gelap) → #080A16, tidak melempar', () => {
      metaEl()?.setAttribute('content', '#F3F4FA')
      vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
        throw new Error('blocked')
      })
      expect(() => runInitScript()).not.toThrow()
      expect(content()).toBe('#080A16')
    })

    it('meta belum ada saat skrip jalan → dipasang setelah DOMContentLoaded', () => {
      metaEl()?.remove()
      localStorage.setItem('brTheme', 'light')
      runInitScript()
      expect(metaEl()).toBeNull()
      const m = document.createElement('meta')
      m.setAttribute('name', 'theme-color')
      m.setAttribute('content', '#080A16')
      document.head.appendChild(m)
      document.dispatchEvent(new Event('DOMContentLoaded'))
      expect(content()).toBe('#F3F4FA')
    })

    it('tanpa meta sama sekali → tidak melempar', () => {
      metaEl()?.remove()
      expect(() => runInitScript()).not.toThrow()
    })
  })
})
