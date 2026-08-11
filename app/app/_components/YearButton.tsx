'use client'
// ─────────────────────────────────────────────
// BuRegDes Next — app/app/_components/YearButton.tsx
// Tombol pilih tahun aktif (dipakai di halaman Pengaturan). Diekstrak
// dari app/app/settings/page.tsx (refactoring 2026-08) — perilaku
// TIDAK berubah.
// ─────────────────────────────────────────────

export function YearButton({
  year,
  active,
  onClick}: {
  year: string
  active: boolean
  onClick: () => void
}) {
  return (
    <button
      onClick={onClick}
      style={{
        flex: 1,
        padding: '10px 4px',
        borderRadius: 'var(--radius-md)',
        border: active ? '1.5px solid var(--accent)' : '1.5px solid var(--border)',
        background: active ? 'var(--accent-subtle)' : 'var(--bg-input)',
        color: active ? 'var(--accent)' : 'var(--text-secondary)',
        fontSize: 13,
        fontWeight: active ? 700 : 500,
        fontFamily: 'var(--font-mono, "JetBrains Mono", monospace)',
        cursor: 'pointer',
        transition: 'all var(--transition-fast)'}}
    >
      {year}
    </button>
  )
}
