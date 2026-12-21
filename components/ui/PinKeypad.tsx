'use client'
// ─────────────────────────────────────────────
// Registra Desa — components/ui/PinKeypad.tsx (Fase 5, BARU)
// Keypad angka + titik indikator untuk langkah PIN LockModal.
//  · Titik = jumlah digit yang sudah dimasukkan (minimal 4 titik kosong,
//    bertambah sampai maxLength 6). Tombol mata menampilkan angkanya.
//  · TIDAK mengirim otomatis pada angka ke-4 — pengiriman hanya lewat tombol
//    konfirmasi di LockModal (atau Enter di papan ketik fisik).
//  · Papan ketik fisik tetap berfungsi: <input> sungguhan (tak terlihat,
//    inputMode=none agar papan ketik layar tidak muncul) + penangan tombol
//    saat fokus ada di tombol keypad (angka, Backspace, Enter).
// Komponen ini hanya menampilkan & melaporkan perubahan nilai; aturan
// PIN (4–6 angka, pesan galat, alur) tetap di LockModal.
// ─────────────────────────────────────────────

import type { KeyboardEvent, Ref } from 'react'
import { Delete, Eye, EyeOff } from 'lucide-react'

interface PinKeypadProps {
  value: string
  onChange: (next: string) => void
  /** Enter di papan ketik fisik. */
  onEnter: () => void
  inputRef: Ref<HTMLInputElement>
  show: boolean
  onToggleShow: () => void
  /** Nama aksesibel isian PIN. */
  label: string
  invalid?: boolean
  disabled?: boolean
  maxLength?: number
}

const DIGITS = ['1', '2', '3', '4', '5', '6', '7', '8', '9'] as const

export function PinKeypad({
  value, onChange, onEnter, inputRef, show, onToggleShow, label, invalid = false, disabled = false, maxLength = 6,
}: PinKeypadProps) {
  const press = (d: string) => {
    if (disabled || value.length >= maxLength) return
    onChange(value + d)
  }
  const back = () => {
    if (disabled || value.length === 0) return
    onChange(value.slice(0, -1))
  }

  // Fokus bisa berada di tombol keypad setelah diketuk — papan ketik fisik tetap harus bekerja.
  const onRootKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const t = e.target as HTMLElement
    if (t.tagName === 'INPUT') return            // isian sungguhan menangani sendiri
    if (e.ctrlKey || e.metaKey || e.altKey) return
    if (/^\d$/.test(e.key)) { e.preventDefault(); press(e.key) }
    else if (e.key === 'Backspace') { e.preventDefault(); back() }
    else if (e.key === 'Enter' && t.tagName !== 'BUTTON') { e.preventDefault(); onEnter() }
  }

  const cells = Math.max(4, value.length)

  return (
    <div className={`rg-pin${invalid ? ' bad' : ''}`} onKeyDown={onRootKey}>
      <div className="rg-dots-w">
        <div className="rg-dots" aria-hidden="true">
          {Array.from({ length: cells }, (_, i) => {
            if (i >= value.length) return <i key={i} />
            return show ? <b key={i}>{value[i]}</b> : <i key={i} className="f" />
          })}
        </div>
        <input
          ref={inputRef}
          data-autofocus
          className="rg-pin-in"
          type={show ? 'text' : 'password'}
          inputMode="none"
          autoComplete="off"
          aria-label={label}
          aria-invalid={invalid || undefined}
          value={value}
          maxLength={maxLength}
          disabled={disabled}
          onChange={e => onChange(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter') onEnter() }}
        />
      </div>
      <span className="rg-sr" aria-live="polite">{value.length} dari {maxLength} angka</span>

      <div className="rg-kp" role="group" aria-label="Keypad angka">
        {DIGITS.map(d => (
          <button key={d} type="button" disabled={disabled} onClick={() => press(d)}>{d}</button>
        ))}
        <button
          type="button" className="fn" disabled={disabled} onClick={onToggleShow}
          aria-pressed={show} aria-label={show ? 'Sembunyikan PIN' : 'Tampilkan PIN'}
        >
          {show ? <EyeOff size={22} aria-hidden="true" /> : <Eye size={22} aria-hidden="true" />}
        </button>
        <button type="button" disabled={disabled} onClick={() => press('0')}>0</button>
        <button
          type="button" className="fn" disabled={disabled || value.length === 0} onClick={back}
          aria-label="Hapus angka terakhir"
        >
          <Delete size={22} aria-hidden="true" />
        </button>
      </div>
    </div>
  )
}
