'use client'
// ─────────────────────────────────────────────
// BuRegDes Next — app/app/_components/DataTable.tsx
// Tampilan Tabel: thead sticky (label + nomor kolom), tbody data
// (EditableCell per sel + aksi riwayat/kunci/hapus per baris), baris
// "Tambah baris" di bawah. Diekstrak dari app/app/page.tsx
// (refactoring 2026-08) — perilaku TIDAK berubah, termasuk desain
// tableLayout:'fixed' + colgroup (lebar kolom terkunci) yang sudah
// ada sejak sebelum refactoring ini.
// ─────────────────────────────────────────────

import { History, LockKeyhole, Trash2, Plus } from 'lucide-react'
import type { BookRow, HighlightPart, BookColumn } from '@/types'
import { Z } from '@/constants/z-index'
import { EditableCell } from './EditableCell'

interface DataTableProps {
  cols:          BookColumn[]
  rows:          BookRow[]
  isFiltering:   boolean
  isBookLocked:  boolean
  canAdd:        boolean
  /** Menerima OBJEK baris — jangan oper indeks: `rows` bisa hasil filter pencarian. */
  isRowLocked:   (row: BookRow) => boolean
  highlightText: (text: string) => HighlightPart[]
  onSaveCell:    (rowId: string, field: string, value: string | number) => Promise<void>
  onOpenRowHistory: (row: BookRow) => void
  onToggleRowLock:  (row: BookRow) => void
  onRequestDelete:  (row: BookRow) => void
  onAddEmptyRow:    () => void
}

