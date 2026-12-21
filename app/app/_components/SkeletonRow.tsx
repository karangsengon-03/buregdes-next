'use client'
// ─────────────────────────────────────────────
// Registra Desa — app/app/_components/SkeletonRow.tsx
// Baris skeleton memuat untuk tampilan tabel (di dalam .rg-tbl).
// ─────────────────────────────────────────────

import type { BookColumn } from '@/types'

export function SkeletonRow({ cols }: { cols: BookColumn[] }) {
  return (
    <tr aria-hidden="true">
      {cols.map((col, i) => (
        <td key={col.k} className={`ro${i === 0 ? ' s1' : ''}`}>
          <div className="rg-sk" style={{ width: i === 0 ? 28 : '75%', animationDelay: `${i * 0.08}s` }} />
        </td>
      ))}
      <td className="sr ro" />
    </tr>
  )
}
