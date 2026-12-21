'use client'
// ─────────────────────────────────────────────
// Registra Desa — app/app/_components/BookToolbar.tsx (Fase 4)
// Kotak cari (Ctrl+K memfokuskan — pendengar ada di page.tsx) + filter
// cepat Semua / Terkunci (murni client-side). TANPA "Belum lengkap"
// (K2/B4). Nilai pencarian dipegang AppContext (searchQuery) dan
// penyaringannya oleh hooks/useSearch — komponen ini hanya tampilan.
// ─────────────────────────────────────────────

import type { RefObject } from 'react'
import { Search, X } from 'lucide-react'
import type { LockFilter } from '@/lib/bookView'

interface BookToolbarProps {
  query:          string
  onQueryChange:  (q: string) => void
  inputRef:       RefObject<HTMLInputElement | null>
  /** Ditampilkan sebagai "x/y" bila ada pencarian/filter; null → disembunyikan. */
  count:          { shown: number; total: number } | null
  filter:         LockFilter
  onFilterChange: (f: LockFilter) => void
}

const FILTERS: { id: LockFilter; label: string }[] = [
  { id: 'all',    label: 'Semua' },
  { id: 'locked', label: 'Terkunci' },
]

export function BookToolbar({ query, onQueryChange, inputRef, count, filter, onFilterChange }: BookToolbarProps) {
  return (
    <div className="rg-bar2">
      <div className="rg-srch">
        <Search size={18} aria-hidden="true" />
        <input
          ref={inputRef}
          type="text"
          inputMode="search"
          enterKeyHint="search"
          value={query}
          onChange={e => onQueryChange(e.target.value)}
          placeholder="Cari di buku ini…"
          aria-label="Cari di buku ini"
          title="Cari (Ctrl+K)"
          autoComplete="off"
        />
        {count && <span className="rg-cnt" aria-live="polite">{count.shown}/{count.total}</span>}
        {query.length > 0 && (
          <button
            type="button" className="rg-srch-x" aria-label="Hapus pencarian"
            onClick={() => { onQueryChange(''); inputRef.current?.focus() }}
          >
            <X size={16} aria-hidden="true" />
          </button>
        )}
      </div>
      <div className="rg-fc" role="group" aria-label="Filter baris">
        {FILTERS.map(f => (
          <button
            key={f.id} type="button"
            className={`rg-chip${filter === f.id ? ' on' : ''}`}
            aria-pressed={filter === f.id}
            onClick={() => onFilterChange(f.id)}
          >
            {f.label}
          </button>
        ))}
      </div>
    </div>
  )
}
