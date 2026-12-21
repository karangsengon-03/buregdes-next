'use client'
// ─────────────────────────────────────────────
// Registra Desa — app/app/_components/EditableCell.tsx
// Sel tabel yang bisa diedit inline (klik → input, Enter/blur → simpan,
// Escape → batal). Logika TIDAK berubah (termasuk: commit() tidak menutup
// editor bila onSave gagal, supaya draft tidak hilang). Fase 4: hanya
// tampilan — latar sel OPAK lewat CSS (`.rg-tbl td`), tanpa gaya inline
// transparan; hover lewat :hover CSS; kolom No tampil sebagai lencana.
// ─────────────────────────────────────────────

import { useState, useRef } from 'react'
import { DateInputWithToggle } from '@/components/ui/DateInputWithToggle'
import type { HighlightPart } from '@/types'
import { HighlightedText } from './HighlightedText'
import { cellDisplay } from './format'

interface CellProps {
  value:         string | number | undefined
  colKey:        string
  colType?:      string
  rowId:         string
  readOnly?:     boolean
  isMatch?:      boolean
  ellipsis?:     boolean   // true = satu baris + ellipsis, false = bisa wrap
  /** Kolom beku di kiri (kolom No). */
  frozen?:       boolean
  /** Tampilkan nilai sebagai lencana nomor (kolom No). */
  badge?:        boolean
  highlightText: (text: string) => HighlightPart[]
  onSave:        (rowId: string, field: string, value: string | number) => Promise<void>
}

export function EditableCell({
  value, colKey, colType, rowId, readOnly, isMatch, ellipsis = true,
  frozen = false, badge = false, highlightText, onSave,
}: CellProps) {
  const [editing, setEditing] = useState(false)
  const [draft,   setDraft]   = useState('')
  const [saving,  setSaving]  = useState(false)
  const inputRef              = useRef<HTMLInputElement>(null)

  const { text: displayValue, empty: isEmpty } = cellDisplay(colType, value)

  const startEdit = () => {
    if (readOnly) return
    setDraft(value !== undefined && value !== null ? String(value) : '')
    setEditing(true)
    setTimeout(() => inputRef.current?.focus(), 0)
  }

  const commit = async () => {
    const trimmed  = draft.trim()
    const original = value !== undefined && value !== null ? String(value) : ''
    if (trimmed === original) { setEditing(false); return }
    setSaving(true)
    try {
      await onSave(rowId, colKey, trimmed)
      setEditing(false)
    } catch {
      // onSave (handleUpdateCell) sudah menampilkan toast error sendiri; di sini
      // cukup TIDAK menutup editor supaya draft tetap terlihat — user bisa coba
      // simpan lagi atau Escape untuk membatalkan.
    } finally {
      setSaving(false)
    }
  }

  const handleKey = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter')  { e.preventDefault(); commit() }
    if (e.key === 'Escape') { setEditing(false) }
  }

  if (editing) {
    // ── Sel tanggal: DateInputWithToggle (picker ↔ manual) ──
    if (colType === 'date') {
      return (
        <td className="ed" style={{ minWidth: 210 }}>
          <DateInputWithToggle
            value={draft}
            onChange={setDraft}
            onBlur={commit}
            onKeyDown={handleKey}
            disabled={saving}
            compact
            autoFocus
          />
        </td>
      )
    }

    // ── Sel non-tanggal: input teks biasa ──
    return (
      <td className="ed">
        <input
          ref={inputRef}
          className={`rg-ci${colType === 'mono' ? ' m' : ''}`}
          type={colType === 'number' ? 'number' : 'text'}
          value={draft}
          onChange={e => setDraft(e.target.value)}
          onBlur={commit}
          onKeyDown={handleKey}
          disabled={saving}
          aria-label="Ubah nilai sel"
        />
      </td>
    )
  }

  const highlightParts = isMatch && !isEmpty ? highlightText(displayValue) : null
  const content = isEmpty ? '—'
    : highlightParts ? <HighlightedText parts={highlightParts} />
    : displayValue

  const cls = [
    ellipsis ? 'ell' : 'wr',
    colType === 'mono' ? 'm' : '',
    isEmpty ? 'e' : '',
    readOnly ? 'ro' : '',
    frozen ? 's1' : '',
  ].filter(Boolean).join(' ')

  return (
    <td className={cls} onClick={startEdit}>
      {badge && !isEmpty ? <span className="rg-no">{content}</span> : content}
    </td>
  )
}
