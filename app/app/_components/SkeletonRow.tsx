'use client'
// ─────────────────────────────────────────────
// BuRegDes Next — app/app/_components/SkeletonRow.tsx
// Baris skeleton loading untuk tampilan tabel. Diekstrak dari
// app/app/page.tsx (refactoring 2026-08) — perilaku TIDAK berubah.
// ─────────────────────────────────────────────

import type { BookColumn } from '@/types'

export function SkeletonRow({ cols }: { cols: BookColumn[] }) {
  return (
    <tr>
      {cols.map((col, i) => (
        <td key={col.k} style={{ padding: '11px 12px', width: col.w ?? undefined }}>
          <div style={{
            height: 12, borderRadius: 4, background: 'var(--border)',
            width: i === 0 ? 28 : '75%',
            animation: 'pulse 1.4s ease-in-out infinite',
            animationDelay: `${i * 0.08}s`,
          }} />
        </td>
      ))}
      <td style={{ padding: '11px 8px', width: 110 }} />
    </tr>
  )
}
