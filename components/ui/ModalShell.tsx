'use client'
// ─────────────────────────────────────────────
// Registra Desa — components/ui/ModalShell.tsx (Fase 5, BARU)
// Kerangka bersama semua modal: latar `.rg-ov.ct` + sheet `.rg-sheet`.
// HP (<700px) = sheet bawah; ≥700px = dialog di tengah (CSS .rg-ov.ct).
// Panel samping hanya untuk detail baris (RowDetailPanel, Fase 4).
// role=dialog + aria-modal; fokus/Tab/Escape lewat useDialogA11y.
// Latar menutup dialog HANYA bila tekan DAN lepas terjadi di latar —
// menyeret seleksi teks dari isian ke luar sheet tidak menutup dialog.
// z-index dari constants/z-index.ts (lapisan 'overlay' | 'drawer' | 'dialog').
// ─────────────────────────────────────────────

import { useRef, type ReactNode } from 'react'
import { Z } from '@/constants/z-index'
import { useDialogA11y } from './useDialogA11y'

type Layer = 'overlay' | 'drawer' | 'dialog'

const LAYERS: Record<Layer, readonly [number, number]> = {
  overlay: [Z.OVERLAY_BACKDROP, Z.OVERLAY_PANEL],
  drawer:  [Z.DRAWER_BACKDROP,  Z.DRAWER_PANEL],
  dialog:  [Z.DIALOG,           Z.DIALOG],
}

interface ModalShellProps {
  onClose: () => void
  /** id elemen judul (h2) — untuk aria-labelledby. */
  titleId: string
  describedBy?: string
  layer?: Layer
  role?: 'dialog' | 'alertdialog'
  /** Lebar sempit (dialog konfirmasi). */
  size?: 'sm'
  /** Isi menggulir sendiri (kepala tetap): pakai bersama <div className="rg-scr">. */
  scroll?: boolean
  /** Berubah → fokus dipindah ulang (pindah langkah/panel). */
  refocusKey?: string
  children: ReactNode
}

export function ModalShell({
  onClose, titleId, describedBy, layer = 'overlay', role = 'dialog', size, scroll, refocusKey, children,
}: ModalShellProps) {
  const panelRef   = useRef<HTMLDivElement>(null)
  const downInside = useRef(false)
  useDialogA11y(panelRef, onClose, refocusKey)
  const [zBackdrop, zPanel] = LAYERS[layer]

  return (
    <div
      className="rg-ov ct"
      style={{ zIndex: zBackdrop }}
      onPointerDown={e => { downInside.current = e.target !== e.currentTarget }}
      onClick={e => {
        if (e.target === e.currentTarget && !downInside.current) onClose()
        downInside.current = false
      }}
    >
      <div
        ref={panelRef}
        role={role}
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={describedBy}
        tabIndex={-1}
        className={`rg-sheet${size === 'sm' ? ' sm' : ''}${scroll ? ' col' : ''}`}
        style={{ zIndex: zPanel }}
      >
        {children}
      </div>
    </div>
  )
}
