'use client'
// ─────────────────────────────────────────────
// BuRegDes Next — ExportModal (Session 10)
// 4 opsi: Excel buku ini · Excel semua buku · PDF · Backup/Restore JSON
// ─────────────────────────────────────────────

import { useState, useCallback, useRef } from 'react'
import {
  FileSpreadsheet, FileText, Download, X,
  CheckCircle2, DatabaseBackup, Upload, ChevronRight,
  AlertTriangle,
} from 'lucide-react'
import { useDesaInfo }  from '@/hooks/useDesaInfo'
import { BOOKS }        from '@/constants/books'
import { Z }             from '@/constants/z-index'
import { db }           from '@/lib/firebase'
import { ref, get }     from 'firebase/database'
import { parseRows }    from '@/lib/rows'
import { useDialogA11y } from '@/hooks/useDialogA11y'
import type { BookDef, BookRow } from '@/types'
import type { ValidationResult, RestoreResult } from '@/lib/backupRestore'
import { createLogger } from '@/lib/logger'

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
        (result.desaInfo ? ' Info desa diperbarui.' : '')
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

  const dialogRef = useDialogA11y(open, handleClose)

  if (!open) return null

  const menuItems: {
    id: ActivePanel
    icon: React.ReactNode
    color: string
    bg: string
    title: string
    sub: string
  }[] = [
    {
      id: 'excel-single',
      icon: <FileSpreadsheet size={17} />,
      color: 'var(--success)', bg: 'var(--success-subtle)',
      title: 'Excel — Buku Ini',
      sub: `${book.kode} · ${rows.length} baris`,
    },
    {
      id: 'excel-all',
      icon: <FileSpreadsheet size={17} />,
      color: '#34D399', bg: 'rgba(52,211,153,0.12)',
      title: 'Excel — Semua Buku',
      sub: 'A1–A6 dalam 1 file · 6 sheet',
    },
    {
      id: 'pdf',
      icon: <FileText size={17} />,
      color: '#F87171', bg: 'rgba(248,113,113,0.12)',
      title: 'PDF — Buku Ini',
      sub: `${book.kode} · landscape A4`,
    },
    {
      id: 'backup',
      icon: <DatabaseBackup size={17} />,
      color: 'var(--accent)', bg: 'var(--accent-subtle)',
      title: 'Backup JSON',
      sub: `Snapshot data TA ${year}`,
    },
    {
      id: 'restore',
      icon: <Upload size={17} />,
      color: 'var(--warning)', bg: 'var(--warning-subtle)',
      title: 'Restore JSON',
      sub: 'Upload file backup ke RTDB',
    },
  ]

  return (
    <>
      <div onClick={handleClose} style={{ position: 'fixed', inset: 0, zIndex: Z.OVERLAY_BACKDROP, background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(3px)', WebkitBackdropFilter: 'blur(3px)' }} />

      <div ref={dialogRef} role="dialog" aria-modal="true" aria-label="Export dan backup" tabIndex={-1} style={{
        position: 'fixed', bottom: 0, left: 0, right: 0, zIndex: Z.OVERLAY_PANEL,
        background: 'var(--bg-elevated)',
        borderRadius: '18px 18px 0 0',
        border: '1px solid var(--border)', borderBottom: 'none',
        padding: '0 0 env(safe-area-inset-bottom)',
        maxWidth: 480, margin: '0 auto',
        maxHeight: '90dvh', overflow: 'hidden',
        display: 'flex', flexDirection: 'column',
      }}>
        {/* Handle */}
        <div style={{ display: 'flex', justifyContent: 'center', padding: '10px 0 6px', flexShrink: 0 }}>
          <div style={{ width: 36, height: 4, borderRadius: 2, background: 'var(--border)' }} />
        </div>

        {/* Header */}
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '6px 16px 12px', borderBottom: '1px solid var(--border)', flexShrink: 0,
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {panel && (
              <button onClick={() => { setPanel(null); reset() }} style={{
                width: 32, height: 32, borderRadius: 8, border: 'none',
                background: 'var(--bg-card)', color: 'var(--text-muted)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                cursor: 'pointer', fontSize: 18, fontWeight: 700,
                transition: 'background var(--transition-fast)',
              }}>‹</button>
            )}
            <p style={{ margin: 0, fontSize: 14, fontWeight: 700, color: 'var(--text-primary)' }}>
              {panel === null             ? 'Export & Backup'
               : panel === 'excel-single' ? 'Excel — Buku Ini'
               : panel === 'excel-all'    ? 'Excel — Semua Buku'
               : panel === 'pdf'          ? 'PDF — Buku Ini'
               : panel === 'backup'       ? 'Backup JSON'
               :                           'Restore JSON'}
            </p>
          </div>
          <button onClick={handleClose} style={{
            width: 32, height: 32, borderRadius: 8, border: 'none',
            background: 'transparent', color: 'var(--text-muted)',
            display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer',
            transition: 'background var(--transition-fast)',
          }}
            onMouseEnter={e => e.currentTarget.style.background = 'var(--bg-hover)'}
            onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
          >
            <X size={16} />
          </button>
        </div>

        {/* Content */}
        <div style={{ padding: '12px 16px 20px', overflowY: 'auto', flex: 1 }}>

          {/* ── MENU UTAMA ── */}
          {panel === null && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {menuItems.map((item) => (
                <button key={item.id} onClick={() => goPanel(item.id)} style={{
                  display: 'flex', alignItems: 'center', gap: 12,
                  padding: '12px 14px', borderRadius: 12,
                  border: '1px solid var(--border)', background: 'var(--bg-card)',
                  cursor: 'pointer', textAlign: 'left', width: '100%',
                }}>
                  <div style={{
                    width: 36, height: 36, borderRadius: 'var(--radius-md)', background: item.bg,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    flexShrink: 0, color: item.color,
                  }}>{item.icon}</div>
                  <div style={{ flex: 1 }}>
                    <p style={{ margin: 0, fontSize: 13, fontWeight: 700, color: 'var(--text-primary)' }}>
                      {item.title}
                    </p>
                    <p style={{ margin: 0, fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>
                      {item.sub}
                    </p>
                  </div>
                  <ChevronRight size={14} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
                </button>
              ))}
            </div>
          )}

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
                label={<><Download size={16}/> Download Excel</>}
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
              <div style={{
                marginTop: 12, padding: '10px 12px', borderRadius: 'var(--radius-md)',
                background: 'var(--accent-subtle)', border: '1px solid var(--accent-border)',
                fontSize: 12, color: 'var(--accent)',
              }}>
                Semua 6 buku akan diekspor ke 1 file Excel dengan 6 sheet.
              </div>
              {state === 'error' && <ErrorBanner msg={errMsg} />}
              <ExportBtn
                state={state}
                onClick={handleExcelAll}
                label={<><Download size={16}/> Download Excel Semua Buku</>}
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
                label={<><FileText size={16}/> Download PDF</>}
                loadingLabel="Membuat PDF..."
              />
            </>
          )}

          {/* ── BACKUP ── */}
          {panel === 'backup' && (
            <>
              <InfoRow label="Sumber" value={`data/TA${year} + desaInfo`} />
              <InfoRow label="Format" value="JSON (.json)" />
              <div style={{
                marginTop: 12, padding: '10px 12px', borderRadius: 'var(--radius-md)',
                background: 'var(--accent-subtle)', border: '1px solid var(--accent-border)',
                fontSize: 12, color: 'var(--accent)',
              }}>
                File backup berisi seluruh data tabel dan info desa. Simpan di tempat aman.
              </div>
              {state === 'error' && <ErrorBanner msg={errMsg} />}
              <ExportBtn
                state={state}
                onClick={handleBackup}
                label={<><DatabaseBackup size={16}/> Download Backup JSON</>}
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
                  <div style={{
                    padding: '10px 12px', borderRadius: 'var(--radius-md)',
                    background: 'var(--warning-subtle)', border: '1px solid var(--warning-border)',
                    fontSize: 12, color: 'var(--warning)',
                    display: 'flex', gap: 8, alignItems: 'flex-start',
                  }}>
                    <AlertTriangle size={14} style={{ flexShrink: 0, marginTop: 1 }} />
                    <span>
                      Restore akan <strong>menimpa</strong> data tabel TA {year} dan info desa.
                      Proses ini tidak bisa dibatalkan. File akan diperiksa dulu sebelum ditulis.
                    </span>
                  </div>
                  <InfoRow label="Target" value={`data/TA${year}/tableData`} />
                  <InfoRow label="Format" value="JSON dari Backup BuRegDes" />

                  {state === 'done' && restoreInfo && (
                    <div style={{
                      marginTop: 12, padding: '10px 12px', borderRadius: 'var(--radius-md)',
                      background: 'var(--success-subtle)', border: '1px solid var(--success-border)',
                      fontSize: 12, color: 'var(--success)',
                      display: 'flex', gap: 8, alignItems: 'flex-start',
                    }}>
                      <CheckCircle2 size={14} style={{ flexShrink: 0, marginTop: 1 }} />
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
                    onClick={() => fileInputRef.current?.click()}
                    disabled={state === 'loading'}
                    style={{
                      width: '100%', marginTop: 14, padding: '12px 16px',
                      borderRadius: 'var(--radius-md)', border: '1px solid var(--warning-border)',
                      background: 'var(--warning-subtle)',
                      color: state === 'loading' ? 'var(--text-muted)' : 'var(--warning)',
                      fontSize: 14, fontWeight: 700,
                      display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                      cursor: state === 'loading' ? 'not-allowed' : 'pointer',
                      opacity: state === 'loading' ? 0.72 : 1,
                    }}
                  >
                    {state === 'loading' ? 'Memeriksa file...' : <><Upload size={16}/> Pilih File Backup (.json)</>}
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
                    <div style={{ marginTop: 10 }}>
                      <p style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', margin: '0 0 6px' }}>
                        Akan ditulis
                      </p>
                      {validation.preview.map(p => (
                        <InfoRow key={p.bookId} label={p.bookId} value={`${p.rowCount} baris`} />
                      ))}
                      {validation.hasDesaInfo && <InfoRow label="Info Desa" value="akan diperbarui" />}
                    </div>
                  )}

                  {validation.issues.length > 0 && (
                    <div style={{ marginTop: 10, display: 'flex', flexDirection: 'column', gap: 6 }}>
                      {validation.issues.map((issue, i) => (
                        <div key={i} style={{
                          padding: '8px 10px', borderRadius: 'var(--radius-sm)',
                          background: issue.level === 'error' ? 'var(--danger-subtle)' : 'var(--warning-subtle)',
                          border: `1px solid ${issue.level === 'error' ? 'var(--danger-border)' : 'var(--warning-border)'}`,
                          fontSize: 11.5, color: issue.level === 'error' ? 'var(--danger)' : 'var(--warning)',
                          display: 'flex', gap: 6, alignItems: 'flex-start',
                        }}>
                          <AlertTriangle size={12} style={{ flexShrink: 0, marginTop: 1 }} />
                          <span>{issue.message}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  {!validation.valid && (
                    <div style={{
                      marginTop: 10, padding: '10px 12px', borderRadius: 'var(--radius-md)',
                      background: 'var(--danger-subtle)', border: '1px solid var(--danger-border)',
                      fontSize: 12, color: 'var(--danger)', fontWeight: 600,
                    }}>
                      File ini tidak bisa direstore — lihat masalah di atas. Pilih file lain.
                    </div>
                  )}

                  {state === 'error' && <ErrorBanner msg={errMsg} />}

                  <div style={{ display: 'flex', gap: 8, marginTop: 14 }}>
                    <button
                      onClick={handleCancelRestore}
                      disabled={state === 'loading'}
                      style={{
                        flex: 1, padding: '12px 16px', borderRadius: 'var(--radius-md)',
                        border: '1px solid var(--border)', background: 'transparent',
                        color: 'var(--text-secondary)', fontSize: 14, fontWeight: 600,
                        cursor: state === 'loading' ? 'not-allowed' : 'pointer',
                      }}
                    >
                      Batal
                    </button>
                    {validation.valid && (
                      <button
                        onClick={handleConfirmRestore}
                        disabled={state === 'loading'}
                        style={{
                          flex: 2, padding: '12px 16px', borderRadius: 'var(--radius-md)',
                          border: 'none', background: 'var(--warning)',
                          color: '#1a1200', fontSize: 14, fontWeight: 700,
                          display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                          cursor: state === 'loading' ? 'not-allowed' : 'pointer',
                          opacity: state === 'loading' ? 0.75 : 1,
                        }}
                      >
                        {state === 'loading' ? 'Menulis data...' : <><AlertTriangle size={15}/> Ya, Timpa & Restore</>}
                      </button>
                    )}
                  </div>
                </>
              )}
            </>
          )}

        </div>
      </div>
    </>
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
    <div style={{
      display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start',
      padding: '7px 0', borderBottom: '1px solid var(--border)',
    }}>
      <span style={{ fontSize: 12, color: 'var(--text-muted)', flexShrink: 0, marginRight: 12 }}>
        {label}
      </span>
      <span style={{ fontSize: 12, color: 'var(--text-secondary)', fontWeight: 600, textAlign: 'right' }}>
        {value}
      </span>
    </div>
  )
}

function EmptyWarning() {
  return (
    <div style={{
      marginTop: 12, padding: '10px 12px', borderRadius: 'var(--radius-md)',
      background: 'var(--warning-subtle)', border: '1px solid var(--warning-border)',
      fontSize: 12, color: 'var(--warning)',
    }}>
      Buku ini belum memiliki data. File akan kosong.
    </div>
  )
}

function ErrorBanner({ msg }: { msg: string }) {
  return (
    <div style={{
      marginTop: 12, padding: '10px 12px', borderRadius: 'var(--radius-md)',
      background: 'var(--danger-subtle)', border: '1px solid var(--danger-border)',
      fontSize: 12, color: 'var(--danger)',
    }}>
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
      onClick={onClick}
      disabled={state === 'loading' || state === 'done' || disabled}
      style={{
        width: '100%', marginTop: 14, padding: '12px 16px',
        borderRadius: 'var(--radius-md)', border: 'none',
        background: state === 'done' ? 'var(--success)' : 'var(--accent)',
        color: '#fff', fontSize: 14, fontWeight: 700,
        display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
        cursor: state === 'loading' || state === 'done' || disabled ? 'not-allowed' : 'pointer',
        opacity: state === 'loading' || disabled ? 0.75 : 1,
        transition: 'background 200ms',
      }}
    >
      {state === 'done'
        ? <><CheckCircle2 size={16} /> {doneLabel ?? 'Berhasil!'}</>
        : state === 'loading'
        ? loadingLabel
        : label}
    </button>
  )
}
