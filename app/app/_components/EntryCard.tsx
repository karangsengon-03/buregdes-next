'use client'
// ─────────────────────────────────────────────
// BuRegDes Next — app/app/_components/EntryCard.tsx
// Satu kartu data (dipakai di mode Card View). Diekstrak dari
// app/app/page.tsx (refactoring 2026-08) — perilaku TIDAK berubah.
// ─────────────────────────────────────────────

import { LockKeyhole, Pencil, Trash2 } from 'lucide-react'
import type { BookRow, HighlightPart, BookColumn } from '@/types'
import { HighlightedText } from './HighlightedText'
import { formatDateDisplay, DATA_COLOR, DATA_MONO } from './format'

interface EntryCardProps {
  row:           BookRow
  rowIdx:        number
  cols:          BookColumn[]
  isLocked:      boolean
  globalLocked:  boolean
  isMatch:       boolean
  highlightText: (text: string) => HighlightPart[]
  onEdit:        (row: BookRow) => void
  onDelete:      (row: BookRow) => void
  /** Menerima OBJEK baris (bukan indeks) — kunci berdasar rowUid, aman saat daftar terfilter. */
  onToggleLock:  (row: BookRow) => void
}

export function EntryCard({
  row, rowIdx, cols, isLocked, globalLocked, isMatch,
  highlightText, onEdit, onDelete, onToggleLock,
}: EntryCardProps) {
  const contentCols = cols.filter(c => !c.ro)

  const renderVal = (col: typeof cols[0], val: string | number | undefined) => {
    const raw     = val !== undefined && val !== null && val !== '' ? String(val) : '—'
    const display = col.type === 'date' && raw !== '—' ? formatDateDisplay(val) : raw
    const isEmpty = display === '—'
    const color   = isEmpty ? 'var(--text-muted)' : col.type === 'mono' ? DATA_MONO : DATA_COLOR
    if (isMatch && !isEmpty) {
      const parts = highlightText(display)
      return <HighlightedText parts={parts} colType={col.type} />
    }
    return (
      <span style={{
        color,
        fontFamily: col.type === 'mono' ? 'var(--font-mono, "JetBrains Mono", monospace)' : 'inherit',
        fontSize: 14,
      }}>
        {display}
      </span>
    )
  }

  return (
    <div style={{
      background: isLocked ? 'rgba(245,158,11,0.05)' : isMatch ? 'rgba(59,130,246,0.05)' : 'var(--bg-card)',
      borderRadius: 12,
      border: `1px solid ${isLocked ? 'rgba(245,158,11,0.25)' : isMatch ? 'rgba(59,130,246,0.25)' : 'var(--border)'}`,
      overflow: 'hidden',
    }}>
      <div style={{
        padding: '10px 12px', display: 'flex', alignItems: 'center', gap: 8,
        borderBottom: '1px solid var(--border)',
      }}>
        <span style={{
          padding: '0 8px', minWidth: 'fit-content', height: 30,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          borderRadius: 7, flexShrink: 0,
          background: isLocked ? 'rgba(245,158,11,0.15)' : 'var(--accent-subtle)',
          color: isLocked ? 'var(--warning)' : 'var(--accent)',
          fontFamily: 'var(--font-mono, "JetBrains Mono", monospace)',
          fontSize: 12, fontWeight: 700, whiteSpace: 'nowrap',
        }}>
          {row.no ?? rowIdx + 1}
        </span>
        {isLocked && (
          <span style={{
            fontSize: 11, fontWeight: 600, color: 'var(--warning)',
            background: 'rgba(245,158,11,0.12)', borderRadius: 5, padding: '2px 7px',
          }}>Terkunci</span>
        )}
        <div style={{ flex: 1 }} />
        <div style={{ display: 'flex', gap: 4 }}>
          {!globalLocked && (
            <button onClick={() => onToggleLock(row)} title={isLocked ? 'Buka kunci' : 'Kunci baris'}
              aria-label={isLocked ? `Buka kunci baris ${row.no}` : `Kunci baris ${row.no}`} aria-pressed={isLocked}
              style={{
                width: 32, height: 32, display: 'flex', alignItems: 'center', justifyContent: 'center',
                borderRadius: 7, border: 'none',
                background: isLocked ? 'rgba(245,158,11,0.15)' : 'transparent',
                color: isLocked ? 'var(--warning)' : 'var(--text-muted)', cursor: 'pointer',
              }}>
              <LockKeyhole size={14} />
            </button>
          )}
          {!isLocked && !globalLocked && (
            <button onClick={() => onEdit(row)} title="Edit" aria-label={`Edit baris ${row.no}`}
              style={{ width: 30, height: 30, display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: 7, border: 'none', background: 'transparent', color: 'var(--text-muted)', cursor: 'pointer', transition: 'background var(--transition-fast), color var(--transition-fast)' }}>
              <Pencil size={14} />
            </button>
          )}
          {!isLocked && !globalLocked && (
            <button onClick={() => onDelete(row)} title="Hapus" aria-label={`Hapus baris ${row.no}`}
              style={{ width: 30, height: 30, display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: 7, border: 'none', background: 'transparent', color: 'var(--text-muted)', cursor: 'pointer', transition: 'background var(--transition-fast), color var(--transition-fast)' }}>
              <Trash2 size={14} />
            </button>
          )}
        </div>
      </div>
      <div style={{ padding: '10px 12px', display: 'flex', flexDirection: 'column', gap: 8 }}>
        {contentCols.map(col => (
          <div key={col.k}>
            <p style={{ margin: '0 0 2px', fontSize: 11, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
              {col.l}
            </p>
            <div>{renderVal(col, row[col.k] as string | number | undefined)}</div>
          </div>
        ))}
      </div>
    </div>
  )
}
