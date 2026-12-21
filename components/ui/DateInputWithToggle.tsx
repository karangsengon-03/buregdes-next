'use client'
// ─────────────────────────────────────────────
// BuRegDes Next — DateInputWithToggle
// Input tanggal dengan toggle: date picker ↔ ketik manual
// - Mode picker  : input type="date" (satu tanggal, format otomatis)
// - Mode manual  : input type="text" (bebas, bisa 2+ tanggal)
// - Toggle icon  : Pencil (→ manual) | CalendarDays (→ picker)
// - Mode otomatis terdeteksi dari nilai awal
// Fase 7 (B19): ukuran sentuh — HANYA tampilan, logika tidak berubah.
//   · Di panel/modal (compact=false): isian setinggi 48px (sama dengan .rg-in),
//     tombol toggle 44×44.
//   · Di sel tabel (compact): isian 44px, tombol toggle 36×36 (= tombol aksi
//     baris). Sebelumnya ±38px / 22–26px (di bawah 44px, spec F).
//   · Ukuran font memakai rem (mengikuti Teks Besar), bukan px.
// ─────────────────────────────────────────────

import { useState } from 'react'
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

  // Fase audit 2026-08: sebelumnya "reset ke picker saat value dikosongkan"
  // dilakukan lewat useEffect + setState — di-flag ESLint set-state-in-effect
  // karena ini derivasi dari prop `value` yang sudah tersedia saat render
  // (pola "Adjusting state on prop change in an Effect" yang react.dev
  // sarankan dihindari). Sekarang dipakai pola resmi "adjust state during
  // rendering" (react.dev/learn/you-might-not-need-an-effect#adjusting-
  // some-state-when-a-prop-changes): bandingkan value dengan value dari
  // render sebelumnya LANGSUNG saat render, bukan lewat effect setelah
  // commit — menghindari satu render pass tambahan yang stale.
  const [prevValue, setPrevValue] = useState(value)
  if (value !== prevValue) {
    setPrevValue(value)
    if (!value) setMode('picker')
  }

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
    // Fase audit 2026-08: sebelumnya kalau format manual tidak bisa
    // dikonversi (mis. dua tanggal "28/04/2026 dan 30/04/2026" —
    // justru use case utama kenapa mode manual ada), beralih ke
    // picker langsung MENGOSONGKAN nilai tanpa peringatan apa pun.
    // Sekarang: kalau ada isi yang akan hilang, minta konfirmasi
    // dulu. Kalau isinya memang sudah kosong atau bisa dikonversi
    // sempurna, tidak ada apa pun yang hilang — langsung pindah
    // tanpa mengganggu, seperti sebelumnya.
    const wouldLoseData = value.trim() !== '' && pv === ''
    if (wouldLoseData) {
      const ok = window.confirm(
        `Isian "${value}" tidak bisa ditampilkan di date picker (mungkin berisi lebih dari satu tanggal) dan akan DIKOSONGKAN kalau dilanjutkan.\n\nLanjutkan dan kosongkan isian ini?`
      )
      if (!ok) return
    }
    onChange(pv) // kosong jika tidak bisa konversi (sudah dikonfirmasi user di atas kalau ada isi)
    setMode('picker')
  }

  const btnSize  = compact ? 36 : 44
  const iconSize = compact ? 14 : 16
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
          height: compact ? 44 : 48,
          padding: compact
            ? `0 ${btnSize + 8}px 0 10px`
            : `0 ${btnSize + 8}px 0 14px`,
          fontSize: compact ? '0.875rem' : '0.9375rem',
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
            right: compact ? 4 : 2,
            width: btnSize, height: btnSize,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            borderRadius: compact ? 6 : 10,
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
