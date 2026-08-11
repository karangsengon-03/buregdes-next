'use client'
// ─────────────────────────────────────────────
// BuRegDes Next — app/app/_components/Section.tsx
// Wrapper section untuk halaman Pengaturan (kartu dengan header
// icon+judul+badge, lalu konten). Diekstrak dari
// app/app/settings/page.tsx (refactoring 2026-08) — perilaku TIDAK
// berubah.
// ─────────────────────────────────────────────

export function Section({
  icon,
  title,
  subtitle,
  badge,
  children}: {
  icon: React.ReactNode
  title: string
  subtitle?: string
  badge?: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <div
      style={{
        background: 'var(--bg-card)',
        borderRadius: 'var(--radius-lg)',
        border: '1px solid var(--border)',
        overflow: 'hidden',
        marginBottom: 12}}
    >
      {/* Section header */}
      <div
        style={{
          padding: '14px 16px 10px',
          borderBottom: '1px solid var(--border)',
          display: 'flex',
          alignItems: 'center',
          gap: 10}}
      >
        <div
          style={{
            width: 36,
            height: 36,
            borderRadius: 9,
            background: 'var(--accent-subtle)',
            border: '1px solid var(--accent-border)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0}}
        >
          {icon}
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <p style={{ margin: 0, fontSize: 13, fontWeight: 700, color: 'var(--text-primary)' }}>
            {title}
          </p>
          {subtitle && (
            <p style={{ margin: 0, fontSize: 11, color: 'var(--text-muted)', marginTop: 1 }}>
              {subtitle}
            </p>
          )}
        </div>
        {badge}
      </div>

      {/* Section content */}
      <div style={{ padding: '14px 16px' }}>
        {children}
      </div>
    </div>
  )
}
