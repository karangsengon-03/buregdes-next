'use client'
// ─────────────────────────────────────────────
// Registra Desa — useViewPrefs
// Hook preferensi tampilan (BARU, hanya state tampilan — tidak menyentuh
// RTDB): mode tema, tema yang sedang berlaku, ukuran teks, sidebar
// diciutkan. Semuanya membaca localStorage lewat lib/theme.ts memakai
// useSyncExternalStore: tidak ada setState di dalam effect, tidak ada
// hydration mismatch (server memakai nilai bawaan), dan sinkron antar-tab.
//
// Bisa dipakai di mana saja (termasuk halaman login yang berada di luar
// AppProvider).
//
// Fase 3: menambah useMediaQuery (untuk membedakan laci HP <900px dari
// sidebar permanen ≥900px tanpa menebak lewat ukuran layar saat render).
// ─────────────────────────────────────────────

import { useCallback, useSyncExternalStore } from 'react'
import {
  DEFAULT_TEXT_SIZE,
  DEFAULT_THEME_MODE,
  readResolvedTheme,
  readSidebarCollapsed,
  readTextSize,
  readThemeMode,
  subscribeViewPrefs,
  type ResolvedTheme,
  type TextSize,
  type ThemeMode,
} from '@/lib/theme'

/** Mode pilihan pengguna: 'light' | 'dark' | 'auto'. */
export function useThemeMode(): ThemeMode {
  return useSyncExternalStore(subscribeViewPrefs, readThemeMode, () => DEFAULT_THEME_MODE)
}

/** Tema yang benar-benar tampil ('auto' sudah diterjemahkan). */
export function useResolvedTheme(): ResolvedTheme {
  // Server/hidrasi: selalu 'dark' — sama dengan data-theme bawaan di <html>.
  return useSyncExternalStore(subscribeViewPrefs, readResolvedTheme, (): ResolvedTheme => 'dark')
}

/** Ukuran teks: 'normal' | 'large'. */
export function useTextSize(): TextSize {
  return useSyncExternalStore(subscribeViewPrefs, readTextSize, () => DEFAULT_TEXT_SIZE)
}

/** Sidebar dalam keadaan diciutkan (rel ikon)? */
export function useSidebarCollapsed(): boolean {
  return useSyncExternalStore(subscribeViewPrefs, readSidebarCollapsed, () => false)
}

/**
 * Kecocokan media query (mis. '(max-width: 899px)'). Server/hidrasi memakai
 * `serverValue` (bawaan false); client membaca matchMedia dan ikut berubah.
 */
export function useMediaQuery(query: string, serverValue = false): boolean {
  const subscribe = useCallback(
    (onChange: () => void) => {
      if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return () => {}
      const mq = window.matchMedia(query)
      mq.addEventListener?.('change', onChange)
      return () => mq.removeEventListener?.('change', onChange)
    },
    [query],
  )
  const getSnapshot = useCallback(
    () =>
      typeof window !== 'undefined' && typeof window.matchMedia === 'function'
        ? window.matchMedia(query).matches
        : serverValue,
    [query, serverValue],
  )
  return useSyncExternalStore(subscribe, getSnapshot, () => serverValue)
}
