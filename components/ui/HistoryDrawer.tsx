'use client'
// ─────────────────────────────────────────────
// Registra Desa — HistoryDrawer (Fase 5: tampilan sheet/dialog)
// Riwayat perubahan: sheet bawah (HP) / dialog tengah (≥700px).
// Nama berkas & ekspor TETAP (impor di page.tsx tidak berubah); props
// TIDAK berubah; logika isRowShifted / groupByDay / formatRelative tetap.
//
// v2.1 (penggabungan): entri = AuditEntry (lib/audit.ts) — edit (nilai lama → baru),
// tambah, hapus (dengan salinan baris → tombol "Pulihkan sebagai baris baru"),
// restore backup. Entri dari `/history` lama ditandai `legacy` (berbasis posisi,
// bisa ditandai "posisi bergeser"). Props baru: `onRestoreRow` (opsional).
// ─────────────────────────────────────────────

import { useId } from 'react'
import { History, X, Clock, AlertTriangle, Plus, Trash2, DatabaseBackup, RotateCcw } from 'lucide-react'
import type { AuditEntry } from '@/lib/audit'
import { describeAction } from '@/lib/audit'
import type { BookRow } from '@/types'
import { ModalShell } from './ModalShell'

interface HistoryDrawerProps {
  open:     boolean
  entries:  AuditEntry[]
  status:   'loading' | 'ready'
  bookName: string
  onClose:  () => void
  /**
   * Baris data buku SAAT INI (opsional). Kalau diberikan, dipakai
   * untuk mencocokkan rowUid tiap entry dengan rowUid baris yang
   * sekarang menempati posisi `ri` — kalau tidak cocok (baris sudah
   * bergeser karena ada penghapusan baris lain), entry ditandai
   * "posisi bergeser" alih-alih diam-diam menampilkan nomor baris
   * yang mungkin sudah salah.
   */
  rows?: BookRow[]
  /** Dipanggil saat pengguna memilih memulihkan baris dari entri 'delete'. Tidak diberikan → tombol tidak tampil. */
  onRestoreRow?: (entry: AuditEntry) => void
}

/**
 * true kalau entry PASTI tidak lagi menunjuk baris yang sama:
 * entry punya rowUid, baris di posisi `ri` sekarang juga punya
 * rowUid, tapi keduanya beda. Kalau salah satu tidak punya rowUid
 * (data lama), kita tidak bisa memastikan — jadi tidak ditandai
 * (lebih baik diam daripada salah menandai).
 */
function isRowShifted(entry: AuditEntry, rows?: BookRow[]): boolean {
  // Hanya entri legacy (berbasis posisi). Entri baru berbasis rowUid → tidak pernah "bergeser".
  if (!entry.legacy || entry.ri === null || !entry.rowUid || !rows) return false
  const current = rows[entry.ri]
  if (!current?.rowUid) return false
  return current.rowUid !== entry.rowUid
}

function formatRelative(ts: number): string {
  if (!ts) return '—'
  const diff = Date.now() - ts
  if (diff < 60_000)    return 'baru saja'
  if (diff < 3_600_000) return `${Math.floor(diff / 60_000)} mnt lalu`
  if (diff < 86_400_000) return `${Math.floor(diff / 3_600_000)} jam lalu`
  return new Date(ts).toLocaleDateString('id-ID', {
    day: '2-digit', month: 'short',
    hour: '2-digit', minute: '2-digit',
  })
}

// Group entries per hari (berdasarkan ts)
function groupByDay(entries: AuditEntry[]): Array<[string, AuditEntry[]]> {
  const groups = new Map<string, AuditEntry[]>()
  for (const e of entries) {
    const d   = e.ts ? new Date(e.ts) : new Date()
    const key = d.toLocaleDateString('id-ID', {
      weekday: 'long', day: '2-digit', month: 'long', year: 'numeric',
    })
    if (!groups.has(key)) groups.set(key, [])
    groups.get(key)!.push(e)
  }
  return Array.from(groups.entries())
}

function truncate(val: string | number | null, max = 40): string {
  if (val === null || val === undefined || val === '') return '(kosong)'
  const s = String(val).replace(/\n/g, ' ↵ ')   // newline → ↵ supaya tidak wrap aneh
  return s.length > max ? s.slice(0, max) + '…' : s
}


/** Ringkasan salinan baris terhapus: beberapa nilai non-kosong pertama (selain no/rowUid). */
function snapshotSummary(snap: Record<string, string | number>): string {
  const vals = Object.entries(snap)
    .filter(([k, v]) => k !== 'no' && k !== 'rowUid' && v !== '' && v !== null && v !== undefined)
    .map(([, v]) => String(v))
  if (vals.length === 0) return '(baris kosong)'
  const text = vals.slice(0, 3).join(' · ')
  return text.length > 80 ? text.slice(0, 80) + '…' : text
}

