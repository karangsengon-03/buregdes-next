'use client'
// ─────────────────────────────────────────────
// BuRegDes Next — DateInputWithToggle
// Input tanggal dengan toggle: date picker ↔ ketik manual
// - Mode picker  : input type="date" (satu tanggal, format otomatis)
// - Mode manual  : input type="text" (bebas, bisa 2+ tanggal)
// - Toggle icon  : Pencil (→ manual) | CalendarDays (→ picker)
// - Mode otomatis terdeteksi dari nilai awal
// ─────────────────────────────────────────────

import { useState, useEffect } from 'react'
import { CalendarDays, Pencil } from 'lucide-react'

// ── Helpers ───────────────────────────────────

/** Konversi apapun → YYYY-MM-DD untuk picker. Gagal → '' */
function toPickerVal(val: string): string {
  const s = val.trim()
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s
  if (/^\d{2}\/\d{2}\/\d{4}$/.test(s)) {
    const [d, m, y] = s.split('/'); return `${y}-${m}-${d}`
  }
  if (/^\d{2}-\d{2}-\d{4}$/.test(s)) {
    const [d, m, y] = s.split('-'); return `${y}-${m}-${d}`
  }
  return ''
}

/** Deteksi mode awal dari nilai tersimpan */
function detectMode(val: string): 'picker' | 'manual' {
  const s = val.trim()
  if (!s) return 'picker'
  // Satu tanggal dengan format yang bisa dikonversi → picker
  if (/^\d{4}-\d{2}-\d{2}$/.test(s))      return 'picker'
  if (/^\d{2}[\/\-]\d{2}[\/\-]\d{4}$/.test(s)) return 'picker'
  // Format lain (2 tanggal, teks bebas) → manual
  return 'manual'
}

// ── Component ─────────────────────────────────

interface DateInputWithToggleProps {
  value:      string
  onChange:   (val: string) => void
  disabled?:  boolean
  /** true = dalam tabel inline (compact), false = dalam modal form */
  compact?:   boolean
  autoFocus?: boolean
  onBlur?:    () => void
  onKeyDown?: (e: React.KeyboardEvent<HTMLInputElement>) => void
}

export function DateInputWithToggle({
  value, onChange, disabled, compact, autoFocus, onBlur, onKeyDown,
}: DateInputWithToggleProps) {
  const [mode, setMode] = useState<'picker' | 'manual'>(() => detectMode(value))

  // Reset ke picker saat nilai dikosongkan (modal baru dibuka)
  useEffect(() => {
    if (!value) setMode('picker')
  }, [value])

  const switchToManual = () => {
    // Konversi YYYY-MM-DD → DD/MM/YYYY supaya user bisa lihat & edit
    if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
      const [y, m, d] = value.split('-')
      onChange(`${d}/${m}/${y}`)
    }
    setMode('manual')
  }

  const switchToPicker = () => {
    const pv = toPickerVal(value)
    onChange(pv) // kosong jika tidak bisa konversi — user perlu pilih ulang
    setMode('picker')
  }

  const btnSize  = compact ? 22 : 26
  const iconSize = compact ? 11 : 13
  const isManual = mode === 'manual'

  return (
    <div style={{ position: 'relative', display: 'flex', alignItems: 'center', width: '100%' }}>
      <input
        autoFocus={autoFocus}
        type={isManual ? 'text' : 'date'}
        value={isManual ? value : (toPickerVal(value) || '')}
        onChange={e => onChange(e.target.value)}
        onBlur={onBlur}
        onKeyDown={onKeyDown}
        disabled={disabled}
        placeholder={isManual ? 'cth: 28/04/2026 atau 28/04/2026 | 27/04/2026' : undefined}
        style={{
          width: '100%',
          padding: compact
            ? `6px ${btnSize + 10}px 6px 8px`
            : `9px ${btnSize + 14}px 9px 12px`,
          fontSize: 14,
          borderRadius: compact ? 6 : 'var(--radius-md)',
          border: `1.5px solid ${compact ? 'var(--accent)' : 'var(--border-input)'}`,
          background: disabled
            ? 'var(--bg-card)'
            : compact ? 'var(--bg-elevated)' : 'var(--bg-input)',
          color: 'var(--text-primary)',
          outline: 'none',
          boxSizing: 'border-box',
          transition: 'border-color var(--transition-fast), box-shadow var(--transition-fast)',
          // highlight manual mode dengan border aksen
          ...(isManual && !compact ? {
            borderColor: 'var(--accent)',
            boxShadow: '0 0 0 3px var(--accent-subtle)',
          } : {}),
        }}
        onFocus={e => {
          if (!disabled && !compact) {
            e.currentTarget.style.borderColor = 'var(--border-focus)'
            e.currentTarget.style.boxShadow   = '0 0 0 3px var(--accent-subtle)'
          }
        }}
        onBlurCapture={e => {
          if (!compact && !isManual) {
            e.currentTarget.style.borderColor = 'var(--border-input)'
            e.currentTarget.style.boxShadow   = 'none'
          }
        }}
      />

      {/* Tombol toggle — onMouseDown preventDefault agar input tidak blur dulu */}
      {!disabled && (
        <button
          type="button"
          tabIndex={-1}
          onMouseDown={e => e.preventDefault()}
          onClick={isManual ? switchToPicker : switchToManual}
          title={isManual
            ? 'Kembali ke date picker (satu tanggal)'
            : 'Ketik manual — untuk 2 atau lebih tanggal dalam satu baris'}
          style={{
            position: 'absolute',
            right: compact ? 4 : 6,
            width: btnSize, height: btnSize,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            borderRadius: compact ? 4 : 6,
            border: 'none', cursor: 'pointer', flexShrink: 0,
            background: isManual ? 'var(--accent-subtle)' : 'transparent',
            color:      isManual ? 'var(--accent)'        : 'var(--text-muted)',
            transition: 'background var(--transition-fast), color var(--transition-fast)',
          }}
          onMouseEnter={e => {
            e.currentTarget.style.background = 'var(--accent-subtle)'
            e.currentTarget.style.color      = 'var(--accent)'
          }}
          onMouseLeave={e => {
            e.currentTarget.style.background = isManual ? 'var(--accent-subtle)' : 'transparent'
            e.currentTarget.style.color      = isManual ? 'var(--accent)'        : 'var(--text-muted)'
          }}
        >
          {isManual ? <CalendarDays size={iconSize} /> : <Pencil size={iconSize} />}
        </button>
      )}
    </div>
  )
}
