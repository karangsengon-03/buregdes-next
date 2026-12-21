'use client'
// ─────────────────────────────────────────────
// BuRegDes Next — SubRowDialog
// Tambah baris sub-nomor: pilih NOMOR baris (mis. 200) → dibuat 200a,
// berikutnya 200b, 200c, … Dipakai saat ada lebih dari satu surat/dokumen
// pada nomor yang sama.
// ─────────────────────────────────────────────

import { useState } from 'react'
import { ListPlus, X } from 'lucide-react'
import { Z } from '@/constants/z-index'
import { useDialogA11y } from '@/hooks/useDialogA11y'
import { nextSubLabel } from '@/lib/rows'

interface SubRowDialogProps {
  open:     boolean
  rows:     Array<{ no: unknown }>
  loading?: boolean
  onSubmit: (base: number) => void
  onClose:  () => void
}

export function SubRowDialog({ open, rows, loading = false, onSubmit, onClose }: SubRowDialogProps) {
  const [value, setValue] = useState('')
  const dialogRef = useDialogA11y(open, onClose)
  if (!open) return null

  const base   = /^\d+$/.test(value.trim()) ? Number(value.trim()) : null
  const result = base === null ? null : nextSubLabel(rows, base)
  const label  = result && 'label' in result ? result.label : null
  const error  = value.trim() === '' ? null
    : base === null ? 'Isi dengan angka nomor baris, mis. 200'
    : result && 'error' in result
      ? (result.error === 'full' ? `Nomor ${base} sudah memakai sub-nomor a–z.` : `Baris nomor ${base} belum ada.`)
      : null

  return (
    <div onClick={onClose} style={{
      position: 'fixed', inset: 0, zIndex: Z.DIALOG, display: 'flex',
      alignItems: 'center', justifyContent: 'center', padding: 16,
      background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(3px)', WebkitBackdropFilter: 'blur(3px)',
    }}>
      <div
        ref={dialogRef}
        role="dialog" aria-modal="true" aria-label="Tambah baris sub-nomor" tabIndex={-1}
        onClick={e => e.stopPropagation()}
        style={{
          width: '100%', maxWidth: 360, borderRadius: 'var(--radius-xl)',
          background: 'var(--bg-elevated)', border: '1px solid var(--border)',
          boxShadow: '0 20px 60px rgba(0,0,0,0.5)', overflow: 'hidden',
        }}
      >
       <form onSubmit={e => { e.preventDefault(); if (base !== null && label && !loading) onSubmit(base) }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '14px 16px', borderBottom: '1px solid var(--border)' }}>
          <div style={{ width: 36, height: 36, borderRadius: 10, background: 'var(--accent-subtle)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <ListPlus size={18} style={{ color: 'var(--accent)' }} />
          </div>
          <span style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-primary)', flex: 1 }}>Tambah baris sub-nomor</span>
          <button type="button" onClick={onClose} aria-label="Tutup"
            style={{ width: 32, height: 32, display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: 8, border: 'none', background: 'transparent', color: 'var(--text-muted)', cursor: 'pointer' }}>
            <X size={16} />
          </button>
        </div>

        <div style={{ padding: '16px 16px 8px' }}>
          <p style={{ fontSize: 13, color: 'var(--text-secondary)', margin: '0 0 12px', lineHeight: 1.6 }}>
            Untuk nomor yang punya lebih dari satu surat. Contoh: nomor 200 → baris <b>200a</b>, lalu <b>200b</b>, dst.
          </p>
          <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: 6 }}>
            Nomor baris
          </label>
          <input
            autoFocus inputMode="numeric" value={value}
            onChange={e => setValue(e.target.value)}
            placeholder="mis. 200"
            style={{
              width: '100%', padding: '10px 12px', fontSize: 16, borderRadius: 8,
              border: `1.5px solid ${error ? 'var(--danger)' : 'var(--accent)'}`,
              background: 'var(--bg-input)', color: 'var(--text-primary)', outline: 'none',
            }}
          />
          <p style={{ fontSize: 13, margin: '10px 0 0', minHeight: 20, color: error ? 'var(--danger)' : 'var(--text-secondary)' }}>
            {error ?? (label ? <>Akan dibuat: <b>{label}</b></> : '')}
          </p>
        </div>

        <div style={{ display: 'flex', gap: 8, padding: '8px 16px 16px' }}>
          <button type="button" onClick={onClose}
            style={{ flex: 1, padding: '10px', borderRadius: 8, border: '1px solid var(--border)', background: 'transparent', color: 'var(--text-secondary)', fontWeight: 600, fontSize: 13, cursor: 'pointer' }}>
            Batal
          </button>
          <button type="submit" disabled={!label || loading}
            style={{ flex: 1, padding: '10px', borderRadius: 8, border: 'none', background: 'var(--accent)', color: '#fff', fontWeight: 700, fontSize: 13, cursor: label && !loading ? 'pointer' : 'not-allowed', opacity: label && !loading ? 1 : 0.5 }}>
            {loading ? 'Menambah…' : 'Tambah'}
          </button>
        </div>
       </form>
      </div>
    </div>
  )
}
