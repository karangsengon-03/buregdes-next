'use client'
// ─────────────────────────────────────────────
// BuRegDes Next — app/app/_components/CardEditModal.tsx
// Modal edit satu baris penuh (dipakai di mode Card View). Diekstrak
// dari app/app/page.tsx (refactoring 2026-08) — perilaku TIDAK
// berubah, termasuk fix audit sebelumnya:
// - draft di-init via lazy initializer (bukan useEffect) — pemanggil
//   WAJIB memberi key={row._id} supaya React remount instance baru
//   tiap baris berbeda (lihat komentar di dalam untuk detail).
// - tiap field disimpan independen; satu field gagal tidak
//   menghentikan field lain, dan modal tetap terbuka kalau ada yang
//   gagal (via onSaveError) alih-alih menutup diam-diam.
// ─────────────────────────────────────────────

import { useDialogA11y } from '@/hooks/useDialogA11y'
import { useState } from 'react'
import { LockKeyhole } from 'lucide-react'
import { DateInputWithToggle } from '@/components/ui/DateInputWithToggle'
import type { BookRow, BookColumn } from '@/types'
import { Z } from '@/constants/z-index'

interface CardEditModalProps {
  open:    boolean
  row:     BookRow
  cols:    BookColumn[]
  locked:  boolean
  onClose: () => void
  onSave:  (rowId: string, field: string, value: string | number) => Promise<void>
  /** Dipanggil kalau ada satu atau lebih field gagal disimpan — untuk menampilkan toast dari page.tsx (yang punya akses showToast). */
  onSaveError?: (failedLabels: string[]) => void
}

