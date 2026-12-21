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

import { useState, useCallback, useEffect, useMemo } from 'react'
import { Plus, BookOpen, WifiOff, RefreshCw, SearchX } from 'lucide-react'
import { useApp }            from '@/contexts/AppContext'
import { useBookData }       from '@/hooks/useBookData'
import { useSearch }         from '@/hooks/useSearch'
import { useHistory, useRowHistory } from '@/hooks/useHistory'
import { useLock }           from '@/hooks/useLock'
import { ConfirmDialog }     from '@/components/ui/ConfirmDialog'
import { ExportModal }       from '@/components/ui/ExportModal'
import { PrintModal }        from '@/components/ui/PrintModal'
import { SubRowDialog }      from '@/components/ui/SubRowDialog'
import { HistoryDrawer }     from '@/components/ui/HistoryDrawer'
import { LockModal }         from '@/components/ui/LockModal'
import type { BookRow } from '@/types'
import type { ViewMode } from '@/types'
import type { LockModalMode } from '@/components/ui/LockModal'
import type { AuditEntry } from '@/lib/audit'
import type { RestoreResult } from '@/lib/backupRestore'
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
    setSearchCounts, requestedModal, clearRequestedModal,
  } = useApp()
  const { rows, status, error, addRow, addSubRow, updateCell, deleteRow } = useBookData(activeBook.id, activeYear)
  const { query, filteredResults, totalRows, isFiltering, highlightText } = useSearch(rows, activeBook.cols, searchQuery, setSearchQuery)

  // Fase audit 2026-08: sambungkan hasil pencarian ke AppContext agar
  // badge "x/y" di Header (mode search-open) menampilkan angka
  // sebenarnya, bukan hardcode 0/0 seperti sebelumnya. subHeader di
  // bawah (mode normal) sudah benar sejak awal — ini melengkapi badge
  // kedua yang terpisah, khusus saat kotak pencarian di Header aktif.
  useEffect(() => {
    setSearchCounts(filteredResults.length, totalRows)
  }, [filteredResults.length, totalRows, setSearchCounts])

  const { entries: histEntries, legacyEntries, status: histStatus, logAction } = useHistory(activeBook.id, activeYear)
  const {
    isGlobalLocked, hasPin, unlockedSession, setPin, unlock, lock,
    toggleRowLock, isRowLocked, migrateLegacyLocks, verifyMaster, setMasterHash,
  } = useLock(activeYear)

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
  const [histOpen,      setHistOpen]      = useState(false)
  const [lockOpen,      setLockOpen]      = useState(false)
  const [lockMode,      setLockMode]      = useState<LockModalMode>('set')
  const [cardEditRow,   setCardEditRow]   = useState<BookRow | null>(null)
  const [rowHistTarget, setRowHistTarget] = useState<BookRow | null>(null)
  const [subRowOpen,    setSubRowOpen]    = useState(false)
  const [addingSub,     setAddingSub]     = useState(false)
  const [restoreTarget, setRestoreTarget] = useState<AuditEntry | null>(null)
  const [restoring,     setRestoring]     = useState(false)

  // Riwayat per-baris (berdasar rowUid, dibaca dari auditRow/…) — hanya
  // berlangganan saat laci riwayat dibuka untuk satu baris.
  const rowHist = useRowHistory(
    activeBook.id, activeYear, histOpen ? rowHistTarget?.rowUid : null, legacyEntries,
  )

  // Migrasi sekali jalan: kunci baris lama (berbasis posisi) → rowUid.
  // Baru dijalankan setelah SEMUA baris punya rowUid (backfill di useBookData).
  const rowsReadyForLockMigration = status === 'ready' && rows.length > 0 && rows.every(r => !!r.rowUid)
  useEffect(() => {
    if (!rowsReadyForLockMigration) return
    migrateLegacyLocks(activeBook.id, rows).catch(err => log.error('Gagal migrasi kunci baris', err))
  }, [rowsReadyForLockMigration, rows, activeBook.id, migrateLegacyLocks])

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

  // ── Sidebar meminta modal lewat AppContext (bukan window event) ──
  // Dibuka secara turunan (derived) dari requestedModal; saat ditutup,
  // permintaan dihapus supaya tidak terbuka ulang.
  const exportVisible = requestedModal === 'export'
  const printVisible  = requestedModal === 'print'
  const closeExport = clearRequestedModal
  const closePrint   = clearRequestedModal

  const handleToggleRowLock = useCallback(async (row: BookRow) => {
    if (!row.rowUid) {
      showToast({ message: 'Baris sedang disiapkan, coba lagi sebentar', variant: 'warning' })
      return
    }
    try {
      await toggleRowLock(activeBook.id, row.rowUid, activeYear)
    } catch (err) {
      log.error('Gagal mengubah kunci baris', err)
      showToast({ message: 'Gagal mengubah kunci baris', variant: 'error' })
    }
  }, [toggleRowLock, activeBook.id, activeYear, showToast])

  const PENDING_MSG = 'Tersimpan di perangkat, belum terkirim ke server. Jangan tutup aplikasi sampai online.'

  // Tambah baris kosong langsung tanpa form
  const handleAddEmptyRow = useCallback(async () => {
    try {
      const res = await addRow({})
      if (res.result === 'pending') {
        showToast({ message: PENDING_MSG, variant: 'warning', duration: 5000 })
      } else {
        showToast({ message: 'Baris baru ditambahkan', variant: 'success', duration: 1200 })
      }
      logAction({
        action: 'add', bookId: activeBook.id, year: activeYear,
        rowUid: res.rowUid, rowNo: res.no,
      }).catch(err => log.error('Gagal mencatat riwayat tambah baris', err))
    } catch (err) {
      log.error('Gagal menambah baris', err)
      showToast({ message: 'Gagal menambah baris', variant: 'error' })
    }
  }, [addRow, showToast, logAction, activeBook.id, activeYear])

  // Melempar error bila gagal (CardEditModal mengandalkan ini untuk menandai field gagal).
  // Tambah baris sub-nomor (mis. 200a) di bawah nomor yang dipilih pengguna
  const handleAddSubRow = useCallback(async (base: number) => {
    setAddingSub(true)
    try {
      const res = await addSubRow(base)
      showToast(res.result === 'pending'
        ? { message: PENDING_MSG, variant: 'warning', duration: 5000 }
        : { message: `Baris ${res.no} ditambahkan`, variant: 'success', duration: 1500 })
      logAction({
        action: 'add', bookId: activeBook.id, year: activeYear,
        rowUid: res.rowUid, rowNo: res.no,
      }).catch(err => log.error('Gagal mencatat riwayat tambah sub-nomor', err))
      setSubRowOpen(false)
    } catch (err) {
      log.error('Gagal menambah baris sub-nomor', err)
      showToast({ message: err instanceof Error ? err.message : 'Gagal menambah baris', variant: 'error' })
    } finally { setAddingSub(false) }
  }, [addSubRow, showToast, logAction, activeBook.id, activeYear])

  const handleUpdateCell = useCallback(async (rowId: string, field: string, value: string | number) => {
    const ri  = rows.findIndex(r => r._id === rowId)
    const row = ri >= 0 ? rows[ri] : undefined
    const col   = activeBook.cols.find(c => c.k === field)
    const label = col?.l ?? field
    if (!row) {
      showToast({ message: 'Baris tidak ditemukan — data mungkin berubah di perangkat lain', variant: 'error' })
      throw new Error('row-not-found')
    }
    // Pagar terakhir: UI sudah menonaktifkan sel terkunci, tapi jangan
    // bergantung pada UI saja (mis. data berubah saat editor sedang terbuka).
    if (isBookLocked || isRowLocked(activeBook.id, row.rowUid)) {
      showToast({ message: 'Baris/buku ini sedang dikunci', variant: 'warning' })
      throw new Error('row-locked')
    }
    const oldVal = row[field]
    try {
      const result = await updateCell(rowId, field, value, row.rowUid)
      if (result === 'pending') {
        showToast({ message: PENDING_MSG, variant: 'warning', duration: 5000 })
      } else {
        showToast({ message: 'Perubahan tersimpan', variant: 'success', duration: 1500 })
      }
      logAction({
        action: 'edit', bookId: activeBook.id, year: activeYear,
        rowUid: row.rowUid, rowNo: row.no,
        key: field, colLabel: label,
        oldVal: oldVal === undefined ? null : oldVal, newVal: value,
      }).catch(err => log.error('Gagal mencatat riwayat edit dari page', err))
    } catch (err) {
      log.error('Gagal menyimpan perubahan cell', { rowId, field, err })
      showToast({
        message: err instanceof Error && err.message.startsWith('Baris sudah berubah')
          ? err.message : 'Gagal menyimpan perubahan',
        variant: 'error',
      })
      throw err
    }
  }, [updateCell, showToast, rows, activeBook, activeYear, isBookLocked, isRowLocked, logAction])

  const handleDeleteConfirm = useCallback(async () => {
    if (!confirmDelete?._id) return
    if (isBookLocked || isRowLocked(activeBook.id, confirmDelete.rowUid)) {
      showToast({ message: 'Baris/buku ini sedang dikunci', variant: 'warning' })
      setConfirmDelete(null)
      return
    }
    setDeleting(true)
    try {
      // Salinan baris disimpan ke riwayat SEBELUM dihapus → bisa dipulihkan.
      const snapshot: Record<string, string | number> = {}
      Object.entries(confirmDelete).forEach(([k, v]) => {
        if (k !== '_id' && (typeof v === 'string' || typeof v === 'number')) snapshot[k] = v
      })
      const res = await deleteRow(confirmDelete._id)
      showToast(res === 'pending'
        ? { message: PENDING_MSG, variant: 'warning', duration: 5000 }
        : { message: `Baris No. ${confirmDelete.no} dihapus`, variant: 'success' })
      logAction({
        action: 'delete', bookId: activeBook.id, year: activeYear,
        rowUid: confirmDelete.rowUid, rowNo: confirmDelete.no, snapshot,
      }).catch(err => log.error('Gagal mencatat riwayat hapus baris', err))
      setConfirmDelete(null)
    } catch (err) {
      log.error('Gagal menghapus baris', { rowId: confirmDelete._id, err })
      showToast({ message: 'Gagal menghapus baris', variant: 'error' })
    } finally { setDeleting(false) }
  }, [confirmDelete, deleteRow, showToast, logAction, activeBook.id, activeYear, isBookLocked, isRowLocked])

  // Pulihkan baris terhapus dari snapshot riwayat sebagai baris BARU di akhir buku.
  const handleRestoreConfirm = useCallback(async () => {
    const entry = restoreTarget
    if (!entry?.snapshot) return
    if (entry.rowUid && rows.some(r => r.rowUid === entry.rowUid)) {
      showToast({ message: 'Baris ini sudah ada (sudah dipulihkan sebelumnya)', variant: 'warning' })
      setRestoreTarget(null)
      return
    }
    setRestoring(true)
    try {
      const data: Record<string, string | number> = { ...entry.snapshot }
      delete data.no
      delete data._id
      if (entry.rowUid) data.rowUid = entry.rowUid
      const res = await addRow(data)
      showToast(res.result === 'pending'
        ? { message: PENDING_MSG, variant: 'warning', duration: 5000 }
        : { message: `Baris dipulihkan sebagai No. ${res.no}`, variant: 'success' })
      logAction({
        action: 'restore', bookId: activeBook.id, year: activeYear,
        rowUid: res.rowUid, rowNo: res.no,
        note: `Memulihkan baris No. ${entry.rowNo ?? '?'} yang terhapus`,
      }).catch(err => log.error('Gagal mencatat riwayat pemulihan baris', err))
      setRestoreTarget(null)
    } catch (err) {
      log.error('Gagal memulihkan baris', err)
      showToast({ message: 'Gagal memulihkan baris', variant: 'error' })
    } finally { setRestoring(false) }
  }, [restoreTarget, rows, addRow, showToast, logAction, activeBook.id, activeYear])

  // Restore JSON dari ExportModal → satu entri audit per buku yang ditimpa.
  const handleBackupRestored = useCallback((result: RestoreResult, fileName: string) => {
    result.booksRestored.forEach(bookId => {
      logAction({
        action: 'restore', bookId, year: result.year,
        note: `Restore dari file ${fileName} (menimpa seluruh data buku)`,
      }).catch(err => log.error('Gagal mencatat riwayat restore backup', err))
    })
  }, [logAction])

  const filteredRows = filteredResults.map(r => r.row)
  const displayRows  = isFiltering ? filteredRows : rows
  const matchedIds   = useMemo(
    () => new Set(filteredResults.map(r => r.row._id)),
    [filteredResults],
  )

  // Modal dirender di SEMUA cabang return (bukan hanya tampilan utama) —
  // supaya Export/Print dari sidebar tetap berfungsi saat buku kosong,
  // sedang memuat, atau gagal dimuat (mis. untuk backup/restore).
  const modals = (
    <>
      <ConfirmDialog
        open={!!confirmDelete} title="Hapus Baris"
        message={`Yakin ingin menghapus baris No. ${confirmDelete?.no}? Salinan baris disimpan di Riwayat sehingga bisa dipulihkan.`}
        confirmLabel="Hapus" onConfirm={handleDeleteConfirm} onCancel={() => setConfirmDelete(null)} loading={deleting}
      />
      <ConfirmDialog
        open={!!restoreTarget} title="Pulihkan Baris"
        message={`Pulihkan baris No. ${restoreTarget?.rowNo ?? ''} sebagai baris baru di akhir buku?`}
        confirmLabel="Pulihkan" onConfirm={handleRestoreConfirm} onCancel={() => setRestoreTarget(null)} loading={restoring}
      />
      {subRowOpen && (
        <SubRowDialog open rows={rows} loading={addingSub} onSubmit={handleAddSubRow} onClose={() => setSubRowOpen(false)} />
      )}
      <ExportModal open={exportVisible} book={activeBook} rows={rows} year={activeYear} onClose={closeExport} onRestored={handleBackupRestored} />
      <PrintModal open={printVisible} book={activeBook} rows={rows} filtered={filteredRows} year={activeYear} isFiltering={isFiltering} onClose={closePrint} />
      <HistoryDrawer
        open={histOpen}
        entries={rowHistTarget ? rowHist.entries : histEntries}
        status={rowHistTarget ? rowHist.status : histStatus}
        bookName={rowHistTarget
          ? `${activeBook.kode} — Baris No. ${rowHistTarget.no}`
          : `${activeBook.kode} — ${activeBook.judul}`
        }
        onClose={() => { setHistOpen(false); setRowHistTarget(null) }}
        rows={rows}
        onRestoreRow={isBookLocked ? undefined : (entry) => setRestoreTarget(entry)}
      />
      {lockMode !== 'relock' && (
        <LockModal open={lockOpen} mode={lockMode} onClose={() => setLockOpen(false)} onSetPin={setPin} onUnlock={unlock} onVerifyMaster={verifyMaster} onSetMaster={setMasterHash} />
      )}
      {cardEditRow && (
        <CardEditModal
          key={cardEditRow._id}
          open={!!cardEditRow} row={cardEditRow} cols={activeBook.cols}
          locked={isBookLocked || isRowLocked(activeBook.id, cardEditRow.rowUid)}
          onClose={() => setCardEditRow(null)} onSave={handleUpdateCell}
        />
      )}
    </>
  )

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
      onAddSubRow={status === 'ready' && rows.length > 0 ? () => setSubRowOpen(true) : undefined}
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
        {modals}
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
        {modals}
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
        {modals}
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
        {modals}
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
          isRowLocked={(row) => isRowLocked(activeBook.id, row.rowUid)}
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
              const rowLocked = isRowLocked(activeBook.id, row.rowUid)
              const isMatch   = isFiltering && matchedIds.has(row._id)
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

      {modals}
    </div>
  )
}
