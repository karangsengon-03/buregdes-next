'use client'
// ─────────────────────────────────────────────
// Registra Desa — app/app/_components/RowDetailPanel.tsx (Fase 4, BARU)
// Panel detail satu baris: panel samping (≥700px) / sheet bawah (HP).
// Isi: form SEMUA kolom, riwayat baris itu, dan kunci/buka kunci baris.
// Menggantikan CardEditModal dengan handler YANG SAMA — tanpa logika baru:
//  · simpan = onSave per kolom yang berubah (handleUpdateCell di page.tsx),
//    tiap kolom dicoba independen; panel menutup hanya bila tak ada yang
//    gagal (perilaku CardEditModal);
//  · kunci = onToggleLock (handleToggleRowLock di page.tsx);
//  · riwayat = entri baris ini (difilter di page.tsx seperti HistoryDrawer).
// Draft di-init lewat lazy initializer — pemanggil WAJIB memberi
// key={row._id} supaya tiap baris menjadi instance baru.
// Aksesibilitas: role=dialog + aria-modal, fokus masuk ke panel, Tab
// terkurung, Escape menutup, fokus dikembalikan ke pemicu saat tutup.
// ─────────────────────────────────────────────

import { useEffect, useId, useRef, useState } from 'react'
import { X, LockKeyhole, Unlock } from 'lucide-react'
import { DateInputWithToggle } from '@/components/ui/DateInputWithToggle'
import type { BookRow, BookColumn } from '@/types'
import type { HistoryEntry } from '@/hooks/useHistory'
import { Z } from '@/constants/z-index'
import { formatRelativeTime } from '@/lib/bookView'

const HISTORY_PREVIEW = 10

interface RowDetailPanelProps {
  row:        BookRow
  cols:       BookColumn[]
  bookTitle:  string
  /** Terkunci = kunci per-baris ATAU kunci buku → form baca-saja. */
  locked:     boolean
  /** Status kunci per-baris (untuk label tombol). */
  rowLocked:  boolean
  /** false bila kunci buku aktif (tombol kunci baris disembunyikan, seperti di tabel). */
  canToggleLock: boolean
  /** Riwayat baris ini (terbaru di atas). */
  history:        HistoryEntry[]
  historyStatus:  'loading' | 'ready'
  onClose:        () => void
  onSave:         (rowId: string, field: string, value: string | number) => Promise<void>
  onToggleLock:   () => void
  onOpenAllHistory: () => void
}

const origOf = (row: BookRow, k: string) =>
  row[k] !== undefined && row[k] !== null ? String(row[k]) : ''

