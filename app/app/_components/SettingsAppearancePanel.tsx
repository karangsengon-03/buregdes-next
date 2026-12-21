'use client'
// ─────────────────────────────────────────────
// Registra Desa — app/app/_components/SettingsAppearancePanel.tsx (BARU, Fase 6)
// Tab "Tampilan": tema 3 kartu bergambar (Terang / Gelap / Otomatis —
// useThemeMode + writeThemeMode, nilai `light|dark|auto` di `brTheme`) dan
// ukuran teks Normal / Besar (useTextSize + writeTextSize, kunci `brTextSize`;
// diterapkan lewat ukuran font root, `html[data-text-size="large"]`).
// ThemeToggle 2 tombol di Topbar tetap ada. Hanya preferensi perangkat
// (localStorage) — tidak menulis RTDB.
// ─────────────────────────────────────────────

import { Check } from 'lucide-react'
import { useTextSize, useThemeMode } from '@/hooks/useViewPrefs'
import { writeTextSize, writeThemeMode, type TextSize, type ThemeMode } from '@/lib/theme'
import { SettingsHeading } from './SettingsTabs'

const THEMES: ReadonlyArray<{ id: ThemeMode; label: string; cls: string }> = [
  { id: 'light', label: 'Terang',   cls: 'l' },
  { id: 'dark',  label: 'Gelap',    cls: 'd' },
  { id: 'auto',  label: 'Otomatis', cls: 'a' },
]

const TEXT_SIZES: ReadonlyArray<{ id: TextSize; label: string; hint: string; cls: string }> = [
  { id: 'normal', label: 'Normal', hint: 'Ukuran standar',     cls: 'n' },
  { id: 'large',  label: 'Besar',  hint: 'Lebih mudah dibaca', cls: 'b' },
]

export function SettingsAppearancePanel() {
  const mode = useThemeMode()
  const size = useTextSize()

  return (
    <>
      <SettingsHeading title="Tema" hint="Pilih tampilan yang nyaman di mata Anda." />
      <div className="rg-thg" role="group" aria-label="Pilihan tema">
        {THEMES.map(t => {
          const on = mode === t.id
          return (
            <button
              key={t.id}
              type="button"
              className={`rg-thc${on ? ' on' : ''}`}
              aria-pressed={on}
              onClick={() => writeThemeMode(t.id)}
            >
              <span className={`rg-thp ${t.cls}`} aria-hidden="true"><i /><i /><i /></span>
              <b>{t.label}</b>
              {on && <span className="rg-ck" aria-hidden="true"><Check size={12} /></span>}
            </button>
          )
        })}
      </div>

      <SettingsHeading title="Ukuran teks" hint="Teks besar memudahkan pembacaan di layar kecil." />
      <div className="rg-thg two" role="group" aria-label="Ukuran teks">
        {TEXT_SIZES.map(t => {
          const on = size === t.id
          return (
            <button
              key={t.id}
              type="button"
              className={`rg-thc${on ? ' on' : ''}`}
              aria-pressed={on}
              onClick={() => writeTextSize(t.id)}
            >
              <span className={`rg-aa ${t.cls}`} aria-hidden="true">Aa</span>
              <b>{t.label}</b>{' '}
              <small>{t.hint}</small>
              {on && <span className="rg-ck" aria-hidden="true"><Check size={12} /></span>}
            </button>
          )
        })}
      </div>
    </>
  )
}
