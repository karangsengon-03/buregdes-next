'use client'
// ─────────────────────────────────────────────
// Registra Desa — app/app/_components/BookHeader.tsx (Fase 4)
// Header halaman buku (menggantikan SubHeader): ikon buku berwarna +
// judul + kode + "TA {tahun} · N entri"; pemilih Tabel/Kartu
// (`brViewMode` dipertahankan, state di page.tsx), Riwayat, Kunci buku
// (hanya buku yang punya kunci buku: A.1–A.4 — `lockButton` null untuk
// A.5/A.6), serta pintasan Cetak dan Export yang membuka modal yang ada.
// ─────────────────────────────────────────────

import { BookOpen, Table2, LayoutGrid, History, Lock, Unlock, Printer, FileSpreadsheet } from 'lucide-react'
import type { BookDef, ViewMode } from '@/types'
import { bookColorVar } from '@/lib/bookView'

interface BookHeaderProps {
  book:             BookDef
  year:             string
  /** null selama memuat. */
  count:            number | null
  viewMode:         ViewMode
  onSetViewMode:    (mode: ViewMode) => void
  onOpenHistory:    () => void
  hasHistoryEntries: boolean
  /** null berarti tombol kunci disembunyikan sepenuhnya (A5/A6 tidak punya kunci buku). */
  lockButton: {
    onOpen:          () => void
    isGlobalLocked:  boolean
    unlockedSession: boolean
    hasPin:          boolean
  } | null
  onOpenPrint:      () => void
  onOpenExport:     () => void
}

export function BookHeader({
  book, year, count, viewMode, onSetViewMode, onOpenHistory, hasHistoryEntries,
  lockButton, onOpenPrint, onOpenExport,
}: BookHeaderProps) {
  const lockTitle = lockButton
    ? lockButton.isGlobalLocked ? 'Terkunci — ketuk untuk buka'
      : lockButton.unlockedSession ? 'Kunci sekarang'
      : lockButton.hasPin ? 'Set PIN / Kunci' : 'Set PIN Kunci'
    : ''

  return (
    <div className="rg-ph">
      <span className="rg-bk lg" style={{ ['--bc' as string]: bookColorVar(book.id) }} aria-hidden="true">
        <BookOpen size={22} />
      </span>
      <div className="rg-pt">
        <h1>{book.judul}</h1>
        <p>
          <span className="rg-cc">{book.kode}</span>
          {book.shortName && <span>{book.shortName}</span>}
          <span>TA {year}{count !== null ? ` · ${count} entri` : ''}</span>
        </p>
      </div>
      <div className="rg-pa">
        <div
          role="group" aria-label="Tampilan data"
          className="rg-seg v" style={{ ['--i' as string]: viewMode === 'card' ? 1 : 0 }}
        >
          <button type="button" className={viewMode === 'table' ? 'on' : ''} aria-pressed={viewMode === 'table'}
            onClick={() => onSetViewMode('table')} title="Tampilan Tabel" aria-label="Tampilan Tabel">
            <Table2 size={16} aria-hidden="true" /><span className="lbl">Tabel</span>
          </button>
          <button type="button" className={viewMode === 'card' ? 'on' : ''} aria-pressed={viewMode === 'card'}
            onClick={() => onSetViewMode('card')} title="Tampilan Kartu" aria-label="Tampilan Kartu">
            <LayoutGrid size={16} aria-hidden="true" /><span className="lbl">Kartu</span>
          </button>
        </div>
        <button type="button" className={`rg-btn sq${hasHistoryEntries ? ' w' : ''}`}
          onClick={onOpenHistory} title="Riwayat edit" aria-label="Riwayat edit">
          <History size={18} aria-hidden="true" />
        </button>
        {lockButton && (
          <button type="button" className={`rg-btn sq${lockButton.isGlobalLocked ? ' w' : ''}`}
            onClick={lockButton.onOpen} title={lockTitle} aria-label={lockTitle}>
            {lockButton.isGlobalLocked || lockButton.unlockedSession
              ? <Lock size={18} aria-hidden="true" />
              : <Unlock size={18} aria-hidden="true" />}
          </button>
        )}
        <button type="button" className="rg-btn sq" onClick={onOpenPrint} title="Cetak" aria-label="Cetak">
          <Printer size={18} aria-hidden="true" />
        </button>
        <button type="button" className="rg-btn sq" onClick={onOpenExport} title="Export / Backup" aria-label="Export / Backup">
          <FileSpreadsheet size={18} aria-hidden="true" />
        </button>
      </div>
    </div>
  )
}