// Warna avatar deterministik — dari token (palet buku + gradien merek)
const COLORS = ['var(--book-a1)', 'var(--book-a2)', 'var(--book-a6)', 'var(--brand-gradient)']
function userColor(name: string) {
  let h = 0
  for (let i = 0; i < name.length; i++) h = name.charCodeAt(i) + ((h << 5) - h)
  return COLORS[Math.abs(h) % COLORS.length]
}
function initials(name: string) {
  return name.split(/\s+/).slice(0, 2).map(w => w[0]?.toUpperCase() ?? '').join('')
}

export function HistoryDrawer({
  open, entries, status, bookName, onClose, rows, onRestoreRow,
}: HistoryDrawerProps) {
  const titleId = useId()
  if (!open) return null

  const groups = groupByDay(entries)

  return (
    <ModalShell onClose={onClose} titleId={titleId} layer="drawer" scroll>
      <div className="rg-mh">
        <span className="rg-mic wn"><History size={22} aria-hidden="true" /></span>
        <div className="tx">
          <h2 id={titleId}>Riwayat Perubahan</h2>
          <p className="sub">{bookName}</p>
        </div>
        <button type="button" className="rg-ib" onClick={onClose} aria-label="Tutup">
          <X size={20} aria-hidden="true" />
        </button>
      </div>

      <div className="rg-scr rg-mb">
        {/* Loading */}
        {status === 'loading' && (
          <p className="sub" style={{ margin: 0, padding: '24px 0', textAlign: 'center' }}>Memuat riwayat…</p>
        )}

        {/* Empty */}
        {status === 'ready' && entries.length === 0 && (
          <div className="rg-em" style={{ border: 0, padding: '28px 12px' }}>
            <div className="ic"><Clock size={28} aria-hidden="true" /></div>
            <b>Belum ada riwayat</b>
            <p>Perubahan data akan tercatat di sini setelah mengedit sel.</p>
          </div>
        )}

        {/* Entries per hari */}
        {status === 'ready' && groups.map(([day, dayEntries]) => (
          <section key={day} aria-label={day}>
            <h3 className="rg-hd">{day}</h3>

            {dayEntries.map((e, idx) => {
              const shifted  = isRowShifted(e, rows)
              const rowLabel = e.legacy
                ? `Baris ke-${(e.ri ?? 0) + 1}${shifted ? ' (posisi bergeser)' : ''}`
                : e.rowNo !== null && e.rowNo !== '' ? `Baris No. ${e.rowNo}` : ''
              return (
                <div key={`${e._pushKey}-${idx}`} className={`rg-hi${shifted ? ' shift' : ''}`}>
                  <div className="r1">
                    <span className="col">
                      {e.action === 'add' && <Plus size={14} aria-hidden="true" style={{ verticalAlign: '-2px', marginRight: 4 }} />}
                      {e.action === 'delete' && <Trash2 size={14} aria-hidden="true" style={{ verticalAlign: '-2px', marginRight: 4 }} />}
                      {e.action === 'restore' && <DatabaseBackup size={14} aria-hidden="true" style={{ verticalAlign: '-2px', marginRight: 4 }} />}
                      {e.action === 'edit' ? (e.colLabel || e.key) : describeAction(e)}
                    </span>
                    <time>{formatRelative(e.ts)}</time>
                  </div>

                  {e.action === 'edit' && (
                    <>
                      {e.oldVal !== null && (
                        <div className="val" style={{ textDecoration: 'line-through', opacity: 0.65 }}>{truncate(e.oldVal)}</div>
                      )}
                      <div className="val">{truncate(e.newVal)}</div>
                    </>
                  )}

                  {e.action === 'delete' && e.snapshot && (
                    <>
                      <div className="val">{snapshotSummary(e.snapshot)}</div>
                      {onRestoreRow && (
                        <button type="button" className="rg-btn" style={{ marginTop: 8 }} onClick={() => onRestoreRow(e)}>
                          <RotateCcw size={15} aria-hidden="true" /> Pulihkan sebagai baris baru
                        </button>
                      )}
                    </>
                  )}

                  {e.action === 'restore' && e.note && e.note !== describeAction(e) && (
                    <div className="val">{e.note}</div>
                  )}

                  <div className="r3">
                    <span className={shifted ? 'warn' : undefined}>
                      {shifted && <AlertTriangle size={14} aria-hidden="true" />}
                      {rowLabel}
                      {e.legacy && <> · riwayat lama</>}
                    </span>
                    <span className="who">
                      <span className="rg-hav" style={{ background: userColor(e.user) }} aria-hidden="true">
                        {initials(e.user)}
                      </span>
                      <span>{e.user}</span>
                    </span>
                  </div>

                  {shifted && (
                    <p className="shn">
                      Baris ini sudah bergeser posisi karena ada baris lain yang dihapus setelah perubahan ini dicatat — nomor baris di atas mungkin tidak lagi akurat.
                    </p>
                  )}
                </div>
              )
            })}
          </section>
        ))}
      </div>
    </ModalShell>
  )
}
