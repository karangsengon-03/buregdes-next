'use client'
// ─────────────────────────────────────────────
// Registra Desa — SubRowDialog (v2.1)
// Tambah baris sub-nomor: pilih NOMOR baris (mis. 200) → dibuat 200a,
// berikutnya 200b, 200c, … Dipakai saat ada lebih dari satu surat/dokumen
// pada nomor yang sama. Pratinjau label dihitung langsung (lib/rows.nextSubLabel).
// Dipasang bersyarat oleh pemanggil ({open && <SubRowDialog …/>}) sehingga isian
// selalu mulai kosong.
// ─────────────────────────────────────────────

import { useId, useState } from 'react'
import { ListPlus, X } from 'lucide-react'
import { nextSubLabel } from '@/lib/rows'
import { ModalShell } from './ModalShell'

interface SubRowDialogProps {
  rows:     Array<{ no: unknown }>
  loading?: boolean
  onSubmit: (base: number) => void
  onClose:  () => void
}

export function SubRowDialog({ rows, loading = false, onSubmit, onClose }: SubRowDialogProps) {
  const titleId = useId()
  const inputId = useId()
  const [value, setValue] = useState('')

  const base   = /^\d+$/.test(value.trim()) ? Number(value.trim()) : null
  const result = base === null ? null : nextSubLabel(rows, base)
  const label  = result && 'label' in result ? result.label : null
  const error  = value.trim() === '' ? null
    : base === null ? 'Isi dengan angka nomor baris, mis. 200'
    : result && 'error' in result
      ? (result.error === 'full' ? `Nomor ${base} sudah memakai sub-nomor a–z.` : `Baris nomor ${base} belum ada.`)
      : null

  return (
    <ModalShell onClose={onClose} titleId={titleId} layer="dialog" size="sm">
      <form onSubmit={e => { e.preventDefault(); if (base !== null && label && !loading) onSubmit(base) }}>
        <div className="rg-mh">
          <span className="rg-mic"><ListPlus size={22} aria-hidden="true" /></span>
          <div className="tx"><h2 id={titleId}>Tambah baris sub-nomor</h2></div>
          <button type="button" className="rg-ib" onClick={onClose} aria-label="Tutup">
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        <p className="sub" style={{ margin: '14px 0 12px' }}>
          Untuk nomor yang punya lebih dari satu surat. Contoh: nomor 200 → baris <b>200a</b>, lalu <b>200b</b>, dst.
        </p>
        <label className="rg-lbl" htmlFor={inputId}>Nomor baris</label>
        <input
          id={inputId} className="rg-in m" data-autofocus inputMode="numeric" autoComplete="off"
          value={value} onChange={e => setValue(e.target.value)} placeholder="mis. 200"
          aria-invalid={!!error} aria-describedby={`${inputId}-hint`}
        />
        <p id={`${inputId}-hint`} className="rg-note" style={{ minHeight: 22, color: error ? 'var(--danger)' : undefined }} role="status">
          {error ?? (label ? <>Akan dibuat: <b>{label}</b></> : 'Ketik nomor baris yang sudah ada.')}
        </p>

        <button type="submit" className="rg-cta" disabled={!label || loading} style={{ marginTop: 14 }}>
          {loading && <span className="rg-spin" aria-hidden="true" />}
          {loading ? 'Menambah…' : 'Tambah'}
        </button>
        <button type="button" className="rg-ghost" onClick={onClose} disabled={loading}>Batal</button>
      </form>
    </ModalShell>
  )
}
