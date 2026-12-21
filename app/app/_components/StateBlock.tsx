'use client'
// ─────────────────────────────────────────────
// Registra Desa — app/app/_components/StateBlock.tsx (Fase 4)
// Keadaan kosong / error / tidak ditemukan (prototype `.em`): ikon,
// judul, keterangan, dan (opsional) satu tombol aksi.
// ─────────────────────────────────────────────

import type { ReactNode } from 'react'

interface StateBlockProps {
  icon:      ReactNode
  tone?:     'default' | 'error'
  title:     string
  children?: ReactNode
  action?:   ReactNode
}

export function StateBlock({ icon, tone = 'default', title, children, action }: StateBlockProps) {
  return (
    <div className="rg-em">
      <div className={`ic${tone === 'error' ? ' err' : ''}`} aria-hidden="true">{icon}</div>
      <b>{title}</b>
      {children && <p>{children}</p>}
      {action}
    </div>
  )
}
