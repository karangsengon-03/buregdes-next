'use client'
// ─────────────────────────────────────────────
// Registra Desa — ConfirmDialog (Fase 5: tampilan sheet/dialog)
// Konfirmasi aksi destruktif (hapus baris). Props TIDAK berubah.
// HP: sheet bawah; ≥700px: dialog di tengah. Tombol aksi bernada bahaya
// (--danger); fokus awal di "Batal" supaya Enter tidak langsung menghapus.
// Escape / klik latar / X = batal (seperti sebelumnya).
// ─────────────────────────────────────────────

import { useId } from 'react'
import { AlertTriangle, X } from 'lucide-react'
import { ModalShell } from './ModalShell'

interface ConfirmDialogProps {
  open: boolean
  title?: string
  message: string
  confirmLabel?: string
  cancelLabel?: string
  onConfirm: () => void
  onCancel: () => void
  loading?: boolean
  /** 'danger' (bawaan, merah) untuk aksi merusak; 'primary' untuk aksi biasa (kunci massal, pulihkan baris). */
  tone?: 'danger' | 'primary'
}

export function ConfirmDialog({
  open,
  title = 'Konfirmasi',
  message,
  confirmLabel = 'Hapus',
  cancelLabel = 'Batal',
  onConfirm,
  onCancel,
  loading = false,
  tone = 'danger',
}: ConfirmDialogProps) {
  const titleId = useId()
  const descId  = useId()

  if (!open) return null

  return (
    <ModalShell onClose={onCancel} titleId={titleId} describedBy={descId} layer="dialog" role="alertdialog" size="sm">
      <div className="rg-mh">
        <span className={`rg-mic${tone === 'danger' ? ' dg' : ' wn'}`}><AlertTriangle size={22} aria-hidden="true" /></span>
        <div className="tx"><h2 id={titleId}>{title}</h2></div>
        <button type="button" className="rg-ib" onClick={onCancel} aria-label="Tutup">
          <X size={20} aria-hidden="true" />
        </button>
      </div>

      <p id={descId} className="sub" style={{ margin: '14px 0' }}>{message}</p>

      <button type="button" className={`rg-cta${tone === 'danger' ? ' dg' : ''}`} onClick={onConfirm} disabled={loading}>
        {loading && <span className="rg-spin" aria-hidden="true" />}
        {confirmLabel}
      </button>
      <button type="button" className="rg-ghost" data-autofocus onClick={onCancel} disabled={loading}>
        {cancelLabel}
      </button>
    </ModalShell>
  )
}