export function RowDetailPanel({
  row, cols, bookTitle, locked, rowLocked, canToggleLock, history, historyStatus,
  onClose, onSave, onToggleLock, onOpenAllHistory,
}: RowDetailPanelProps) {
  const [draft, setDraft] = useState<Record<string, string>>(() => {
    const init: Record<string, string> = {}
    cols.forEach(c => { if (!c.ro) init[c.k] = origOf(row, c.k) })
    return init
  })
  const [saving, setSaving] = useState(false)
  const panelRef = useRef<HTMLDivElement>(null)
  const titleId  = useId()
  const editable = cols.filter(c => !c.ro)

  // onClose lewat ref: efek di bawah hanya jalan SEKALI saat panel dibuka. Bila efek
  // bergantung langsung pada onClose (yang bisa berganti tiap render induk), fokus
  // akan terlempar ke kolom pertama saat user sedang mengetik.
  const closeRef = useRef(onClose)
  useEffect(() => { closeRef.current = onClose })

  // Fokus masuk ke panel; saat tutup kembalikan ke elemen pemicu. Escape menutup.
  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null
    const first = panelRef.current?.querySelector<HTMLElement>('input:not(:disabled)')
    ;(first ?? panelRef.current?.querySelector<HTMLElement>('button'))?.focus()
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') closeRef.current() }
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      opener?.focus?.()
    }
  }, [])

  // Kurung fokus (Tab / Shift+Tab) di dalam panel
  const trapTab = (e: React.KeyboardEvent) => {
    if (e.key !== 'Tab' || !panelRef.current) return
    const items = Array.from(panelRef.current.querySelectorAll<HTMLElement>('button:not(:disabled), input:not(:disabled)'))
    if (items.length === 0) return
    const first = items[0]
    const last  = items[items.length - 1]
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus() }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus() }
  }

  const handleSave = async () => {
    setSaving(true)
    const failed: string[] = []
    for (const c of editable) {
      const next = (draft[c.k] ?? '').trim()
      if (next === origOf(row, c.k)) continue
      try {
        await onSave(row._id ?? '', c.k, next)
      } catch {
        failed.push(c.l)
      }
    }
    setSaving(false)
    // panel tetap terbuka bila ada kolom yang gagal (page.tsx sudah menampilkan toast error)
    if (failed.length === 0) onClose()
  }

  const setField = (k: string, v: string) => setDraft(prev => ({ ...prev, [k]: v }))

  return (
    <div className="rg-ov dr" style={{ zIndex: Z.OVERLAY_BACKDROP }} onClick={onClose}>
      <div
        ref={panelRef}
        role="dialog" aria-modal="true" aria-labelledby={titleId}
        className="rg-sheet rg-dw"
        style={{ zIndex: Z.OVERLAY_PANEL }}
        onClick={e => e.stopPropagation()}
        onKeyDown={trapTab}
      >
        <div className="rg-sh-top">
          <div>
            <h2 id={titleId}>
              Entri No. {row.no}
              {locked && <span className="rg-tag"><LockKeyhole size={12} aria-hidden="true" /> Terkunci</span>}
            </h2>
            <p className="sub">{bookTitle}</p>
          </div>
          <button type="button" className="rg-ib" onClick={onClose} aria-label="Tutup panel detail">
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        {locked && (
          <div className="rg-lockmsg">
            <LockKeyhole size={14} aria-hidden="true" /> Baris ini terkunci — tidak bisa diedit
          </div>
        )}

        {editable.map(col => col.type === 'date' ? (
          <div key={col.k} className="rg-fl">
            <span>{col.l}</span>
            <div style={{ marginTop: 6 }}>
              <DateInputWithToggle
                value={draft[col.k] ?? ''}
                onChange={v => setField(col.k, v)}
                disabled={locked || saving}
              />
            </div>
          </div>
        ) : (
          <label key={col.k} className="rg-fl">
            {col.l}
            <input
              className={`rg-in${col.type === 'mono' ? ' m' : ''}`}
              type={col.type === 'number' ? 'number' : 'text'}
              value={draft[col.k] ?? ''}
              onChange={e => setField(col.k, e.target.value)}
              disabled={locked || saving}
            />
          </label>
        ))}

        {!locked && (
          <button type="button" className="rg-cta" onClick={handleSave} disabled={saving}>
            {saving ? 'Menyimpan...' : 'Simpan Perubahan'}
          </button>
        )}
        {canToggleLock && (
          <button type="button" className="rg-ghost" onClick={onToggleLock}>
            {rowLocked
              ? <><Unlock size={16} aria-hidden="true" /> Buka kunci baris</>
              : <><LockKeyhole size={16} aria-hidden="true" /> Kunci baris</>}
          </button>
        )}

        <h3 className="rg-sh3">Riwayat baris ini</h3>
        {historyStatus === 'loading' ? (
          <p className="sub" style={{ margin: 0 }}>Memuat riwayat…</p>
        ) : history.length === 0 ? (
          <p className="sub" style={{ margin: 0 }}>Belum ada riwayat.</p>
        ) : (
          <>
            <div className="rg-tm">
              {history.slice(0, HISTORY_PREVIEW).map(e => (
                <div key={e._pushKey} className="rg-ti">
                  <b>{e.colLabel}</b> → {String(e.newVal ?? '')}
                  <small>{e.user} · {formatRelativeTime(e.ts)}</small>
                </div>
              ))}
            </div>
            <button type="button" className="rg-ghost" onClick={onOpenAllHistory}>Lihat semua riwayat</button>
          </>
        )}

        <button type="button" className="rg-ghost" onClick={onClose}>{locked ? 'Tutup' : 'Batal'}</button>
      </div>
    </div>
  )
}
