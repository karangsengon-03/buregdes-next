'use client'
// ─────────────────────────────────────────────
// Registra Desa — app/app/_components/FieldRow.tsx (ditulis ulang Fase 6)
// Satu isian teks berlabel untuk Pengaturan. Kontrak props TIDAK berubah
// (label/value/onChange/placeholder/type/disabled); tampilan memakai kelas
// `.rg-fl` + `.rg-in` (isian 48px, label kapital 12px) dan satuan rem —
// tanpa gaya inline berukuran px, jadi ikut Teks Besar.
// ─────────────────────────────────────────────

export function FieldRow({
  label,
  value,
  onChange,
  placeholder,
  type = 'text',
  disabled,
}: {
  label: string
  value: string
  onChange: (v: string) => void
  placeholder?: string
  type?: string
  disabled?: boolean
}) {
  return (
    <label className="rg-fl">
      {label}
      <input
        className="rg-in"
        type={type}
        value={value}
        onChange={e => onChange(e.target.value)}
        placeholder={placeholder}
        disabled={disabled}
        autoComplete="off"
      />
    </label>
  )
}
