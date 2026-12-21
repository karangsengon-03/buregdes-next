'use client'
// ─────────────────────────────────────────────
// Registra Desa — ThemeToggle (BARU, Fase 3)
// Pemilih tema 2 tombol Terang/Gelap (prototype `tgl()`), dipakai di
// Header (Shell) dan pojok layar login.
//
// - Tombol aktif = tema HASIL RESOLUSI (useResolvedTheme): pada mode
//   `auto` mengikuti pengaturan sistem, jadi tidak lagi salah menampilkan
//   "gelap" saat OS terang (bug lama Header/login yang membaca atribut
//   data-theme !== 'light').
// - Klik menulis mode EKSPLISIT `light`/`dark` lewat writeThemeMode
//   (lib/theme.ts). Mode Otomatis hanya bisa dipilih di Pengaturan →
//   Tampilan (Fase 6). TIDAK memakai setTheme dari lib/session.
// ─────────────────────────────────────────────

import { Sun, Moon } from 'lucide-react'
import { useResolvedTheme } from '@/hooks/useViewPrefs'
import { writeThemeMode } from '@/lib/theme'

export function ThemeToggle({ className = '' }: { className?: string }) {
  const resolved = useResolvedTheme()
  const isDark = resolved === 'dark'

  return (
    <div
      role="group"
      aria-label="Tema tampilan"
      className={`rg-seg ${className}`}
      style={{ ['--i' as string]: isDark ? 1 : 0 }}
    >
      <button
        type="button"
        className={isDark ? '' : 'on'}
        aria-pressed={!isDark}
        aria-label="Tema terang"
        title="Tema terang"
        onClick={() => writeThemeMode('light')}
      >
        <Sun size={16} aria-hidden="true" />
      </button>
      <button
        type="button"
        className={isDark ? 'on' : ''}
        aria-pressed={isDark}
        aria-label="Tema gelap"
        title="Tema gelap"
        onClick={() => writeThemeMode('dark')}
      >
        <Moon size={16} aria-hidden="true" />
      </button>
    </div>
  )
}
