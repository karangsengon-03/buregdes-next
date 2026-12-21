'use client'
// ─────────────────────────────────────────────
// Registra Desa — ExportModal (Fase 5: tampilan sheet/dialog)
// 5 opsi: Excel buku ini · Excel semua buku · PDF · Backup JSON · Restore JSON
//
// Fase 5 HANYA mengubah tampilan: seluruh handler (ekspor, validasi file
// restore, konfirmasi dua langkah Restore: pratinjau → tombol konfirmasi
// terpisah), pesan, dan urutan alur IDENTIK dengan sebelumnya. Baru:
// kerangka ModalShell (sheet bawah di HP, dialog tengah di ≥700px; fokus,
// Tab, Escape, kembalikan fokus), pilihan bergaya .rg-op, warna lewat token.
// ─────────────────────────────────────────────

import { useState, useCallback, useId, useRef } from 'react'
import {
  FileSpreadsheet, FileText, Download, X,
  CheckCircle2, DatabaseBackup, Upload, ChevronRight, ChevronLeft,
  AlertTriangle,
} from 'lucide-react'
import { useDesaInfo }  from '@/hooks/useDesaInfo'
import { BOOKS }        from '@/constants/books'
import { db }           from '@/lib/firebase'
import { ref, get }     from 'firebase/database'
import { parseRows }    from '@/lib/rows'
import type { BookDef, BookRow } from '@/types'
import type { ValidationResult, RestoreResult } from '@/lib/backupRestore'
import { createLogger } from '@/lib/logger'
import { ModalShell } from './ModalShell'

const log = createLogger('ExportModal')

interface ExportModalProps {
  open:    boolean
  book:    BookDef
  rows:    BookRow[]
  year:    string
  onClose: () => void
  /** Dipanggil setelah restore berhasil — dipakai halaman untuk mencatat ke jejak audit. */
  onRestored?: (result: RestoreResult, fileName: string) => void
}

type ExportState = 'idle' | 'loading' | 'done' | 'error'
type ActivePanel = null | 'excel-single' | 'excel-all' | 'pdf' | 'backup' | 'restore'

// ── Ambil semua buku SEKALI saat dibutuhkan (bukan 6 listener permanen) ──
async function fetchAllBooks(year: string): Promise<Record<string, BookRow[]>> {
  const snaps = await Promise.all(
    BOOKS.map(b => get(ref(db, `data/${year}/tableData/${b.id}`))),
  )
  const out: Record<string, BookRow[]> = {}
  BOOKS.forEach((b, i) => { out[b.id] = parseRows(snaps[i].val()) })
  return out
}

