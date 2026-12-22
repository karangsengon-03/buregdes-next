'use client'
// ─────────────────────────────────────────────
// Registra Desa — /app page = halaman buku (redesain Fase 4)
// Orchestrator: SATU-SATUNYA tempat yang memanggil useBookData/useHistory/
// useLock/useSearch (supaya tidak ada listener Firebase terduplikasi);
// komponen di ./_components menerima data lewat props.
//
// Fase 4:
// - Header halaman buku (ikon berwarna, judul, kode, TA · N entri, Tabel/
//   Kartu, Riwayat, Kunci buku A.1–A.4, Cetak, Export), kartu ringkasan +
//   grafik bulanan, kotak cari (Ctrl+K) + filter Semua/Terkunci.
// - K1: status/toggle kunci baris memakai INDEKS ASLI baris di daftar penuh
//   (lib/bookView.ts), bukan posisi di daftar terfilter.
// - SATU bar "+ Tambah baris" di luar area geser (tabel & kartu); hilang
//   saat pencarian/filter aktif. Panel detail baris menggantikan CardEditModal.
// - Animasi masuk hanya saat pindah buku/tahun/tampilan/filter (EnterFx dengan
//   key stabil) — tambah/hapus/edit/kunci/ketik TIDAK memutar ulang.
// Logika bisnis (kunci & PIN, riwayat, edit inline, hapus, ekspor, cetak)
// tidak berubah. K2/B4: tanpa filter "Belum lengkap" dan kartu "Data lengkap %".
// ─────────────────────────────────────────────

import { useState, useCallback, useEffect, useMemo, useRef, type ReactNode } from 'react'
import { Plus, BookOpen, WifiOff, RefreshCw, SearchX } from 'lucide-react'
import { useApp }            from '@/contexts/AppContext'
import { isRowFilled } from '@/lib/rows'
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
import {
  buildOriginalIndexMap, originalIndexOf, filterByLock, countLockedRows,
  pickTitleColumn, type LockFilter,
} from '@/lib/bookView'

import { SkeletonCard }   from './_components/SkeletonCard'
import { BookHeader }     from './_components/BookHeader'
import { BookStats }      from './_components/BookStats'
import { BookToolbar }    from './_components/BookToolbar'
import { BookStatsSkeleton, BookToolbarSkeleton } from './_components/BookSkeleton'
import { DataTable }      from './_components/DataTable'
import { EntryCard }      from './_components/EntryCard'
import { AddRowBar, ADD_LOCKED_HINT } from './_components/AddRowBar'
import { StateBlock }     from './_components/StateBlock'
import { EnterFx }        from './_components/EnterFx'
import { RowDetailPanel } from './_components/RowDetailPanel'

const log = createLogger('AppPage')

