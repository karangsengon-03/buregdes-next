'use client'
// ─────────────────────────────────────────────
// Registra Desa — app/app/_components/EntryCard.tsx (Fase 4)
// Satu kartu data (tampilan Kartu): judul (kolom utama) + kolom lain +
// aksi (detail, riwayat ≥700px, kunci, hapus) + status Terkunci.
//
// K1: `rowIdx` = indeks ASLI baris di daftar penuh (bukan posisi di
// daftar terfilter) — dipakai untuk toggle kunci. Nomor yang tampil
// tetap `row.no`.
// ─────────────────────────────────────────────

import { LockKeyhole, Trash2, Maximize2, History } from 'lucide-react'
import type { BookRow, HighlightPart, BookColumn } from '@/types'
import { HighlightedText } from './HighlightedText'
import { cellDisplay } from './format'

interface EntryCardProps {
  row:           BookRow
  /** Indeks ASLI baris di daftar penuh (K1). */
  rowIdx:        number
  /** Urutan tampil (untuk jeda animasi masuk). */
  order:         number
  cols:          BookColumn[]
  /** Kunci kolom judul (mis. 'tentang'/'uraian'); undefined → tanpa judul khusus. */
  titleKey?:     string
  /** Terkunci = kunci per-baris ATAU kunci buku. */
  isLocked:      boolean
  /** Hanya kunci per-baris (status tombol kunci). */
  rowLocked:     boolean
  globalLocked:  boolean
  isMatch:       boolean
  flash?:        boolean
  highlightText: (text: string) => HighlightPart[]
  onOpenDetail:  (row: BookRow) => void
  onOpenHistory: (row: BookRow) => void
  onDelete:      (row: BookRow) => void
  onToggleLock:  (origIdx: number) => void
  onFlashEnd?:   () => void
}

export function EntryCard({
  row, rowIdx, order, cols, titleKey, isLocked, rowLocked, globalLocked, isMatch, flash = false,
  highlightText, onOpenDetail, onOpenHistory, onDelete, onToggleLock, onFlashEnd,
}: EntryCardProps) {
  const titleCol   = titleKey ? cols.find(c => c.k === titleKey) : undefined
  const fieldCols  = cols.filter(c => !c.ro && c.k !== titleKey)
  const no         = row.no ?? rowIdx + 1

  const renderVal = (col: BookColumn) => {
    const { text, empty } = cellDisplay(col.type, row[col.k] as string | number | undefined)
    if (empty) return '—'
    return isMatch ? <HighlightedText parts={highlightText(text)} /> : text
  }

  const title = titleCol ? cellDisplay(titleCol.type, row[titleCol.k] as string | number | undefined) : null

  return (
    <div
      data-row-id={row._id}
      className={['rg-ec', isLocked ? 'lk' : '', flash ? 'rg-flash' : ''].filter(Boolean).join(' ')}
      style={{ ['--i' as string]: Math.min(order, 14) }}
      onAnimationEnd={e => { if (flash && e.animationName === 'rg-fl') onFlashEnd?.() }}
    >
      <div className="rg-eh">
        <span className="rg-no">{no}</span>
        {isLocked && <span className="rg-tag"><LockKeyhole size={12} aria-hidden="true" /> Terkunci</span>}
        <span style={{ flex: 1 }} />
        <div className="rg-ra">
          <button type="button" onClick={() => onOpenDetail(row)}
            aria-label={`Detail baris No. ${no}`} title="Detail baris">
            <Maximize2 size={16} aria-hidden="true" />
          </button>
          <button type="button" className="h2" onClick={() => onOpenHistory(row)}
            aria-label={`Riwayat baris No. ${no}`} title="Riwayat baris ini">
            <History size={16} aria-hidden="true" />
          </button>
          {globalLocked
            ? <span className="sp" aria-hidden="true" />
            : (
              <button type="button" className={rowLocked ? 'on' : undefined}
                onClick={() => onToggleLock(rowIdx)}
                aria-pressed={rowLocked}
                aria-label={rowLocked ? `Buka kunci baris No. ${no}` : `Kunci baris No. ${no}`}
                title={rowLocked ? 'Buka kunci baris' : 'Kunci baris'}>
                <LockKeyhole size={16} aria-hidden="true" />
              </button>
            )}
          {isLocked
            ? <span className="sp" aria-hidden="true" />
            : (
              <button type="button" className="d" onClick={() => onDelete(row)}
                aria-label={`Hapus baris No. ${no}`} title="Hapus baris ini">
                <Trash2 size={16} aria-hidden="true" />
              </button>
            )}
        </div>
      </div>

      {title && (
        <h3>
          {title.empty
            ? <span style={{ color: 'var(--text-muted)' }}>Tanpa judul</span>
            : isMatch ? <HighlightedText parts={highlightText(title.text)} /> : title.text}
        </h3>
      )}

      <div className="rg-ef">
        {fieldCols.map(col => {
          const { empty } = cellDisplay(col.type, row[col.k] as string | number | undefined)
          return (
            <div key={col.k}>
              <small>{col.l}</small>
              <span className={[col.type === 'mono' ? 'm' : '', empty ? 'e' : ''].filter(Boolean).join(' ') || undefined}>
                {renderVal(col)}
              </span>
            </div>
          )
        })}
      </div>
    </div>
  )
}
