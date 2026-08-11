'use client'
// ─────────────────────────────────────────────
// BuRegDes Next — app/app/_components/SkeletonCard.tsx
// Kartu skeleton loading untuk tampilan card. Dipakai di
// app/app/page.tsx saat status==='loading' DAN viewMode==='card' —
// disambungkan 2026-08 (sebelumnya ditulis lengkap tapi tidak pernah
// dirender; loading state selalu menampilkan skeleton tabel meski
// user sedang di Card View).
// ─────────────────────────────────────────────

export function SkeletonCard() {
  return (
    <div style={{
      background: 'var(--bg-card)', borderRadius: 12,
      border: '1px solid var(--border)', padding: '14px 14px 10px',
      display: 'flex', flexDirection: 'column', gap: 10,
    }}>
      {[80, 60, 90, 50].map((w, i) => (
        <div key={i} style={{
          height: 11, borderRadius: 4, background: 'var(--border)',
          width: `${w}%`, animation: 'pulse 1.4s ease-in-out infinite',
          animationDelay: `${i * 0.1}s`,
        }} />
      ))}
    </div>
  )
}