export function ExportModal({ open, book, rows, year, onClose, onRestored }: ExportModalProps) {
  const { desaInfo }        = useDesaInfo()
  const titleId = useId()
  const [panel, setPanel]   = useState<ActivePanel>(null)
  const [state, setState]   = useState<ExportState>('idle')
  const [errMsg, setErrMsg] = useState('')
  const [restoreInfo, setRestoreInfo] = useState<string>('')
  // Fase audit 2026-08: file yang baru dipilih user TIDAK langsung
  // ditulis ke RTDB — divalidasi dulu (validateBackupPayload, tidak
  // menulis apa pun), hasilnya ditampung di sini, dan user harus
  // menekan tombol konfirmasi TERPISAH sebelum restoreJSON (yang
  // benar-benar menulis) dipanggil. Sebelumnya memilih file langsung
  // trigger tulis — operasi yang menimpa total data satu tahun ini
  // punya proteksi konfirmasi yang lebih lemah dari sekadar hapus
  // satu baris, sekarang disamakan (bahkan lebih ketat, karena ada
  // preview isi file sebelum konfirmasi).
  const [pendingFile,   setPendingFile]   = useState<File | null>(null)
  const [validation,    setValidation]    = useState<ValidationResult | null>(null)
  const fileInputRef        = useRef<HTMLInputElement>(null)


  const reset = useCallback(() => {
    setState('idle')
    setErrMsg('')
    setRestoreInfo('')
    setPendingFile(null)
    setValidation(null)
  }, [])

  const handleClose = useCallback(() => {
    setPanel(null)
    reset()
    onClose()
  }, [onClose, reset])

  // Fase 7 (B33): Restore SEDANG MENULIS ke RTDB = panel Restore + loading + file
  // sudah lolos pratinjau (pendingFile terisi; selama memeriksa file pendingFile
  // masih kosong, jadi memeriksa tetap boleh ditutup). Selama itu modal tidak
  // boleh tertutup lewat X / latar / Escape / tombol kembali — penulisan tetap
  // berjalan di belakang, dan hasilnya (berhasil/gagal) harus terlihat user.
  const restoreWriting = panel === 'restore' && state === 'loading' && pendingFile !== null
  const guardedClose = useCallback(() => {
    if (restoreWriting) return
    handleClose()
  }, [restoreWriting, handleClose])

  const goPanel = useCallback((p: ActivePanel) => {
    setPanel(p)
    reset()
  }, [reset])

  // ── Handlers ─────────────────────────────────

  const handleExcelSingle = useCallback(async () => {
    setState('loading')
    try {
      const { exportExcel } = await import('@/lib/exportExcel')
      await exportExcel({ book, rows, year, desaInfo })
      setState('done')
      setTimeout(handleClose, 1200)
    } catch (e) {
      log.error('Gagal export Excel', e)
      setErrMsg('Gagal export Excel.')
      setState('error')
    }
  }, [book, rows, year, desaInfo, handleClose])

  const handleExcelAll = useCallback(async () => {
    setState('loading')
    try {
      const [{ exportAllBooks }, allRows] = await Promise.all([
        import('@/lib/exportExcel'),
        fetchAllBooks(year),
      ])
      await exportAllBooks({ allRows, books: BOOKS, desaInfo, year })
      setState('done')
      setTimeout(handleClose, 1200)
    } catch (e) {
      log.error('Gagal export Excel semua buku', e)
      setErrMsg('Gagal export Excel semua buku.')
      setState('error')
    }
  }, [desaInfo, year, handleClose])

  const handlePDF = useCallback(async () => {
    setState('loading')
    try {
      const { exportPDF } = await import('@/lib/exportPDF')
      await exportPDF({ book, rows, year, desaInfo })
      setState('done')
      setTimeout(handleClose, 1200)
    } catch (e) {
      log.error('Gagal export PDF', e)
      setErrMsg('Gagal export PDF.')
      setState('error')
    }
  }, [book, rows, year, desaInfo, handleClose])

  const handleBackup = useCallback(async () => {
    setState('loading')
    try {
      const { backupJSON } = await import('@/lib/backupRestore')
      await backupJSON(year)
      setState('done')
      setTimeout(handleClose, 1200)
    } catch (e) {
      log.error('Gagal backup data', e)
      setErrMsg('Gagal backup data.')
      setState('error')
    }
  }, [year, handleClose])

  // Tahap 1: file dipilih → HANYA validasi, TIDAK menulis apa pun.
  const handleRestoreFile = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setState('loading')
    setRestoreInfo('')
    setErrMsg('')
    try {
      const { validateBackupPayload } = await import('@/lib/backupRestore')
      const result = await validateBackupPayload(file, year)
      setPendingFile(file)
      setValidation(result)
      setState('idle') // kembali ke idle — menunggu user menekan tombol konfirmasi
    } catch (e) {
      log.error('Gagal memvalidasi file restore', e)
      setErrMsg('Gagal membaca file — pastikan file tidak rusak.')
      setState('error')
    }
    if (fileInputRef.current) fileInputRef.current.value = ''
  }, [year])

  // Tahap 2: user menekan tombol konfirmasi setelah melihat preview → baru menulis.
  const handleConfirmRestore = useCallback(async () => {
    if (!pendingFile) return
    setState('loading')
    try {
      const { restoreJSON } = await import('@/lib/backupRestore')
      const result = await restoreJSON(pendingFile, year)
      setRestoreInfo(
        `Berhasil restore ${result.booksRestored.length} buku (${result.booksRestored.join(', ')}).` +
        (result.desaInfo ? ' Info desa diperbarui.' : '') +
        (result.lockedRows ? ` ${result.lockedRows} kunci baris dipulihkan.` : '')
      )
      setState('done')
      onRestored?.(result, pendingFile.name)
      setPendingFile(null)
      setValidation(null)
    } catch (e) {
      log.error('Gagal restore data', e)
      setErrMsg(e instanceof Error ? e.message : 'Gagal restore data.')
      setState('error')
    }
  }, [pendingFile, year, onRestored])

  const handleCancelRestore = useCallback(() => {
    setPendingFile(null)
    setValidation(null)
    setErrMsg('')
  }, [])

  if (!open) return null

  const menuItems: {
    id: ActivePanel
    icon: React.ReactNode
    // Fase 8 (D5): ubin ikon seragam indigo (prototype); hanya Restore bernada peringatan (amber)
    tone: '' | 'wn'
    title: string
    sub: string
  }[] = [
    {
      id: 'excel-single',
      icon: <FileSpreadsheet size={20} aria-hidden="true" />,
      tone: '',
      title: 'Excel — Buku Ini',
      sub: `${book.kode} · ${rows.length} baris`,
    },
    {
      id: 'excel-all',
      icon: <FileSpreadsheet size={20} aria-hidden="true" />,
      tone: '',
      title: 'Excel — Semua Buku',
      sub: 'A1–A6 dalam 1 file · 6 sheet',
    },
    {
      id: 'pdf',
      icon: <FileText size={20} aria-hidden="true" />,
      tone: '',
      title: 'PDF — Buku Ini',
      sub: `${book.kode} · landscape A4`,
    },
    {
      id: 'backup',
      icon: <DatabaseBackup size={20} aria-hidden="true" />,
      tone: '',
      title: 'Backup JSON',
      sub: `Snapshot data TA ${year}`,
    },
    {
      id: 'restore',
      icon: <Upload size={20} aria-hidden="true" />,
      tone: 'wn',
      title: 'Restore JSON',
      sub: 'Upload file backup ke RTDB',
    },
  ]

  const panelTitle =
    panel === null             ? 'Export & Backup'
    : panel === 'excel-single' ? 'Excel — Buku Ini'
    : panel === 'excel-all'    ? 'Excel — Semua Buku'
    : panel === 'pdf'          ? 'PDF — Buku Ini'
    : panel === 'backup'       ? 'Backup JSON'
    :                            'Restore JSON'

  return (
    <ModalShell
      onClose={guardedClose}
      titleId={titleId}
      layer="overlay"
      scroll
      refocusKey={`${panel ?? 'menu'}|${pendingFile ? 'preview' : '-'}`}
    >
      <div className="rg-mh">
        {panel ? (
          <button
            type="button" className="rg-ib" aria-label="Kembali ke menu Export"
            disabled={restoreWriting}
            onClick={() => { setPanel(null); reset() }}
          >
            <ChevronLeft size={20} aria-hidden="true" />
          </button>
        ) : (
          <span className="rg-mic"><Download size={22} aria-hidden="true" /></span>
        )}
        <div className="tx">
          <h2 id={titleId}>{panelTitle}</h2>
          <p className="sub">{book.kode} · TA {year}</p>
        </div>
        <button type="button" className="rg-ib" onClick={guardedClose} disabled={restoreWriting} aria-label="Tutup">
          <X size={20} aria-hidden="true" />
        </button>
      </div>

      <div className="rg-scr rg-mb">

        {/* ── MENU UTAMA ── */}
        {panel === null && menuItems.map((item, i) => (
          <button
            key={item.id} type="button" className="rg-op"
            data-autofocus={i === 0 ? true : undefined}
            onClick={() => goPanel(item.id)}
          >
            <span className={`ic ${item.tone}`}>{item.icon}</span>
            <span className="tx">
              <b>{item.title}</b>
              <small>{item.sub}</small>
            </span>
            <ChevronRight size={16} aria-hidden="true" />
          </button>
        ))}

        {/* ── EXCEL SINGLE ── */}
        {panel === 'excel-single' && (
          <>
            <InfoRow label="Buku"  value={`${book.kode} — ${book.judul}`} />
            <InfoRow label="Tahun" value={`TA ${year}`} />
            <InfoRow label="Baris" value={`${rows.length} baris data`} />
            <InfoRow label="Desa"  value={desaInfo.desa ? `Desa ${desaInfo.desa}` : '(belum diisi)'} />
            {rows.length === 0 && <EmptyWarning />}
            {state === 'error' && <ErrorBanner msg={errMsg} />}
            <ExportBtn
              state={state}
              onClick={handleExcelSingle}
              label={<><Download size={16} aria-hidden="true" /> Download Excel</>}
              loadingLabel="Menyiapkan file..."
            />
          </>
        )}

        {/* ── EXCEL ALL ── */}
        {panel === 'excel-all' && (
          <>
            <InfoRow label="Buku"  value="A1, A2, A3, A4, A5, A6 (6 sheet)" />
            <InfoRow label="Tahun" value={`TA ${year}`} />
            <InfoRow label="Desa"  value={desaInfo.desa ? `Desa ${desaInfo.desa}` : '(belum diisi)'} />
            <div className="rg-note">
              Semua 6 buku akan diekspor ke 1 file Excel dengan 6 sheet.
            </div>
            {state === 'error' && <ErrorBanner msg={errMsg} />}
            <ExportBtn
              state={state}
              onClick={handleExcelAll}
              label={<><Download size={16} aria-hidden="true" /> Download Excel Semua Buku</>}
              loadingLabel="Memuat semua buku..."
            />
          </>
        )}

        {/* ── PDF ── */}
        {panel === 'pdf' && (
          <>
            <InfoRow label="Buku"   value={`${book.kode} — ${book.judul}`} />
            <InfoRow label="Tahun"  value={`TA ${year}`} />
            <InfoRow label="Baris"  value={`${rows.length} baris data`} />
            <InfoRow label="Format" value="Landscape A4" />
            {rows.length === 0 && <EmptyWarning />}
            {state === 'error' && <ErrorBanner msg={errMsg} />}
            <ExportBtn
              state={state}
              onClick={handlePDF}
              label={<><FileText size={16} aria-hidden="true" /> Download PDF</>}
              loadingLabel="Membuat PDF..."
            />
          </>
        )}

        {/* ── BACKUP ── */}
        {panel === 'backup' && (
          <>
            <InfoRow label="Sumber" value={`data/TA${year} + desaInfo`} />
            <InfoRow label="Format" value="JSON (.json)" />
            <div className="rg-note">
              File backup berisi seluruh data tabel dan info desa. Simpan di tempat aman.
            </div>
            {state === 'error' && <ErrorBanner msg={errMsg} />}
            <ExportBtn
              state={state}
              onClick={handleBackup}
              label={<><DatabaseBackup size={16} aria-hidden="true" /> Download Backup JSON</>}
              loadingLabel="Mengambil data RTDB..."
              doneLabel="Backup Berhasil!"
            />
          </>
        )}

        {/* ── RESTORE ── */}
        {panel === 'restore' && (
          <>
            {/* Tahap awal: belum ada file dipilih */}
            {!pendingFile && (
              <>
                <div className="rg-note wn" style={{ marginTop: 0 }}>
                  <AlertTriangle size={16} aria-hidden="true" />
                  <span>
                    Restore akan <strong>menimpa</strong> data tabel TA {year} dan info desa.
                    Kunci baris pada buku yang dipulihkan ikut diganti sesuai file.
                    Proses ini tidak bisa dibatalkan. File akan diperiksa dulu sebelum ditulis.
                  </span>
                </div>
                <InfoRow label="Target" value={`data/TA${year}/tableData`} />
                <InfoRow label="Format" value="JSON dari Backup Registra Desa" />

                {state === 'done' && restoreInfo && (
                  <div className="rg-note ok" role="status">
                    <CheckCircle2 size={16} aria-hidden="true" />
                    <span>{restoreInfo}</span>
                  </div>
                )}
                {state === 'error' && <ErrorBanner msg={errMsg} />}

                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".json,application/json"
                  onChange={handleRestoreFile}
                  style={{ display: 'none' }}
                />
                <button
                  type="button"
                  className="rg-ghost wn"
                  style={{ marginTop: 14 }}
                  data-autofocus
                  onClick={() => fileInputRef.current?.click()}
                  disabled={state === 'loading'}
                >
                  {state === 'loading' ? 'Memeriksa file...' : <><Upload size={16} aria-hidden="true" /> Pilih File Backup (.json)</>}
                </button>
              </>
            )}

            {/* Tahap konfirmasi: file sudah divalidasi, tampilkan preview + tombol konfirmasi */}
            {pendingFile && validation && (
              <>
                <InfoRow label="File" value={pendingFile.name} />
                {validation.meta?.exportedAt && (
                  <InfoRow label="Dibuat" value={new Date(validation.meta.exportedAt).toLocaleString('id-ID')} />
                )}

                {validation.preview.length > 0 && (
                  <>
                    <p className="rg-lbl">Akan ditulis</p>
                    {validation.preview.map(p => (
                      <InfoRow key={p.bookId} label={p.bookId} value={`${p.rowCount} baris`} />
                    ))}
                    {validation.hasDesaInfo && <InfoRow label="Info Desa" value="akan diperbarui" />}
                    {/* Fase 7: kunci baris ikut dipulihkan (kunci lama pada buku-buku di atas diganti) */}
                    {(validation.lockedCount ?? 0) > 0 && (
                      <InfoRow label="Kunci Baris" value={`${validation.lockedCount} dipulihkan`} />
                    )}
                  </>
                )}

                {validation.issues.length > 0 && (
                  <div style={{ marginTop: 10, display: 'flex', flexDirection: 'column', gap: 6 }}>
                    {validation.issues.map((issue, i) => (
                      <div key={i} className={`rg-note sm ${issue.level === 'error' ? 'dg' : 'wn'}`} style={{ marginTop: 0 }}>
                        <AlertTriangle size={14} aria-hidden="true" />
                        <span>{issue.message}</span>
                      </div>
                    ))}
                  </div>
                )}

                {!validation.valid && (
                  <div className="rg-note dg" role="alert" style={{ fontWeight: 700 }}>
                    File ini tidak bisa direstore — lihat masalah di atas. Pilih file lain.
                  </div>
                )}

                {state === 'error' && <ErrorBanner msg={errMsg} />}

                <div className="rg-btns" style={validation.valid ? undefined : { gridTemplateColumns: '1fr' }}>
                  <button
                    type="button" className="rg-ghost"
                    data-autofocus={validation.valid ? undefined : true}
                    onClick={handleCancelRestore}
                    disabled={state === 'loading'}
                  >
                    Batal
                  </button>
                  {validation.valid && (
                    <button
                      type="button" className="rg-cta gd"
                      onClick={handleConfirmRestore}
                      disabled={state === 'loading'}
                    >
                      {state === 'loading' ? 'Menulis data...' : <><AlertTriangle size={16} aria-hidden="true" /> Ya, Timpa &amp; Restore</>}
                    </button>
                  )}
                </div>
              </>
            )}
          </>
        )}

      </div>
    </ModalShell>
  )
}

