'use client'
// ─────────────────────────────────────────────
// BuRegDes Next — app/app/_components/FieldRow.tsx
// Label + input untuk form Pengaturan (Info Desa). Diekstrak dari
// app/app/settings/page.tsx (refactoring 2026-08) — perilaku TIDAK
// berubah.
// ─────────────────────────────────────────────

export function FieldRow({
  label,
  value,
  onChange,
  placeholder,
  type = 'text',
  disabled}: {
  label: string
  value: string
  onChange: (v: string) => void
  placeholder?: string
  type?: string
  disabled?: boolean
}) {
  return (
    <div style={{ marginBottom: 12 }}>
      <label
        style={{
          display: 'block',
          fontSize: 11,
          fontWeight: 600,
          color: 'var(--text-muted)',
          textTransform: 'uppercase',
          letterSpacing: '0.06em',
          marginBottom: 5}}
      >
        {label}
      </label>
      <input
        type={type}
        value={value}
        onChange={e => onChange(e.target.value)}
        placeholder={placeholder}
        disabled={disabled}
        style={{
          width: '100%',
          padding: '9px 12px',
          borderRadius: 'var(--radius-md)',
          border: '1.5px solid var(--border)',
          background: disabled ? 'var(--bg-app)' : 'var(--bg-input)',
          color: disabled ? 'var(--text-muted)' : 'var(--text-primary)',
          fontSize: 13,
          outline: 'none',
          boxSizing: 'border-box',
          transition: 'border-color var(--transition-fast)',
          cursor: disabled ? 'not-allowed' : 'text'}}
        onFocus={e => {
          if (!disabled) e.currentTarget.style.borderColor = 'var(--border-focus)'
        }}
        onBlur={e => {
          e.currentTarget.style.borderColor = 'var(--border)'
        }}
      />
    </div>
  )
}
