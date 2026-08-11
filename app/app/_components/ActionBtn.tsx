'use client'
// ─────────────────────────────────────────────
// BuRegDes Next — app/app/_components/ActionBtn.tsx
// Tombol aksi kecil generik (dipakai di SubHeader: toggle riwayat,
// toggle kunci). Diekstrak dari app/app/page.tsx (refactoring
// 2026-08) — perilaku TIDAK berubah, murni dipindah.
// ─────────────────────────────────────────────

export function ActionBtn({
  onClick, title, children,
  active = false,
  activeColor = 'var(--accent)',
  activeBg = 'var(--accent-subtle)',
  activeBorder,
}: {
  onClick: () => void
  title: string
  children: React.ReactNode
  active?: boolean
  activeColor?: string
  activeBg?: string
  activeBorder?: string
}) {
  return (
    <button
      onClick={onClick}
      title={title}
      style={{
        width: 44, height: 44, display: 'flex', alignItems: 'center', justifyContent: 'center',
        borderRadius: 8, flexShrink: 0, cursor: 'pointer',
        border: `1px solid ${active && activeBorder ? activeBorder : 'var(--border)'}`,
        background: active ? activeBg : 'transparent',
        color: active ? activeColor : 'var(--text-muted)',
        transition: 'background var(--transition-fast), color var(--transition-fast)',
      }}
      onMouseEnter={e => { e.currentTarget.style.background = activeBg; e.currentTarget.style.color = activeColor }}
      onMouseLeave={e => {
        e.currentTarget.style.background = active ? activeBg : 'transparent'
        e.currentTarget.style.color = active ? activeColor : 'var(--text-muted)'
      }}
    >
      {children}
    </button>
  )
}
