// ─────────────────────────────────────────────
// Registra Desa — lib/theme.ts
// Tema 3-mode (Terang / Gelap / Otomatis) + preferensi tampilan lain
// yang disimpan di localStorage: ukuran teks dan sidebar diciutkan.
//
// Modul ini MURNI (tanpa React, tanpa akses window saat di-import) supaya
// aman diimpor dari Server Component (app/layout.tsx memakai
// THEME_INIT_SCRIPT). Hook React-nya ada di hooks/useViewPrefs.ts.
//
// Kompatibilitas data lama (aturan mutlak C1):
// - Kunci `brTheme` TIDAK diganti. Nilai lama `dark` / `light` tetap
//   dihormati apa adanya. Nilai baru: `auto` (ikuti pengaturan sistem).
// - lib/session.ts (getTheme/setTheme, bertipe 'dark' | 'light') TIDAK
//   diubah dan tidak dipakai di sini — modul ini membaca/menulis kunci
//   yang sama langsung, sehingga nilai `auto` tidak melewati tipe lama.
// - Tema bawaan untuk perangkat TANPA nilai tersimpan: GELAP (keputusan
//   pemilik proyek, menggantikan usulan "Terang" di J1).
// - Kunci BARU: `brSidebar` ('collapsed' | 'expanded'),
//   `brTextSize` ('normal' | 'large').
// - Fase 7 (B1): <meta name="theme-color"> ikut tema yang TAMPIL (bar status
//   / bar alamat browser). `themeColorFor` murni; applyThemeMode, skrip
//   inline, dan perubahan tema sistem (mode `auto`) semuanya memanggilnya.
//   Nilai statis di app/layout.tsx + manifest.json (#080A16) tetap sebagai
//   bawaan bila JS belum jalan.
// ─────────────────────────────────────────────

export type ThemeMode = 'light' | 'dark' | 'auto'
export type ResolvedTheme = 'light' | 'dark'
export type TextSize = 'normal' | 'large'

export const THEME_KEY = 'brTheme'
export const TEXT_SIZE_KEY = 'brTextSize'
export const SIDEBAR_KEY = 'brSidebar'

export const DEFAULT_THEME_MODE: ThemeMode = 'dark'
export const DEFAULT_TEXT_SIZE: TextSize = 'normal'

// Warna bar browser = latar aplikasi (--bg-app) tiap tema (Fase 7, B1).
export const THEME_COLOR_LIGHT = '#F3F4FA'
export const THEME_COLOR_DARK = '#080A16'

/** Warna <meta name="theme-color"> untuk tema yang tampil. Murni. */
export function themeColorFor(resolved: ResolvedTheme): string {
  return resolved === 'light' ? THEME_COLOR_LIGHT : THEME_COLOR_DARK
}

/**
 * Skrip inline untuk <head> app/layout.tsx. Berjalan SEBELUM render
 * pertama supaya tidak ada kedip (FOUC):
 *  - `auto`            → hapus atribut data-theme (CSS pakai prefers-color-scheme)
 *  - `light`           → data-theme="light"
 *  - selain itu / kosong / localStorage tidak bisa dibaca → data-theme="dark"
 *  - brTextSize=large  → data-text-size="large"
 * Jika localStorage melempar error, atribut bawaan dari server
 * (data-theme="dark") tetap dipakai.
 */
export const THEME_INIT_SCRIPT =
  "(function(){try{var d=document.documentElement,s=window.localStorage," +
  "t=s.getItem('" + THEME_KEY + "');" +
  "if(t==='auto'){d.removeAttribute('data-theme');}" +
  "else{d.setAttribute('data-theme',t==='light'?'light':'dark');}" +
  "if(s.getItem('" + TEXT_SIZE_KEY + "')==='large'){d.setAttribute('data-text-size','large');}" +
  "}catch(e){}" +
  // B1: samakan <meta name="theme-color"> dengan tema yang tampil. Bila meta
  // belum ada di DOM saat skrip jalan, ulangi setelah DOM selesai dibaca.
  "try{var h=d.getAttribute('data-theme'),m=window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches," +
  "c=(h==='light'||(h===null&&!m))?'" + THEME_COLOR_LIGHT + "':'" + THEME_COLOR_DARK + "'," +
  "f=function(){var e=document.querySelectorAll('meta[name=theme-color]');for(var i=0;i<e.length;i++){e[i].setAttribute('content',c);}return e.length>0;};" +
  "if(!f()){document.addEventListener('DOMContentLoaded',f);}" +
  "}catch(e){}})();"

// ── Parsing (nilai tak dikenal jatuh ke bawaan) ─────────────

export function parseThemeMode(raw: unknown): ThemeMode {
  return raw === 'light' || raw === 'dark' || raw === 'auto' ? raw : DEFAULT_THEME_MODE
}

export function parseTextSize(raw: unknown): TextSize {
  return raw === 'large' ? 'large' : DEFAULT_TEXT_SIZE
}

