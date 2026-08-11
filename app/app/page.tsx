'use client'
// ─────────────────────────────────────────────
// BuRegDes Next — /app page (Session 12, refactored 2026-08)
// Perbaikan UX (sejak Session 12):
// - Format tabel standar: nomor kolom di bawah label header (seperti versi lama)
// - Teks data berwarna amber (#F59E0B) untuk keterbacaan lansia
// - Font tabel 14px (naik dari 13px)
// - Sub-header 2 baris: baris atas = judul buku, baris bawah = action buttons
// - Kolom Kepada/Dari/Ket sudah ada di A5-A6
//
// Refactoring 2026-08: file ini sebelumnya ~1050 baris, berisi
// definisi 7 komponen (ActionBtn, SkeletonRow, SkeletonCard,
// HighlightedText, EditableCell, CardEditModal, EntryCard) plus JSX
// tabel/toolbar besar inline. Semuanya dipindah ke app/app/_components/
// TANPA perubahan perilaku — file ini sekarang murni orchestrator:
// memegang semua hook/state/handler (satu-satunya tempat yang
// memanggil useBookData/useHistory/useLock/useSearch, supaya tidak
// ada listener Firebase terduplikasi), dan merender komponen yang
// menerima data lewat props.
// ─────────────────────────────────────────────

import { useState, useCallback, useEffect } from 'react'
import { Plus, BookOpen, WifiOff, RefreshCw, SearchX } from 'lucide-react'
import { useApp }            from '@/contexts/AppContext'
import { useBookData }       from '@/hooks/useBookData'
import { useSearch }         from '@/hooks/useSearch'
import { useHistory }        from '@/hooks/useHistory'
import { useLock }           from '@/hooks/useLock'
import { ConfirmDialog }     from '@/components/ui/ConfirmDialog'
import { ExportModal }       from '@/components/ui/ExportModal'
import { PrintModal }        from '@/components/ui/PrintModal'
import { HistoryDrawer }     from '@/components/ui/HistoryDrawer'
import { LockModal }         from '@/components/ui/LockModal'
import type { BookRow } from '@/types'
import type { ViewMode } from '@/types'
import type { LockModalMode } from '@/components/ui/LockModal'
import { createLogger } from '@/lib/logger'

import { SkeletonRow }   from './_components/SkeletonRow'
import { SkeletonCard }  from './_components/SkeletonCard'
import { SubHeader }     from './_components/SubHeader'
import { DataTable }     from './_components/DataTable'
import { EntryCard }     from './_components/EntryCard'
import { CardEditModal } from './_components/CardEditModal'

const log = createLogger('AppPage')