export function CardEditModal({ open, row, cols, locked, onClose, onSave, onSaveError }: CardEditModalProps) {
  // Fase audit 2026-08: sebelumnya draft di-init lewat useEffect yang
  // jalan ulang setiap `open`/`row`/`cols` berubah — di-flag ESLint
  // set-state-in-effect (pola "Resetting state on prop change"). React
  // menyarankan pola key-based remount untuk kasus ini alih-alih effect
  // (react.dev/learn/you-might-not-need-an-effect#resetting-all-state-
  // when-a-prop-changes): pemanggil MEMBERI `key={cardEditRow._id}`
  // pada <CardEditModal>, sehingga setiap baris berbeda otomatis jadi
  // instance komponen baru — draft bisa dihitung sekali lewat lazy
  // initializer, tidak perlu effect untuk "reset" sama sekali.
  const [draft,  setDraft]  = useState<Record<string, string>>(() => {
    const init: Record<string, string> = {}
    cols.forEach(c => {
      if (!c.ro) init[c.k] = row[c.k] !== undefined && row[c.k] !== null ? String(row[c.k]) : ''
    })
    return init
  })
  const [saving, setSaving] = useState(false)

  const dialogRef = useDialogA11y(open, onClose)

  if (!open) return null

  const handleSave = async () => {
    setSaving(true)
    // Fase audit 2026-08: sebelumnya loop for + await berurutan tanpa
    // try/catch per-field — kalau field ke-N gagal (mis. koneksi putus
    // di tengah), field sebelumnya sudah tersimpan tapi sisanya TIDAK
    // dicoba sama sekali, modal tidak tertutup, dan tidak ada pesan apa
    // pun ke user. Sekarang tiap field dicoba independen (satu field
    // gagal tidak menghentikan field lain), dan modal hanya tertutup
    // kalau SEMUA field berhasil — kalau ada yang gagal, user diberi
    // tahu field mana saja lewat onSaveError, dan modal tetap terbuka
    // supaya bisa dicoba ulang.
    const failed: string[] = []
    for (const c of cols) {
      if (c.ro) continue
      const original = row[c.k] !== undefined && row[c.k] !== null ? String(row[c.k]) : ''
      const next     = (draft[c.k] ?? '').trim()
      if (next === original) continue
      try {
        await onSave(row._id ?? '', c.k, next)
      } catch {
        failed.push(c.l)
      }
    }
    setSaving(false)
    if (failed.length > 0) {
      onSaveError?.(failed)
      return // modal tetap terbuka — user bisa lihat field mana masih beda & coba lagi
    }
    onClose()
  }

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed', inset: 0, zIndex: Z.DRAWER_BACKDROP,
        background: 'rgba(0,0,0,0.6)',
        backdropFilter: 'blur(3px)',
        WebkitBackdropFilter: 'blur(3px)',
        display: 'flex', alignItems: 'flex-end',
        animation: 'fadeIn 150ms ease',
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label={`Edit baris No. ${row.no}`}
        tabIndex={-1}
        onClick={e => e.stopPropagation()}
        style={{
          width: '100%', maxWidth: 480, margin: '0 auto',
          background: 'var(--bg-elevated)',
          borderRadius: '16px 16px 0 0',
          padding: '0 16px calc(16px + env(safe-area-inset-bottom))',
          animation: 'slideUp 200ms ease',
          maxHeight: '85vh', overflowY: 'auto',
        }}
      >
        {/* Handle */}
        <div style={{ display: 'flex', justifyContent: 'center', padding: '10px 0 6px' }}>
          <div style={{ width: 36, height: 4, borderRadius: 2, background: 'var(--border)' }} />
        </div>
        <p style={{ margin: '0 0 14px', fontSize: 15, fontWeight: 700, color: 'var(--text-primary)' }}>
          Edit Baris No. {row.no}
        </p>
        {locked && (
          <div style={{
            padding: '8px 12px', borderRadius: 'var(--radius-sm)', marginBottom: 12,
            background: 'var(--warning-subtle)', border: '1px solid var(--warning-border)',
            fontSize: 13, color: 'var(--warning)',
            display: 'flex', alignItems: 'center', gap: 6,
          }}>
            <LockKeyhole size={13} /> Baris ini terkunci — tidak bisa diedit
          </div>
        )}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {cols.filter(c => !c.ro).map(col => (
            <div key={col.k}>
              <label style={{
                fontSize: 11, fontWeight: 600, color: 'var(--text-muted)',
                display: 'block', marginBottom: 4,
                textTransform: 'uppercase', letterSpacing: '0.06em',
              }}>
                {col.l}
              </label>
              {col.type === 'date' ? (
                <DateInputWithToggle
                  value={draft[col.k] ?? ''}
                  onChange={val => setDraft(prev => ({ ...prev, [col.k]: val }))}
                  disabled={locked || saving}
                />
              ) : (
                <input
                  type={col.type === 'number' ? 'number' : 'text'}
                  value={draft[col.k] ?? ''}
                  onChange={e => setDraft(prev => ({ ...prev, [col.k]: e.target.value }))}
                  disabled={locked || saving}
                  style={{
                    width: '100%', padding: '9px 12px', fontSize: 14,
                    borderRadius: 'var(--radius-md)', border: '1.5px solid var(--border-input)',
                    background: locked ? 'var(--bg-card)' : 'var(--bg-input)',
                    color: 'var(--text-primary)', outline: 'none',
                    fontFamily: col.type === 'mono'
                      ? 'var(--font-mono, "JetBrains Mono", monospace)' : 'inherit',
                    boxSizing: 'border-box',
                    transition: 'border-color var(--transition-fast), box-shadow var(--transition-fast)',
                  }}
                  onFocus={e => { if (!locked) { e.currentTarget.style.borderColor = 'var(--border-focus)'; e.currentTarget.style.boxShadow = '0 0 0 3px var(--accent-subtle)' } }}
                  onBlur={e => { e.currentTarget.style.borderColor = 'var(--border-input)'; e.currentTarget.style.boxShadow = 'none' }}
                />
              )}
            </div>
          ))}
        </div>
        <div style={{ display: 'flex', gap: 8, marginTop: 16 }}>
          <button
            onClick={onClose}
            style={{
              flex: 1, padding: '11px', borderRadius: 'var(--radius-md)', fontSize: 14, fontWeight: 600,
              border: '1px solid var(--border)', background: 'transparent',
              color: 'var(--text-secondary)', cursor: 'pointer',
              transition: 'background var(--transition-fast)',
            }}
            onMouseEnter={e => e.currentTarget.style.background = 'var(--bg-hover)'}
            onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
          >Batal</button>
          {!locked && (
            <button
              onClick={handleSave}
              disabled={saving}
              style={{
                flex: 2, padding: '11px', borderRadius: 'var(--radius-md)', fontSize: 14, fontWeight: 700,
                border: 'none', background: 'var(--accent)', color: '#fff',
                cursor: saving ? 'not-allowed' : 'pointer', opacity: saving ? 0.7 : 1,
                transition: 'background var(--transition-fast)',
              }}
            >{saving ? 'Menyimpan...' : 'Simpan'}</button>
          )}
        </div>
      </div>
    </div>
  )
}
