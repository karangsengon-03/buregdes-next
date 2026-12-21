'use client'
// ─────────────────────────────────────────────
// Registra Desa — ThemeColorSync (Fase 7, B1)
// Menyamakan <meta name="theme-color"> dengan tema yang tampil SETELAH hidrasi.
// Terukur di browser: skrip inline di <head> (THEME_INIT_SCRIPT) memperbarui meta
// yang sudah ada, tetapi Next menambahkan salinan meta KEDUA ke <head> saat hidrasi
// dengan nilai statis (#080A16) — tanpa ini pengguna tema Terang bisa mendapat bar
// browser gelap pada muat awal bila browser memakai salinan kedua. Tidak merender apa pun.
// ─────────────────────────────────────────────

import { useEffect } from 'react'
import { readThemeMode, resolveTheme, syncThemeColor } from '@/lib/theme'

export function ThemeColorSync() {
  useEffect(() => {
    syncThemeColor(resolveTheme(readThemeMode()))
  }, [])
  return null
}
