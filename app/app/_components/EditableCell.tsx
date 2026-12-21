'use client'
// ─────────────────────────────────────────────
// BuRegDes Next — app/app/_components/EditableCell.tsx
// Sel tabel yang bisa diedit inline (klik → input, Enter/blur →
// simpan, Escape → batal). Diekstrak dari app/app/page.tsx
// (refactoring 2026-08) — perilaku TIDAK berubah, termasuk fix
// audit sebelumnya (commit() tidak menutup editor kalau onSave
// gagal, supaya draft yang sudah diketik user tidak hilang).
// ─────────────────────────────────────────────

import { useState, useRef } from 'react'
import { DateInputWithToggle } from '@/components/ui/DateInputWithToggle'
import type { HighlightPart } from '@/types'
import { HighlightedText } from './HighlightedText'
import { formatDateDisplay, DATA_COLOR, DATA_MONO } from './format'

interface CellProps {
  value:         string | number | undefined
  colKey:        string
  colType?:      string
  rowId:         string
  readOnly?:     boolean
  isMatch?:      boolean
  ellipsis?:     boolean   // true = satu baris + ellipsis, false = bisa wrap
  highlightText: (text: string) => HighlightPart[]
  onSave:        (rowId: string, field: string, value: string | number) => Promise<void>
}

export function EditableCell({ value, colKey, colType, rowId, readOnly, isMatch, ellipsis = true, highlightText, onSave }: CellProps) {
  const [editing, setEditing] = useState(false)
  const [draft,   setDraft]   = useState('')
  const [saving,  setSaving]  = useState(false)
  const inputRef              = useRef<HTMLInputElement>(null)

  const rawDisplay   = value !== undefined && value !== null && value !== ''
    ? String(value) : '—'
  const displayValue = colType === 'date' && rawDisplay !== '—'
    ? formatDateDisplay(value) : rawDisplay
  const isEmpty = displayValue === '—'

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
      // Fase audit 2026-08: sebelumnya finally selalu menutup mode edit
      // walau onSave gagal — draft yang sudah diketik user hilang tanpa
      // penjelasan (onSave/handleUpdateCell sudah menampilkan toast error
      // sendiri, jadi di sini cukup TIDAK menutup editor supaya draft
      // tetap terlihat dan user bisa coba simpan lagi / Escape untuk batal).
    } finally {
      setSaving(false)
    }
  }

  const handleKey = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter')  { e.preventDefault(); commit() }
    if (e.key === 'Escape') { setEditing(false) }
  }

  if (editing) {
    // ── Date cell: pakai DateInputWithToggle (picker ↔ manual) ──
    if (colType === 'date') {
      return (
        <td style={{
          padding: '3px 5px', minWidth: 210,
          background: 'var(--bg-input)',
          boxShadow: '0 0 0 2px var(--accent) inset, 0 0 0 4px var(--accent-subtle)',
          borderRadius: 'var(--radius-sm)',
          borderRight: '1px solid var(--border)',
        }}>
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

    // ── Non-date cell: input teks biasa ──
    return (
      <td className="cell-editing" style={{ padding: '4px 6px' }}>
        <input
          ref={inputRef}
          type={colType === 'number' ? 'number' : 'text'}
          value={draft}
          onChange={e => setDraft(e.target.value)}
          onBlur={commit}
          onKeyDown={handleKey}
          disabled={saving}
          style={{
            width: '100%', padding: '6px 8px', fontSize: 14, borderRadius: 6,
            border: '1.5px solid var(--accent)',
            background: 'var(--bg-elevated)', color: 'var(--text-primary)',
            outline: 'none',
            fontFamily: colType === 'mono'
              ? 'var(--font-mono, "JetBrains Mono", monospace)' : 'inherit',
          }}
        />
      </td>
    )
  }

  const highlightParts = isMatch && !isEmpty ? highlightText(displayValue) : null

  // Warna teks: kosong (muted), mono (amber terang), data biasa (amber)
  const textColor = isEmpty ? 'var(--text-muted)' : colType === 'mono' ? DATA_MONO : DATA_COLOR

  // Kolom nomor (ro): rata tengah, padding sempit, TIDAK dipotong "…" —
  // sebelumnya "200" di HP terpotong jadi "2…" karena lebar kolom 52px.
  const isNoCol = colKey === 'no' && readOnly

  return (
    <td
      onClick={startEdit}
      style={{
        padding: isNoCol ? '11px 4px' : '11px 12px', fontSize: 14,
        textAlign: isNoCol ? 'center' : undefined,
        color: textColor,
        cursor: readOnly ? 'default' : 'pointer',
        transition: 'background var(--transition-fast)',
        fontFamily: colType === 'mono'
          ? 'var(--font-mono, "JetBrains Mono", monospace)' : 'inherit',
        background: isMatch && !isEmpty ? 'rgba(59,130,246,0.06)' : 'transparent',
        borderRight: '1px solid var(--border)',
        overflow: 'hidden',
        textOverflow: isNoCol ? 'clip' : ellipsis ? 'ellipsis' : 'clip',
        whiteSpace: isNoCol ? 'nowrap' : ellipsis ? 'nowrap' : 'normal',
      }}
      onMouseEnter={e => { if (!readOnly) e.currentTarget.style.background = 'var(--bg-elevated)' }}
      onMouseLeave={e => { e.currentTarget.style.background = isMatch && !isEmpty ? 'rgba(59,130,246,0.06)' : 'transparent' }}
    >
      {isEmpty ? '—'
        : highlightParts ? <HighlightedText parts={highlightParts} colType={colType} />
        : displayValue}
    </td>
  )
}