// ── Main page ─────────────────────────────────
export default function AppPage() {
  const {
    activeBook, activeYear, showToast, searchQuery, setSearchQuery,
    setSearchCounts,
  } = useApp()
  const { rows, status, error, addRow, updateCell, deleteRow } = useBookData(activeBook.id, activeYear)
  const { query, filteredResults, totalRows, isFiltering, highlightText } = useSearch(rows, activeBook.cols, searchQuery, setSearchQuery)

  // Fase audit 2026-08: sambungkan hasil pencarian ke AppContext agar
  // badge "x/y" di Header (mode search-open) menampilkan angka
  // sebenarnya, bukan hardcode 0/0 seperti sebelumnya. subHeader di
  // bawah (mode normal) sudah benar sejak awal — ini melengkapi badge
  // kedua yang terpisah, khusus saat kotak pencarian di Header aktif.
  useEffect(() => {
    setSearchCounts(filteredResults.length, totalRows)
  }, [filteredResults.length, totalRows, setSearchCounts])

  const { entries: histEntries, status: histStatus, logEdit } = useHistory(activeBook.id)
  const { isGlobalLocked, hasPin, unlockedSession, setPin, unlock, lock, toggleRowLock, isRowLocked, verifyMaster, setMasterHash } = useLock(activeYear)

  // Poin 1 & 3: tombol tambah baris tidak pernah dipengaruhi global lock
  // A5/A6 tidak punya global lock → selalu true
  // A1-A4: per Poin 3 (Opsi A), tambah baris bebas dari global lock juga
  const canAdd = true

  // isBookLocked: true hanya jika buku ini A1-A4 DAN global lock aktif
  // A5/A6 tidak punya global lock → selalu false
  const isBookLocked = ['A1','A2','A3','A4'].includes(activeBook.id) && isGlobalLocked

  const [viewMode, setViewMode] = useState<ViewMode>(() => {
    if (typeof window !== 'undefined') return (localStorage.getItem('brViewMode') as ViewMode) ?? 'table'
    return 'table'
  })
  const handleSetViewMode = (mode: ViewMode) => { setViewMode(mode); localStorage.setItem('brViewMode', mode) }

  const [confirmDelete, setConfirmDelete] = useState<BookRow | null>(null)
  const [deleting,      setDeleting]      = useState(false)
  const [exportOpen,    setExportOpen]    = useState(false)
  const [printOpen,     setPrintOpen]     = useState(false)
  const [histOpen,      setHistOpen]      = useState(false)
  const [lockOpen,      setLockOpen]      = useState(false)
  const [lockMode,      setLockMode]      = useState<LockModalMode>('set')
  const [cardEditRow,   setCardEditRow]   = useState<BookRow | null>(null)
  const [rowHistTarget, setRowHistTarget] = useState<BookRow | null>(null)

  // Fase audit 2026-08: sebelumnya kondisi 'relock' memanggil lock()
  // langsung di dalam JSX return lewat IIFE — pola tidak lazim yang
  // BISA terpanggil ulang setiap kali komponen re-render selama
  // kondisi lockMode==='relock' && lockOpen masih true (state lain di
  // komponen ini bisa berubah karena alasan sama sekali tidak
  // terkait, misalnya listener RTDB rows). lock() sendiri idempoten
  // secara data (baca-lalu-set locked:true), jadi tidak merusak data,
  // tapi tetap boros write ke Firebase dan berisiko flicker karena
  // tiap panggilan memicu ulang listener useLock.
  //
  // Sekarang dipakai useEffect dengan dependency eksplisit — effect
  // ini hanya jalan saat lockMode/lockOpen benar-benar BERUBAH jadi
  // kondisi 'relock' aktif, bukan di setiap render selama kondisi itu
  // masih true.
  useEffect(() => {
    if (lockMode !== 'relock' || !lockOpen) return
    let cancelled = false
    lock().then(() => {
      if (!cancelled) setLockOpen(false)
    }).catch(err => log.error('Gagal mengunci ulang (relock)', err))
    return () => { cancelled = true }
  }, [lockMode, lockOpen, lock])

  const openLock = useCallback(() => {
    if (!hasPin)              setLockMode('set')
    else if (isGlobalLocked)  setLockMode('unlock')
    else                      setLockMode('relock')
    setLockOpen(true)
  }, [hasPin, isGlobalLocked])

  // ── Custom event: sidebar buka modal dengan data lengkap ──
  useEffect(() => {
    const onPrint  = () => setPrintOpen(true)
    const onExport = () => setExportOpen(true)
    window.addEventListener('buregdes:openPrint',  onPrint)
    window.addEventListener('buregdes:openExport', onExport)
    return () => {
      window.removeEventListener('buregdes:openPrint',  onPrint)
      window.removeEventListener('buregdes:openExport', onExport)
    }
  }, [])

  const handleToggleRowLock = useCallback(async (ri: number) => {
    try {
      await toggleRowLock(activeBook.id, ri, activeYear)
    } catch (err) {
      log.error('Gagal mengubah kunci baris', err)
      showToast({ message: 'Gagal mengubah kunci baris', variant: 'error' })
    }
  }, [toggleRowLock, activeBook.id, activeYear, showToast])

  // Tambah baris kosong langsung tanpa form
  const handleAddEmptyRow = useCallback(async () => {
    try {
      await addRow({})
      showToast({ message: 'Baris baru ditambahkan', variant: 'success', duration: 1200 })
    } catch (err) {
      log.error('Gagal menambah baris', err)
      showToast({ message: 'Gagal menambah baris', variant: 'error' })
    }
  }, [addRow, showToast])

  const handleUpdateCell = useCallback(async (rowId: string, field: string, value: string | number) => {
    const ri    = rows.findIndex(r => r._id === rowId)
    const col   = activeBook.cols.find(c => c.k === field)
    const label = col?.l ?? field
    try {
      await updateCell(rowId, field, value)
      showToast({ message: 'Perubahan tersimpan', variant: 'success', duration: 1500 })
      if (ri >= 0) {
        // rowUid (lihat useBookData) dikirim bersama supaya riwayat tetap
        // terhubung ke baris yang benar meski baris lain dihapus setelahnya
        logEdit({
          bookId: activeBook.id, ri, rowUid: rows[ri]?.rowUid,
          key: field, colLabel: label, newVal: value,
        }).catch(err => log.error('Gagal mencatat riwayat edit dari page', err))
      }
    } catch (err) {
      log.error('Gagal menyimpan perubahan cell', { rowId, field, err })
      showToast({ message: 'Gagal menyimpan perubahan', variant: 'error' })
    }
  }, [updateCell, showToast, rows, activeBook, logEdit])

  const handleDeleteConfirm = useCallback(async () => {
    if (!confirmDelete?._id) return
    setDeleting(true)
    try {
      await deleteRow(confirmDelete._id)
      showToast({ message: `Baris No. ${confirmDelete.no} dihapus`, variant: 'success' })
      setConfirmDelete(null)
    } catch (err) {
      log.error('Gagal menghapus baris', { rowId: confirmDelete._id, err })
      showToast({ message: 'Gagal menghapus baris', variant: 'error' })
    } finally { setDeleting(false) }
  }, [confirmDelete, deleteRow, showToast])

  const filteredRows = filteredResults.map(r => r.row)
  const displayRows  = isFiltering ? filteredRows : rows

  // ── Sub-header: dirender di SEMUA cabang return (loading, error,
  // empty, no-results, main) — persis seperti sebelum refactoring.
  const lockButtonProps = !['A5','A6'].includes(activeBook.id) ? {
    onOpen: openLock,
    isGlobalLocked,
    unlockedSession,
    hasPin,
  } : null

  const subHeader = (
    <SubHeader
      viewMode={viewMode}
      onSetViewMode={handleSetViewMode}
      onOpenHistory={() => { setRowHistTarget(null); setHistOpen(true) }}
      hasHistoryEntries={histEntries.length > 0}
      lockButton={lockButtonProps}
      isFiltering={isFiltering}
      filteredCount={filteredResults.length}
      totalCount={totalRows}
    />
  )

  // ── Loading ───────────────────────────────
  if (status === 'loading' || status === 'idle') {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
        {subHeader}
        {viewMode === 'card' ? (
          // Fase audit 2026-08: sebelumnya loading state SELALU
          // menampilkan skeleton tabel meski user sedang di Card View
          // — SkeletonCard sudah ditulis lengkap tapi tidak pernah
          // disambungkan. Sekarang skeleton mengikuti viewMode aktif,
          // konsisten dengan Main content di bawah yang juga bercabang
          // table/card.
          <div style={{ flex: 1, overflowY: 'auto' }}>
            <div style={{ padding: '12px', display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 10 }}>
              {Array.from({ length: 6 }).map((_, i) => <SkeletonCard key={i} />)}
            </div>
          </div>
        ) : (
          <div style={{ flex: 1, overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 400 }}>
              <thead>
                <tr style={{ background: 'var(--bg-table-head)', borderBottom: '2px solid var(--border)' }}>
                  {activeBook.cols.map(col => (
                    <th key={col.k} style={{ padding: '8px 12px', textAlign: 'left', fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', width: col.w ?? undefined }}>{col.l}</th>
                  ))}
                  <th style={{ width: 110 }} />
                </tr>
              </thead>
              <tbody>{Array.from({ length: 5 }).map((_, i) => <SkeletonRow key={i} cols={activeBook.cols} />)}</tbody>
            </table>
          </div>
        )}
      </div>
    )
  }

  // ── Error ─────────────────────────────────
  if (status === 'error') {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
        {subHeader}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 10 }}>
          <WifiOff size={32} style={{ color: 'var(--danger)', opacity: 0.6 }} />
          <p style={{ fontSize: 14, color: 'var(--text-secondary)', margin: 0, textAlign: 'center' }}>
            Gagal memuat data<br /><span style={{ fontSize: 12, color: 'var(--text-muted)' }}>{error}</span>
          </p>
          <button onClick={() => window.location.reload()} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 16px', borderRadius: 'var(--radius-md)', fontSize: 13, fontWeight: 600, background: 'var(--accent)', color: '#fff', border: 'none', cursor: 'pointer' }}>
            <RefreshCw size={14} /> Coba lagi
          </button>
        </div>
      </div>
    )
  }

  // ── Empty ─────────────────────────────────
  if (rows.length === 0) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
        {subHeader}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 12, padding: 24 }}>
          <div style={{ width: 52, height: 52, borderRadius: 14, background: 'var(--accent-subtle)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <BookOpen size={24} style={{ color: 'var(--accent)' }} />
          </div>
          <div style={{ textAlign: 'center' }}>
            <p style={{ fontSize: 15, fontWeight: 700, color: 'var(--text-primary)', margin: '0 0 4px' }}>Belum ada entri</p>
            <p style={{ fontSize: 13, color: 'var(--text-muted)', margin: 0 }}>{activeBook.kode} · TA {activeYear}</p>
          </div>
          {canAdd && (
            <button onClick={handleAddEmptyRow} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '9px 20px', borderRadius: 'var(--radius-md)', fontSize: 14, fontWeight: 700, background: 'var(--accent)', color: '#fff', border: 'none', cursor: 'pointer' }}>
              <Plus size={15} /> Tambah Baris Pertama
            </button>
          )}
        </div>

      </div>
    )
  }

  // ── No search results ─────────────────────
  if (isFiltering && filteredRows.length === 0) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
        {subHeader}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
          <SearchX size={28} style={{ color: 'var(--text-muted)', opacity: 0.5 }} />
          <p style={{ fontSize: 14, color: 'var(--text-secondary)', margin: 0 }}>Tidak ditemukan untuk &quot;{query}&quot;</p>
        </div>
      </div>
    )
  }

  // ── Main content ──────────────────────────
  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      {subHeader}

      {/* ── TABLE VIEW ── */}
      {viewMode === 'table' && (
        <DataTable
          cols={activeBook.cols}
          rows={displayRows}
          isFiltering={isFiltering}
          isBookLocked={isBookLocked}
          canAdd={canAdd}
          isRowLocked={(rowIdx) => isRowLocked(activeBook.id, rowIdx)}
          highlightText={highlightText}
          onSaveCell={handleUpdateCell}
          onOpenRowHistory={(row) => { setRowHistTarget(row); setHistOpen(true) }}
          onToggleRowLock={handleToggleRowLock}
          onRequestDelete={(row) => setConfirmDelete(row)}
          onAddEmptyRow={handleAddEmptyRow}
        />
      )}

      {/* ── CARD VIEW ── */}
      {viewMode === 'card' && (
        <div style={{ flex: 1, overflowY: 'auto' }}>
          <div style={{ padding: '12px', display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 10 }}>
            {displayRows.map((row, rowIdx) => {
              const rowLocked = isRowLocked(activeBook.id, rowIdx)
              const isMatch   = isFiltering && filteredResults.some(r => r.row._id === row._id)
              return (
                <EntryCard
                  key={row._id} row={row} rowIdx={rowIdx} cols={activeBook.cols}
                  isLocked={rowLocked} globalLocked={isBookLocked} isMatch={isMatch}
                  highlightText={highlightText}
                  onEdit={r => setCardEditRow(r)}
                  onDelete={r => setConfirmDelete(r)}
                  onToggleLock={handleToggleRowLock}
                />
              )
            })}
          </div>

        </div>
      )}

      {/* ── Modals ── */}
      <ConfirmDialog
        open={!!confirmDelete} title="Hapus Baris"
        message={`Yakin ingin menghapus baris No. ${confirmDelete?.no}? Data yang dihapus tidak bisa dikembalikan.`}
        confirmLabel="Hapus" onConfirm={handleDeleteConfirm} onCancel={() => setConfirmDelete(null)} loading={deleting}
      />
      <ExportModal open={exportOpen} book={activeBook} rows={rows} year={activeYear} onClose={() => setExportOpen(false)} />
      <PrintModal open={printOpen} book={activeBook} rows={rows} filtered={filteredRows} year={activeYear} isFiltering={isFiltering} onClose={() => setPrintOpen(false)} />
      <HistoryDrawer
        open={histOpen}
        entries={rowHistTarget
          ? histEntries.filter(e => rows[e.ri]?._id === rowHistTarget._id)
          : histEntries
        }
        status={histStatus}
        bookName={rowHistTarget
          ? `${activeBook.kode} — Baris No. ${rowHistTarget.no}`
          : `${activeBook.kode} — ${activeBook.judul}`
        }
        onClose={() => { setHistOpen(false); setRowHistTarget(null) }}
        rows={rows}
      />
      {lockMode !== 'relock' && (
        <LockModal open={lockOpen} mode={lockMode} onClose={() => setLockOpen(false)} onSetPin={setPin} onUnlock={unlock} onVerifyMaster={verifyMaster} onSetMaster={setMasterHash} />
      )}
      {cardEditRow && (
        <CardEditModal
          key={cardEditRow._id}
          open={!!cardEditRow} row={cardEditRow} cols={activeBook.cols}
          locked={isRowLocked(activeBook.id, rows.findIndex(r => r._id === cardEditRow._id))}
          onClose={() => setCardEditRow(null)} onSave={handleUpdateCell}
        />
      )}
    </div>
  )
}