// ── Helper components ─────────────────────────
// Fase audit 2026-08: InfoRow sebelumnya didefinisikan DI DALAM
// fungsi ExportModal — React membuat ulang komponen ini setiap
// render, yang berisiko reset state internal secara tak terduga
// (ESLint react-hooks/static-components). Dipindah ke top-level
// file, sejajar dengan EmptyWarning/ErrorBanner/ExportBtn di bawah
// yang sudah benar sejak awal.
//
// Catatan (refactoring 2026-08): app/app/_components/SettingsInfoRow.tsx
// punya nama & props serupa ("label"/"value") tapi styling BERBEDA
// (alignItems, padding, font-size) — sengaja DIBERI NAMA BEDA
// (bukan "InfoRow" juga) supaya jelas ini dua komponen terpisah untuk
// konteks berbeda, TIDAK disatukan (menghindari risiko mengubah
// tampilan salah satu). Jangan disamakan nama/digabung tanpa sengaja.
function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="rg-ir">
      <span>{label}</span>
      <span>{value}</span>
    </div>
  )
}

function EmptyWarning() {
  return (
    <div className="rg-note wn">
      Buku ini belum memiliki data. File akan kosong.
    </div>
  )
}

function ErrorBanner({ msg }: { msg: string }) {
  return (
    <div className="rg-note dg" role="alert">
      {msg}
    </div>
  )
}

function ExportBtn({
  state, onClick, label, loadingLabel, doneLabel, disabled,
}: {
  state: ExportState
  onClick: () => void
  label: React.ReactNode
  loadingLabel: string
  doneLabel?: string
  disabled?: boolean
}) {
  return (
    <button
      type="button"
      className={`rg-cta${state === 'done' ? ' ok' : ''}`}
      style={{ marginTop: 14 }}
      data-autofocus
      onClick={onClick}
      disabled={state === 'loading' || state === 'done' || disabled}
    >
      {state === 'done'
        ? <><CheckCircle2 size={16} aria-hidden="true" /> {doneLabel ?? 'Berhasil!'}</>
        : state === 'loading'
        ? loadingLabel
        : label}
    </button>
  )
}