export function DataTable({
  cols, rows, isFiltering, isBookLocked, canAdd, isRowLocked,
  highlightText, onSaveCell, onOpenRowHistory, onToggleRowLock,
  onRequestDelete, onAddEmptyRow,
}: DataTableProps) {
  const ACTIONS_W = 110
  const totalW = cols.reduce((s, c) => s + (c.w ?? 0), 0) + ACTIONS_W

  return (
    <div style={{ flex: 1, overflow: 'auto' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: totalW, tableLayout: 'fixed' }}>
        {/* colgroup — kunci agar lebar kolom tidak bergerak saat input muncul */}
        <colgroup>
          {cols.map(col => (
            <col key={col.k} style={{ width: col.w ? `${col.w}px` : undefined }} />
          ))}
          <col style={{ width: '110px' }} />
        </colgroup>
        <thead>
          {/* Satu baris header: label atas, nomor bawah — sticky sebagai satu unit */}
          <tr>
            {cols.map((col, ci) => (
              <th key={col.k} style={{
                position: 'sticky', top: 0, zIndex: Z.STICKY,
                background: 'var(--bg-table-head)',
                padding: '6px 8px 4px',
                textAlign: 'center',
                borderRight: '1px solid rgba(255,255,255,0.08)',
                borderBottom: '2px solid var(--border)',
              }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', lineHeight: 1, textAlign: 'center' }}>
                  {col.l}
                </div>
                <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--accent)', fontFamily: 'var(--font-mono, "JetBrains Mono", monospace)', lineHeight: 1, marginTop: 3, textAlign: 'center' }}>
                  {ci + 1}
                </div>
              </th>
            ))}
            <th style={{
              position: 'sticky', top: 0, zIndex: Z.STICKY,
              background: 'var(--bg-table-head)',
              width: 110, padding: '6px 8px 4px',
              borderBottom: '2px solid var(--border)',
            }} />
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const rowLocked = isRowLocked(row)
            const isMatch   = isFiltering

            return (
              <tr
                key={row._id}
                style={{
                  borderBottom: '1px solid var(--border)',
                  background: rowLocked ? 'rgba(245,158,11,0.04)' : 'transparent',
                  transition: 'background var(--transition-fast)',
                  opacity: isBookLocked && !rowLocked ? 0.75 : 1,
                }}
                onMouseEnter={e => { if (!rowLocked) (e.currentTarget as HTMLTableRowElement).style.background = 'var(--bg-elevated)' }}
                onMouseLeave={e => { (e.currentTarget as HTMLTableRowElement).style.background = rowLocked ? 'rgba(245,158,11,0.04)' : 'transparent' }}
              >
                {cols.map(col => (
                  <EditableCell
                    key={col.k}
                    value={row[col.k] as string | number | undefined}
                    colKey={col.k}
                    colType={col.type}
                    rowId={row._id ?? ''}
                    readOnly={col.ro || rowLocked || isBookLocked}
                    isMatch={isMatch}
                    ellipsis={!col.wrap}
                    highlightText={highlightText}
                    onSave={onSaveCell}
                  />
                ))}
                <td style={{
                  padding: '4px 6px', width: 110, whiteSpace: 'nowrap',
                  borderLeft: '1px solid var(--border)',
                }}>
                  <div style={{ display: 'flex', gap: 2, justifyContent: 'center', alignItems: 'center' }}>
                    {/* Log per baris */}
                    <button
                      onClick={() => onOpenRowHistory(row)}
                      title="Riwayat baris ini"
                      aria-label={`Riwayat baris ${row.no}`}
                      style={{
                        width: 30, height: 30, display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                        borderRadius: 6, border: 'none', background: 'transparent',
                        color: 'var(--text-muted)', cursor: 'pointer', flexShrink: 0,
                      }}
                      onMouseEnter={e => { e.currentTarget.style.background = 'rgba(245,158,11,0.12)'; e.currentTarget.style.color = 'var(--warning)' }}
                      onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = 'var(--text-muted)' }}
                    >
                      <History size={13} />
                    </button>
                    {/* Lock per baris */}
                    {!isBookLocked && (
                      <button
                        onClick={() => onToggleRowLock(row)}
                        title={rowLocked ? 'Buka kunci baris' : 'Kunci baris'}
                        aria-label={rowLocked ? `Buka kunci baris ${row.no}` : `Kunci baris ${row.no}`}
                        aria-pressed={rowLocked}
                        style={{
                          width: 30, height: 30, display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                          borderRadius: 6, border: 'none', flexShrink: 0,
                          background: rowLocked ? 'rgba(245,158,11,0.15)' : 'transparent',
                          color: rowLocked ? 'var(--warning)' : 'var(--text-muted)',
                          cursor: 'pointer',
                        }}
                        onMouseEnter={e => { e.currentTarget.style.background = 'rgba(245,158,11,0.18)'; e.currentTarget.style.color = 'var(--warning)' }}
                        onMouseLeave={e => { e.currentTarget.style.background = rowLocked ? 'rgba(245,158,11,0.15)' : 'transparent'; e.currentTarget.style.color = rowLocked ? 'var(--warning)' : 'var(--text-muted)' }}
                      >
                        <LockKeyhole size={13} />
                      </button>
                    )}
                    {/* Hapus baris */}
                    {!rowLocked && !isBookLocked && (
                      <button
                        onClick={() => onRequestDelete(row)}
                        title="Hapus baris ini"
                        aria-label={`Hapus baris ${row.no}`}
                        style={{
                          width: 30, height: 30, display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                          borderRadius: 6, border: 'none', background: 'transparent',
                          color: 'var(--text-muted)', cursor: 'pointer', flexShrink: 0,
                        }}
                        onMouseEnter={e => { e.currentTarget.style.background = 'rgba(239,68,68,0.15)'; e.currentTarget.style.color = 'var(--danger)' }}
                        onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = 'var(--text-muted)' }}
                      >
                        <Trash2 size={13} />
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            )
          })}
        </tbody>
        {/* Baris Tambah — di bawah data terakhir */}
        {!isFiltering && canAdd && (
          <tbody>
            <tr
              onClick={onAddEmptyRow}
              style={{ cursor: 'pointer', borderTop: '1px dashed var(--border)' }}
              onMouseEnter={e => { (e.currentTarget as HTMLTableRowElement).style.background = 'rgba(59,130,246,0.06)' }}
              onMouseLeave={e => { (e.currentTarget as HTMLTableRowElement).style.background = 'transparent' }}
            >
              <td
                colSpan={cols.length + 1}
                style={{
                  padding: '10px 14px', fontSize: 13, fontWeight: 600,
                  color: 'var(--accent)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Plus size={14} />
                  Tambah baris
                </div>
              </td>
            </tr>
          </tbody>
        )}
      </table>
    </div>
  )
}
