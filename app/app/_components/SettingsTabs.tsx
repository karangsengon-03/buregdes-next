'use client'
// ─────────────────────────────────────────────
// Registra Desa — app/app/_components/SettingsTabs.tsx (BARU, Fase 6 — G7)
// Tab Pengaturan sebagai WAI-ARIA tabs: `role=tablist/tab/tabpanel`,
// roving tabindex, aktivasi otomatis. Panah Kiri/Kanan (juga Atas/Bawah,
// karena ≥900px tab tersusun vertikal) pindah tab, Home/End ke ujung.
// Semua panel selalu terpasang; yang tidak aktif `hidden` — id `aria-controls`
// selalu valid dan isi panel (mis. draft formulir) tidak hilang saat pindah tab.
// Tab aktif TIDAK disimpan (selalu mulai di Profil Desa).
// ─────────────────────────────────────────────

import { useRef, type KeyboardEvent, type ReactNode } from 'react'
import { Building2, ShieldCheck, Palette, Info } from 'lucide-react'
import { useMediaQuery } from '@/hooks/useViewPrefs'

export type SettingsTabId = 'profil' | 'keamanan' | 'tampilan' | 'tentang'

export const SETTINGS_TABS = [
  { id: 'profil',   label: 'Profil Desa', Icon: Building2 },
  { id: 'keamanan', label: 'Keamanan',    Icon: ShieldCheck },
  { id: 'tampilan', label: 'Tampilan',    Icon: Palette },
  { id: 'tentang',  label: 'Tentang',     Icon: Info },
] as const

export const tabButtonId = (id: SettingsTabId) => `rg-stab-${id}`
export const tabPanelId  = (id: SettingsTabId) => `rg-spanel-${id}`

export function SettingsTabs({ tab, onChange }: {
  tab: SettingsTabId
  onChange: (tab: SettingsTabId) => void
}) {
  // ≥900px kolom kiri memuat tab secara vertikal (CSS .rg-stabs)
  const vertical = useMediaQuery('(min-width: 900px)')
  const refs = useRef<Array<HTMLButtonElement | null>>([])

  const go = (index: number) => {
    const n = SETTINGS_TABS.length
    const next = ((index % n) + n) % n
    onChange(SETTINGS_TABS[next].id)
    refs.current[next]?.focus()
  }

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const focused = refs.current.findIndex(b => b === e.target)
    const from = focused >= 0 ? focused : SETTINGS_TABS.findIndex(t => t.id === tab)
    switch (e.key) {
      case 'ArrowRight':
      case 'ArrowDown':  e.preventDefault(); go(from + 1); break
      case 'ArrowLeft':
      case 'ArrowUp':    e.preventDefault(); go(from - 1); break
      case 'Home':       e.preventDefault(); go(0); break
      case 'End':        e.preventDefault(); go(SETTINGS_TABS.length - 1); break
    }
  }

  return (
    <div
      className="rg-stabs"
      role="tablist"
      aria-label="Bagian pengaturan"
      aria-orientation={vertical ? 'vertical' : 'horizontal'}
      onKeyDown={onKeyDown}
    >
      {SETTINGS_TABS.map(({ id, label, Icon }, i) => {
        const on = tab === id
        return (
          <button
            key={id}
            ref={el => { refs.current[i] = el }}
            type="button"
            role="tab"
            id={tabButtonId(id)}
            aria-selected={on}
            aria-controls={tabPanelId(id)}
            tabIndex={on ? 0 : -1}
            className={`rg-stab${on ? ' on' : ''}`}
            onClick={() => onChange(id)}
          >
            <Icon size={18} aria-hidden="true" />
            <span>{label}</span>
          </button>
        )
      })}
    </div>
  )
}

/** Pembungkus panel tab: `role=tabpanel` + `hidden` bila tidak aktif. */
export function SettingsPanel({ id, active, children }: {
  id: SettingsTabId
  active: boolean
  children: ReactNode
}) {
  return (
    <div
      className="rg-spn"
      role="tabpanel"
      id={tabPanelId(id)}
      aria-labelledby={tabButtonId(id)}
      hidden={!active}
      tabIndex={0}
    >
      {children}
    </div>
  )
}

/** Judul + keterangan satu bagian di dalam panel. */
export function SettingsHeading({ title, hint, badge }: { title: string; hint: string; badge?: ReactNode }) {
  return (
    <div className="rg-sh2">
      <h2>{title}{badge}</h2>
      <p>{hint}</p>
    </div>
  )
}