// ── Akses localStorage yang aman ────────────────────────────

function readKey(key: string): string | null {
  if (typeof window === 'undefined') return null
  try {
    return window.localStorage.getItem(key)
  } catch {
    return null
  }
}

function writeKey(key: string, value: string): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(key, value)
  } catch {
    // Mode privat / kuota penuh: preferensi tetap berlaku untuk sesi ini
    // lewat atribut di <html>, hanya tidak tersimpan.
  }
}

// ── Tema ────────────────────────────────────────────────────

export function readThemeMode(): ThemeMode {
  return parseThemeMode(readKey(THEME_KEY))
}

export function systemPrefersDark(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false
  return window.matchMedia('(prefers-color-scheme: dark)').matches
}

/** Tema yang benar-benar tampil: `auto` diterjemahkan lewat pengaturan sistem. */
export function resolveTheme(mode: ThemeMode): ResolvedTheme {
  if (mode === 'auto') return systemPrefersDark() ? 'dark' : 'light'
  return mode
}

export function readResolvedTheme(): ResolvedTheme {
  return resolveTheme(readThemeMode())
}

/** Samakan <meta name="theme-color"> (semua salinannya) dengan tema yang tampil (B1). Tanpa meta → tidak berbuat apa-apa. */
export function syncThemeColor(resolved: ResolvedTheme): void {
  if (typeof document === 'undefined') return
  // SEMUA meta theme-color: setelah hidrasi Next menambahkan salinan kedua ke <head>
  // (terukur di browser, Fase 7) — memperbarui hanya yang pertama rapuh.
  const color = themeColorFor(resolved)
  document.querySelectorAll('meta[name="theme-color"]').forEach(m => m.setAttribute('content', color))
}

/** Terapkan mode ke <html>. `auto` = tanpa atribut (CSS mengikuti sistem). */
export function applyThemeMode(mode: ThemeMode): void {
  if (typeof document === 'undefined') return
  const root = document.documentElement
  if (mode === 'auto') root.removeAttribute('data-theme')
  else root.setAttribute('data-theme', mode)
  syncThemeColor(resolveTheme(mode))
}

export function writeThemeMode(mode: ThemeMode): void {
  const safe = parseThemeMode(mode)
  writeKey(THEME_KEY, safe)
  applyThemeMode(safe)
  emit()
}

// ── Ukuran teks ─────────────────────────────────────────────

export function readTextSize(): TextSize {
  return parseTextSize(readKey(TEXT_SIZE_KEY))
}

export function applyTextSize(size: TextSize): void {
  if (typeof document === 'undefined') return
  const root = document.documentElement
  if (size === 'large') root.setAttribute('data-text-size', 'large')
  else root.removeAttribute('data-text-size')
}

export function writeTextSize(size: TextSize): void {
  const safe = parseTextSize(size)
  writeKey(TEXT_SIZE_KEY, safe)
  applyTextSize(safe)
  emit()
}

// ── Sidebar diciutkan ───────────────────────────────────────

export function readSidebarCollapsed(): boolean {
  return readKey(SIDEBAR_KEY) === 'collapsed'
}

export function writeSidebarCollapsed(collapsed: boolean): void {
  writeKey(SIDEBAR_KEY, collapsed ? 'collapsed' : 'expanded')
  emit()
}

// ── Langganan perubahan (untuk useSyncExternalStore) ────────

type Listener = () => void
const listeners = new Set<Listener>()

function emit(): void {
  listeners.forEach((l) => l())
}

/**
 * Berlangganan perubahan preferensi tampilan: tulisan dari modul ini,
 * perubahan localStorage dari tab lain, dan pergantian tema sistem
 * (relevan untuk mode `auto`). Mengembalikan fungsi berhenti-berlangganan.
 */
export function subscribeViewPrefs(listener: Listener): () => void {
  listeners.add(listener)
  if (typeof window === 'undefined') {
    return () => {
      listeners.delete(listener)
    }
  }

  const onStorage = (e: StorageEvent) => {
    if (e.key !== null && e.key !== THEME_KEY && e.key !== TEXT_SIZE_KEY && e.key !== SIDEBAR_KEY) return
    // Tab lain mengubah preferensi: samakan atribut <html> tab ini juga.
    applyThemeMode(readThemeMode())
    applyTextSize(readTextSize())
    listener()
  }
  window.addEventListener('storage', onStorage)

  const mq = typeof window.matchMedia === 'function'
    ? window.matchMedia('(prefers-color-scheme: dark)')
    : null
  // Mode `auto`: warna bar browser ikut berganti saat tema sistem berganti (B1).
  const onSystemChange = () => {
    if (readThemeMode() === 'auto') syncThemeColor(resolveTheme('auto'))
    listener()
  }
  mq?.addEventListener?.('change', onSystemChange)

  return () => {
    listeners.delete(listener)
    window.removeEventListener('storage', onStorage)
    mq?.removeEventListener?.('change', onSystemChange)
  }
}