// ── Main page ─────────────────────────────────
export default function AppPage() {
  const {
    activeBook, activeYear, showToast, searchQuery, setSearchQuery,
    setSearchCounts, pendingDialog, clearPendingDialog,
  } = useApp()
  const { rows, status, error, addRow, addSubRow, updateCell, deleteRow } = useBookData(activeBook.id, activeYear)
  const { query, filteredResults, totalRows, isFiltering, highlightText } = useSearch(rows, activeBook.cols, searchQuery, setSearchQuery)

  // Hasil pencarian tetap disalurkan ke AppContext (filteredCount/totalCount) —
  // kontrak konteks tidak berubah walau kotak cari kini ada di halaman ini.
  useEffect(() => {
    setSearchCounts(filteredResults.length, totalRows)
  }, [filteredResults.length, totalRows, setSearchCounts])

  const { entries: histEntries, legacyEntries, status: histStatus, logAction } = useHistory(activeBook.id, activeYear)
  const {
    isGlobalLocked, hasPin, unlockedSession, setPin, unlock, lock,
    toggleRowLock, isRowLocked, migrateLegacyLocks, verifyMaster, setMasterHash,
  } = useLock(activeYear)

  // Tombol tambah baris selalu TERSEDIA (A5/A6 tidak punya kunci global).
  // Fase 8 (WP-A2 / D2): untuk A1–A4, saat kunci buku (global) aktif tombolnya
  // NONAKTIF (lihat `isBookLocked` di bawah) — sebelumnya tetap aktif walau sel,
  // panel, dan aksi baris sudah terkunci (perilaku v1.x tidak terverifikasi).
  const canAdd = true

  // isBookLocked: true hanya jika buku ini A1-A4 DAN global lock aktif
  // A5/A6 tidak punya global lock → selalu false
  const isBookLocked = ['A1','A2','A3','A4'].includes(activeBook.id) && isGlobalLocked

  const [viewMode, setViewMode] = useState<ViewMode>(() => {
    if (typeof window !== 'undefined') return (localStorage.getItem('brViewMode') as ViewMode) ?? 'table'
    return 'table'
  })
  const handleSetViewMode = (mode: ViewMode) => { setViewMode(mode); localStorage.setItem('brViewMode', mode) }

  // Filter cepat Semua/Terkunci. Direset saat pindah buku (render-phase, pola
  // "menyesuaikan state saat prop berubah") — pencarian direset di efek bawah.
  const [lockFilter,  setLockFilter]  = useState<LockFilter>('all')
  const [filterBook,  setFilterBook]  = useState(activeBook.id)
  if (filterBook !== activeBook.id) { setFilterBook(activeBook.id); setLockFilter('all') }
  useEffect(() => { setSearchQuery('') }, [activeBook.id, setSearchQuery])

  const [confirmDelete, setConfirmDelete] = useState<BookRow | null>(null)
  const [deleting,      setDeleting]      = useState(false)
  // Fase 3 (K7): Cetak/Export yang dipicu dari halaman lain (mis. Pengaturan)
  // menitipkan `pendingDialog` di AppContext lalu pindah ke /app. Halaman ini
  // baru mount saat itu, jadi cukup dibaca sebagai nilai awal state; listener
  // event di bawah tetap melayani kasus ketika halaman SUDAH terbuka.
  const [exportOpen,    setExportOpen]    = useState(pendingDialog === 'export')
  const [printOpen,     setPrintOpen]     = useState(pendingDialog === 'print')
  const [histOpen,      setHistOpen]      = useState(false)
  const [lockOpen,      setLockOpen]      = useState(false)
  const [lockMode,      setLockMode]      = useState<LockModalMode>('set')
  const [detailRowId,   setDetailRowId]   = useState<string | null>(null)
  const [rowHistTarget, setRowHistTarget] = useState<BookRow | null>(null)
  const [subRowOpen,    setSubRowOpen]    = useState(false)
  const [addingSub,     setAddingSub]     = useState(false)
  const [restoreTarget, setRestoreTarget] = useState<AuditEntry | null>(null)
  const [restoring,     setRestoring]     = useState(false)
  // Baris yang baru ditambahkan — disorot sekali (±1,6 dtk) lalu dilepas.
  const [flashId,       setFlashId]       = useState<string | null>(null)

  const searchRef = useRef<HTMLInputElement>(null)
  const listRef   = useRef<HTMLDivElement>(null)

  // Fase audit 2026-08: 'relock' dipanggil lewat useEffect dengan dependency
  // eksplisit (bukan di JSX return) — hanya jalan saat lockMode/lockOpen benar-
  // benar BERUBAH jadi kondisi 'relock' aktif, bukan di setiap render.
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

  // Permintaan K7 sudah dikonsumsi (lihat nilai awal exportOpen/printOpen) → bersihkan.
  useEffect(() => {
    if (pendingDialog) clearPendingDialog()
  }, [pendingDialog, clearPendingDialog])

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

  // Migrasi sekali jalan: kunci baris lama (berbasis posisi) → rowUid. Baru dijalankan
  // setelah SEMUA baris punya rowUid (backfill otomatis di useBookData).
  const rowsReadyForLockMigration = status === 'ready' && rows.length > 0 && rows.every(r => !!r.rowUid)
  useEffect(() => {
    if (!rowsReadyForLockMigration) return
    migrateLegacyLocks(activeBook.id, rows).catch(err => log.error('Gagal migrasi kunci baris', err))
  }, [rowsReadyForLockMigration, rows, activeBook.id, migrateLegacyLocks])

  const anyOverlayOpen = !!(detailRowId || confirmDelete || exportOpen || printOpen || histOpen || lockOpen || subRowOpen || restoreTarget)

  // Ctrl+K / ⌘K → fokus ke kotak cari (tidak saat ada modal/panel terbuka)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || e.key.toLowerCase() !== 'k') return
      if (anyOverlayOpen) return
      const input = searchRef.current
      if (!input) return
      e.preventDefault()
      input.focus()
      input.select()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [anyOverlayOpen])

  // ── K1: indeks ASLI baris (posisi di daftar PENUH) ──
  const indexMap = useMemo(() => buildOriginalIndexMap(rows), [rows])
  const indexOf  = useCallback((row: BookRow) => originalIndexOf(indexMap, row), [indexMap])
  // Kunci baris berbasis rowUid (bukan posisi): indeks asli dipakai hanya untuk menemukan
  // barisnya di daftar penuh; statusnya dibaca dari rowUid baris itu.
  const rowLockedAt = useCallback(
    (origIdx: number) => isRowLocked(activeBook.id, rows[origIdx]?.rowUid),
    [isRowLocked, activeBook.id, rows],
  )

  const handleToggleRowLock = useCallback(async (ri: number) => {
    const row = rows[ri]
    if (!row?.rowUid) {
      showToast({ message: 'Baris sedang disiapkan, coba lagi sebentar', variant: 'warning' })
      return
    }
    try {
      await toggleRowLock(activeBook.id, row.rowUid, activeYear)
    } catch (err) {
      log.error('Gagal mengubah kunci baris', err)
      showToast({ message: 'Gagal mengubah kunci baris', variant: 'error' })
    }
  }, [rows, toggleRowLock, activeBook.id, activeYear, showToast])

  const PENDING_MSG = 'Tersimpan di perangkat, belum terkirim ke server. Jangan tutup aplikasi sampai online.'

  // Tambah baris sub-nomor (mis. 200a) di bawah nomor yang dipilih pengguna.
  const handleAddSubRow = useCallback(async (base: number) => {
    if (isBookLocked) return
    setAddingSub(true)
    try {
      const res = await addSubRow(base)
      showToast(res.result === 'pending'
        ? { message: PENDING_MSG, variant: 'warning', duration: 5000 }
        : { message: `Baris ${res.no} ditambahkan`, variant: 'success', duration: 1500 })
      logAction({
        action: 'add', bookId: activeBook.id, year: activeYear, rowUid: res.rowUid, rowNo: res.no,
      }).catch(err => log.error('Gagal mencatat riwayat tambah sub-nomor', err))
      setSubRowOpen(false)
    } catch (err) {
      log.error('Gagal menambah baris sub-nomor', err)
      showToast({ message: err instanceof Error ? err.message : 'Gagal menambah baris', variant: 'error' })
    } finally { setAddingSub(false) }
  }, [addSubRow, showToast, logAction, activeBook.id, activeYear, isBookLocked])

  // Tambah baris kosong langsung tanpa form.
  // Fase 7 (B18): penjaga klik-ganda — bar tambah kini menempel di dasar tabel,
  // jadi dobel-ketuk di HP mudah menambah DUA baris kosong. `addingRef` (bukan
  // state, supaya dua klik dalam satu frame pun terhadang) dilepas di `finally`,
  // baik saat berhasil maupun gagal, sehingga user tetap bisa mencoba lagi.
  const addingRef = useRef(false)
  const handleAddEmptyRow = useCallback(async () => {
    if (isBookLocked) return                 // Fase 8 (WP-A2): penjaga cadangan — tombol sudah nonaktif
    if (addingRef.current) return
    addingRef.current = true
    const nextId = String(rows.length)   // kunci array baris baru (untuk disorot)
    try {
      const res = await addRow({})
      showToast(res.result === 'pending'
        ? { message: PENDING_MSG, variant: 'warning', duration: 5000 }
        : { message: 'Baris baru ditambahkan', variant: 'success', duration: 1200 })
      setFlashId(nextId)
      logAction({
        action: 'add', bookId: activeBook.id, year: activeYear, rowUid: res.rowUid, rowNo: res.no,
      }).catch(err => log.error('Gagal mencatat riwayat tambah baris', err))
    } catch (err) {
      log.error('Gagal menambah baris', err)
      showToast({ message: 'Gagal menambah baris', variant: 'error' })
    } finally {
      addingRef.current = false
    }
  }, [addRow, showToast, rows.length, isBookLocked, logAction, activeBook.id, activeYear])

  // Melempar error bila gagal (EditableCell/RowDetailPanel mengandalkan ini supaya editor tetap terbuka).
  const handleUpdateCell = useCallback(async (rowId: string, field: string, value: string | number) => {
    const ri  = rows.findIndex(r => r._id === rowId)
    const row = ri >= 0 ? rows[ri] : undefined
    const col   = activeBook.cols.find(c => c.k === field)
    const label = col?.l ?? field
    if (!row) {
      showToast({ message: 'Baris tidak ditemukan — data mungkin berubah di perangkat lain', variant: 'error' })
      throw new Error('row-not-found')
    }
    // Pagar terakhir: UI sudah menonaktifkan sel terkunci, tapi jangan bergantung pada UI saja.
    if (isBookLocked || isRowLocked(activeBook.id, row.rowUid)) {
      showToast({ message: 'Baris/buku ini sedang dikunci', variant: 'warning' })
      throw new Error('row-locked')
    }
    const oldVal = row[field]
    try {
      const result = await updateCell(rowId, field, value, row.rowUid)
      showToast(result === 'pending'
        ? { message: PENDING_MSG, variant: 'warning', duration: 5000 }
        : { message: 'Perubahan tersimpan', variant: 'success', duration: 1500 })
      logAction({
        action: 'edit', bookId: activeBook.id, year: activeYear,
        rowUid: row.rowUid, rowNo: row.no, key: field, colLabel: label,
        oldVal: oldVal === undefined ? null : oldVal, newVal: value,
      }).catch(err => log.error('Gagal mencatat riwayat edit dari page', err))
    } catch (err) {
      log.error('Gagal menyimpan perubahan cell', { rowId, field, err })
      showToast({
        message: err instanceof Error && err.message.startsWith('Baris sudah berubah')
          ? err.message : 'Gagal menyimpan perubahan',
        variant: 'error',
      })
      // Fase 7 (B17): lempar ulang SETELAH toast supaya pemanggil tahu simpan GAGAL.
      throw err
    }
  }, [updateCell, showToast, rows, activeBook, activeYear, isBookLocked, isRowLocked, logAction])

  // Hapus baris. Kunci baris berbasis rowUid → tidak ada yang perlu digeser (BUG-01 teratasi
  // di akar). Salinan baris disimpan ke riwayat SEBELUM dihapus → bisa dipulihkan.
  const handleDeleteConfirm = useCallback(async () => {
    if (!confirmDelete?._id) return
    if (isBookLocked || isRowLocked(activeBook.id, confirmDelete.rowUid)) {
      showToast({ message: 'Baris/buku ini sedang dikunci', variant: 'warning' })
      setConfirmDelete(null)
      return
    }
    setDeleting(true)
    try {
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

  // Baris baru: gulir ke dalam pandangan (bar tambah menempel di bawah tabel,
  // jadi baris baru bisa tersembunyi di bawah area geser).
  useEffect(() => {
    if (!flashId) return
    const el = listRef.current?.querySelector<HTMLElement>(`[data-row-id="${flashId}"]`)
    if (!el?.scrollIntoView) return
    const calm = typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
    el.scrollIntoView({ block: 'nearest', behavior: calm ? 'auto' : 'smooth' })
  }, [flashId, rows.length])

  // ── Daftar yang ditampilkan: pencarian → filter Terkunci ──
  const searchedRows = useMemo(
    () => (isFiltering ? filteredResults.map(r => r.row) : rows),
    [isFiltering, filteredResults, rows],
  )
  const displayRows = useMemo(
    () => filterByLock(searchedRows, lockFilter, indexMap, isBookLocked, rowLockedAt),
    [searchedRows, lockFilter, indexMap, isBookLocked, rowLockedAt],
  )
  const lockedCount = useMemo(
    () => countLockedRows(rows, isBookLocked, rowLockedAt),
    [rows, isBookLocked, rowLockedAt],
  )
  // Jumlah entri = baris yang BERISI (baris kosong yang baru ditambahkan belum dihitung).
  const filledCount = useMemo(() => rows.filter(isRowFilled).length, [rows])
  // Pencarian ATAU filter aktif → bar tambah disembunyikan
  const isNarrowed = isFiltering || lockFilter !== 'all'
  const titleKey   = useMemo(() => pickTitleColumn(activeBook.cols)?.k, [activeBook.cols])

  const lockButtonProps = !['A5','A6'].includes(activeBook.id) ? {
    onOpen: openLock,
    isGlobalLocked,
    unlockedSession,
    hasPin,
  } : null

  const isLoading = status === 'loading' || status === 'idle'
  const isError   = status === 'error'

  // Baris untuk panel detail — diambil dari data TERBARU (realtime); bila baris
  // dihapus orang lain, panel otomatis hilang.
  const detailRow     = detailRowId !== null ? (rows.find(r => r._id === detailRowId) ?? null) : null
  const detailOrigIdx = detailRow ? indexOf(detailRow) : -1
  const detailRowLocked = detailOrigIdx >= 0 && rowLockedAt(detailOrigIdx)

  // Riwayat per-baris (rowUid → auditRow/…): hanya berlangganan saat panel detail / laci riwayat baris terbuka.
  const rowHistUid = (histOpen ? rowHistTarget?.rowUid : null) ?? detailRow?.rowUid ?? null
  const rowHist    = useRowHistory(activeBook.id, activeYear, rowHistUid, legacyEntries)

  const openRowHistory = useCallback((row: BookRow) => { setRowHistTarget(row); setHistOpen(true) }, [])
  const clearFlash     = useCallback(() => setFlashId(null), [])
  const closeDetail    = useCallback(() => setDetailRowId(null), [])

  // ── Isi daftar (bergantung status) ──
  let content: ReactNode
  if (isLoading) {
    content = viewMode === 'card' ? (
      <div className="rg-gw">
        <div className="rg-grid">{Array.from({ length: 6 }).map((_, i) => <SkeletonCard key={i} />)}</div>
      </div>
    ) : (
      <div className="rg-tcard">
        <DataTable
          loading cols={activeBook.cols} rows={[]} isFiltering={false} isBookLocked={false}
          indexOf={indexOf} isRowLocked={rowLockedAt} highlightText={highlightText}
          onSaveCell={handleUpdateCell} onOpenDetail={() => {}} onOpenRowHistory={() => {}}
          onToggleRowLock={() => {}} onRequestDelete={() => {}}
        />
      </div>
    )
  } else if (isError) {
    content = (
      <StateBlock
        tone="error" icon={<WifiOff size={30} />} title="Gagal memuat data"
        action={
          <button type="button" className="rg-btn p" onClick={() => window.location.reload()}>
            <RefreshCw size={16} aria-hidden="true" /> Coba lagi
          </button>
        }
      >
        {error}
      </StateBlock>
    )
  } else if (rows.length === 0) {
    content = (
      <StateBlock
        icon={<BookOpen size={30} />} title="Belum ada entri"
        action={canAdd ? (
          <button
            type="button" className="rg-btn p rg-addfirst" onClick={handleAddEmptyRow}
            disabled={isBookLocked} title={isBookLocked ? ADD_LOCKED_HINT : undefined}
          >
            <Plus size={16} aria-hidden="true" /> Tambah Baris Pertama
          </button>
        ) : undefined}
      >
        {activeBook.kode} · TA {activeYear}
      </StateBlock>
    )
  } else if (isNarrowed && displayRows.length === 0) {
    content = (
      <StateBlock icon={<SearchX size={30} />} title="Tidak ditemukan">
        {isFiltering ? <>untuk “{query}”</> : 'Tidak ada baris untuk filter ini'}
      </StateBlock>
    )
  } else {
    content = (
      <EnterFx key={`list|${activeBook.id}|${activeYear}|${viewMode}|${lockFilter}`} fill>
        {viewMode === 'table' ? (
          <div className="rg-tcard">
            <DataTable
              cols={activeBook.cols}
              rows={displayRows}
              isFiltering={isFiltering}
              isBookLocked={isBookLocked}
              indexOf={indexOf}
              isRowLocked={rowLockedAt}
              flashId={flashId}
              onFlashEnd={clearFlash}
              highlightText={highlightText}
              onSaveCell={handleUpdateCell}
              onOpenDetail={row => setDetailRowId(row._id ?? null)}
              onOpenRowHistory={openRowHistory}
              onToggleRowLock={handleToggleRowLock}
              onRequestDelete={row => setConfirmDelete(row)}
            />
            {canAdd && !isNarrowed && <AddRowBar onAdd={handleAddEmptyRow} onAddSub={() => setSubRowOpen(true)} disabled={isBookLocked} />}
          </div>
        ) : (
          <>
            <div className="rg-gw">
              <div className="rg-grid">
                {displayRows.map((row, i) => {
                  const origIdx   = indexOf(row)
                  const rowLocked = origIdx >= 0 && rowLockedAt(origIdx)
                  return (
                    <EntryCard
                      key={row._id} row={row} rowIdx={origIdx} order={i}
                      cols={activeBook.cols} titleKey={titleKey}
                      isLocked={isBookLocked || rowLocked} rowLocked={rowLocked} globalLocked={isBookLocked}
                      isMatch={isFiltering} flash={flashId != null && flashId === row._id}
                      highlightText={highlightText}
                      onOpenDetail={r => setDetailRowId(r._id ?? null)}
                      onOpenHistory={openRowHistory}
                      onDelete={r => setConfirmDelete(r)}
                      onToggleLock={handleToggleRowLock}
                      onFlashEnd={clearFlash}
                    />
                  )
                })}
              </div>
            </div>
            {canAdd && !isNarrowed && <AddRowBar solo onAdd={handleAddEmptyRow} onAddSub={() => setSubRowOpen(true)} disabled={isBookLocked} />}
          </>
        )}
      </EnterFx>
    )
  }

  return (
    <div className="rg-pg">
      <div className="rg-ct bkp">
        <BookHeader
          book={activeBook}
          year={activeYear}
          count={isLoading || isError ? null : filledCount}
          viewMode={viewMode}
          onSetViewMode={handleSetViewMode}
          onOpenHistory={() => { setRowHistTarget(null); setHistOpen(true) }}
          hasHistoryEntries={histEntries.length > 0}
          lockButton={lockButtonProps}
          onOpenPrint={() => setPrintOpen(true)}
          onOpenExport={() => setExportOpen(true)}
        />

        {/* Fase 7 (B27): kerangka kartu ringkasan + bar cari saat memuat (tinggi sama dengan aslinya) */}
        {isLoading && (
          <>
            <BookStatsSkeleton cols={activeBook.cols} year={activeYear} />
            <BookToolbarSkeleton />
          </>
        )}

        {!isLoading && !isError && (
          <>
            <EnterFx key={`stats|${activeBook.id}|${activeYear}`}>
              <BookStats rows={rows} cols={activeBook.cols} year={activeYear} lockedCount={lockedCount} />
            </EnterFx>
            <BookToolbar
              query={query}
              onQueryChange={setSearchQuery}
              inputRef={searchRef}
              count={isNarrowed ? { shown: displayRows.length, total: filledCount } : null}
              filter={lockFilter}
              onFilterChange={setLockFilter}
            />
          </>
        )}

        <div className="rg-lst" ref={listRef}>{content}</div>
      </div>

      {/* ── Panel detail baris (BARU) ── */}
      {detailRow && (
        <RowDetailPanel
          key={detailRow._id}
          row={detailRow} cols={activeBook.cols}
          bookTitle={`${activeBook.kode} — ${activeBook.judul}`}
          locked={isBookLocked || detailRowLocked}
          rowLocked={detailRowLocked}
          canToggleLock={!isBookLocked}
          history={rowHist.entries}
          historyStatus={rowHist.status}
          onClose={closeDetail}
          onSave={handleUpdateCell}
          onToggleLock={() => handleToggleRowLock(detailOrigIdx)}
          onOpenAllHistory={() => { setDetailRowId(null); openRowHistory(detailRow) }}
        />
      )}

      {/* ── Modals ── */}
      <ConfirmDialog
        open={!!confirmDelete} title="Hapus Baris"
        message={`Yakin ingin menghapus baris No. ${confirmDelete?.no}? Salinan baris disimpan di Riwayat sehingga bisa dipulihkan.`}
        confirmLabel="Hapus" onConfirm={handleDeleteConfirm} onCancel={() => setConfirmDelete(null)} loading={deleting}
      />
      <ConfirmDialog
        open={!!restoreTarget} title="Pulihkan Baris" tone="primary"
        message={`Pulihkan baris No. ${restoreTarget?.rowNo ?? ''} sebagai baris baru di akhir buku?`}
        confirmLabel="Pulihkan" onConfirm={handleRestoreConfirm} onCancel={() => setRestoreTarget(null)} loading={restoring}
      />
      {subRowOpen && (
        <SubRowDialog rows={rows} loading={addingSub} onSubmit={handleAddSubRow} onClose={() => setSubRowOpen(false)} />
      )}
      <ExportModal open={exportOpen} book={activeBook} rows={rows} year={activeYear} onClose={() => setExportOpen(false)} onRestored={handleBackupRestored} />
      <PrintModal open={printOpen} book={activeBook} rows={rows} filtered={displayRows} year={activeYear} isFiltering={isNarrowed} onClose={() => setPrintOpen(false)} />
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
        onRestoreRow={isBookLocked ? undefined : entry => setRestoreTarget(entry)}
      />
      {lockMode !== 'relock' && (
        <LockModal open={lockOpen} mode={lockMode} onClose={() => setLockOpen(false)} onSetPin={setPin} onUnlock={unlock} onVerifyMaster={verifyMaster} onSetMaster={setMasterHash} />
      )}
    </div>
  )
}
