'use client'
// ─────────────────────────────────────────────
// Registra Desa — app/app/_components/SkeletonCard.tsx
// Kartu skeleton memuat untuk tampilan Kartu.
// ─────────────────────────────────────────────

export function SkeletonCard() {
  return (
    <div className="rg-ec" aria-hidden="true" style={{ padding: '16px 14px', display: 'flex', flexDirection: 'column', gap: 12 }}>
      {[80, 60, 90, 50].map((w, i) => (
        <div key={i} className="rg-sk" style={{ width: `${w}%`, animationDelay: `${i * 0.1}s` }} />
      ))}
    </div>
  )
}
