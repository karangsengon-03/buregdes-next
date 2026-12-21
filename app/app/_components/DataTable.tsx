'use client'
// ─────────────────────────────────────────────
// Registra Desa — app/app/_components/DataTable.tsx (Fase 4)
// Tampilan Tabel: header kolom BEKU (label + nomor kolom), kolom No BEKU
// (kiri), kolom aksi BEKU di kanan (≥700px), semua latar sel OPAK, baris
// terkunci `--locked-row` + garis emas di tepi kiri, bayangan di tepi
// kolom beku saat digeser. Aksi baris 36×36: detail, riwayat (hanya
// ≥700px; di HP tersedia di panel detail), kunci, hapus.
//
// K1: status/toggle kunci memakai INDEKS ASLI baris (`indexOf`), bukan
// posisi di daftar yang sedang difilter. Bar "+ Tambah baris" TIDAK ada
// di sini lagi — satu bar di luar area geser dipasang oleh page.tsx.
// Lebar kolom dikunci (`table-layout:fixed` + colgroup) seperti sebelumnya.
// ─────────────────────────────────────────────

import { useState } from 'react'
import { History, LockKeyhole, Trash2, Maximize2 } from 'lucide-react'
import type { BookRow, HighlightPart, BookColumn } from '@/types'
import { Z } from '@/constants/z-index'
import { EditableCell } from './EditableCell'
import { SkeletonRow } from './SkeletonRow'

interface DataTableProps {
  cols:          BookColumn[]
  /** Baris yang ditampilkan (boleh hasil pencarian/filter). */
  rows:          BookRow[]
  loading?:      boolean
  /** Pencarian aktif → teks yang cocok ditandai. */
  isFiltering:   boolean
  isBookLocked:  boolean
  /** Indeks ASLI baris di daftar penuh (K1). */
  indexOf:       (row: BookRow) => number
  /** Kunci per-baris pada indeks ASLI. */
  isRowLocked:   (origIdx: number) => boolean
  /** `_id` baris yang baru ditambahkan — disorot sekali. */
  flashId?:      string | null
  onFlashEnd?:   () => void
  highlightText: (text: string) => HighlightPart[]
  onSaveCell:    (rowId: string, field: string, value: string | number) => Promise<void>
  onOpenDetail:     (row: BookRow) => void
  onOpenRowHistory: (row: BookRow) => void
  onToggleRowLock:  (origIdx: number) => void
  onRequestDelete:  (row: BookRow) => void
}

const ACTIONS_W = 168
const Z_VARS = {
  ['--z-frozen' as string]: Z.TABLE_FROZEN,
  ['--z-head' as string]:   Z.TABLE_HEAD,
  ['--z-corner' as string]: Z.TABLE_CORNER,
}

export function DataTable({
  cols, rows, loading = false, isFiltering, isBookLocked, indexOf, isRowLocked,
  flashId, onFlashEnd, highlightText, onSaveCell,
  onOpenDetail, onOpenRowHistory, onToggleRowLock, onRequestDelete,
}: DataTableProps) {
  const totalW = cols.reduce((s, c) => s + (c.w ?? 0), 0) + ACTIONS_W
  // bayangan di tepi kolom beku hanya saat tabel sudah digeser ke samping
  const [scrolledX, setScrolledX] = useState(false)

  return (
    <div
      className={`rg-tw${scrolledX ? ' sx' : ''}`}
      style={Z_VARS}
      onScroll={e => {
        const v = e.currentTarget.scrollLeft > 2
        setScrolledX(prev => (prev === v ? prev : v))
      }}
    >
      <table className="rg-tbl" style={{ minWidth: totalW }} aria-busy={loading || undefined}>
        {/* colgroup — kunci agar lebar kolom tidak bergerak saat input muncul */}
        <colgroup>
          {cols.map(col => (
            <col key={col.k} style={{ width: col.w ? `${col.w}px` : undefined }} />
          ))}
          <col className="ca" />
        </colgroup>
        <thead>
          {/* Label di atas, nomor kolom di bawah — beku sebagai satu unit */}
          <tr>
            {cols.map((col, ci) => (
              <th key={col.k} className={ci === 0 ? 's1' : undefined} scope="col">
                <span className="rg-thl">{col.l}</span>
                <span className="rg-thn" aria-hidden="true">{ci + 1}</span>
              </th>
            ))}
            <th className="sr" scope="col"><span className="rg-vh">Aksi</span></th>
          </tr>
        </thead>
        <tbody>
          {loading
            ? Array.from({ length: 5 }).map((_, i) => <SkeletonRow key={i} cols={cols} />)
            : rows.map((row, i) => {
              const origIdx   = indexOf(row)
              const rowLocked = origIdx >= 0 && isRowLocked(origIdx)
              const locked    = isBookLocked || rowLocked
              const no        = row.no ?? ''
              const flashing  = flashId != null && flashId === row._id

              return (
                <tr
                  key={row._id}
                  data-row-id={row._id}
                  className={[locked ? 'lk' : '', flashing ? 'rg-flash' : ''].filter(Boolean).join(' ') || undefined}
                  style={{ ['--i' as string]: Math.min(i, 14) }}
                  onAnimationEnd={e => { if (flashing && e.animationName === 'rg-fl') onFlashEnd?.() }}
                >
                  {cols.map((col, ci) => (
                    <EditableCell
                      key={col.k}
                      value={row[col.k] as string | number | undefined}
                      colKey={col.k}
                      colType={col.type}
                      rowId={row._id ?? ''}
                      readOnly={col.ro || locked}
                      isMatch={isFiltering}
                      ellipsis={!col.wrap}
                      frozen={ci === 0}
                      badge={col.k === 'no'}
                      highlightText={highlightText}
                      onSave={onSaveCell}
                    />
                  ))}
                  <td className="sr ro">
                    <div className="rg-ra">
                      <button type="button" onClick={() => onOpenDetail(row)}
                        aria-label={`Detail baris No. ${no}`} title="Detail baris">
                        <Maximize2 size={16} aria-hidden="true" />
                      </button>
                      <button type="button" className="h2" onClick={() => onOpenRowHistory(row)}
                        aria-label={`Riwayat baris No. ${no}`} title="Riwayat baris ini">
                        <History size={16} aria-hidden="true" />
                      </button>
                      {isBookLocked
                        ? <span className="sp" aria-hidden="true" />
                        : (
                          <button type="button" className={rowLocked ? 'on' : undefined}
                            onClick={() => onToggleRowLock(origIdx)}
                            aria-pressed={rowLocked}
                            aria-label={rowLocked ? `Buka kunci baris No. ${no}` : `Kunci baris No. ${no}`}
                            title={rowLocked ? 'Buka kunci baris' : 'Kunci baris'}>
                            <LockKeyhole size={16} aria-hidden="true" />
                          </button>
                        )}
                      {locked
                        ? <span className="sp" aria-hidden="true" />
                        : (
                          <button type="button" className="d" onClick={() => onRequestDelete(row)}
                            aria-label={`Hapus baris No. ${no}`} title="Hapus baris ini">
                            <Trash2 size={16} aria-hidden="true" />
                          </button>
                        )}
                    </div>
                  </td>
                </tr>
              )
            })}
        </tbody>
      </table>
    </div>
  )
}
