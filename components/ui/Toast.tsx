'use client'
// ─────────────────────────────────────────────
// Registra Desa — Toast (Fase 5, K8)
// Notifikasi global · variant: success/error/warning/info.
//  · Muncul di ATAS, tepat di bawah Topbar (CSS .rg-toast-w) — tidak menutupi
//    "+ Tambah baris" di dasar kartu tabel.
//  · TANPA tombol X; hilang otomatis oleh timer AppContext (durasi per
//    panggilan `duration ?? 3000` dan antrean "+N" tidak berubah).
//  · pointer-events: none — tidak pernah menangkap ketukan/klik.
//  · Pembungkus live-region selalu ada supaya pembaca layar mengumumkan toast
//    baru; error/warning memakai role=alert, success/info role=status.
//  · Animasi masuk hanya saat toast BARU muncul (key = id toast); garis
//    sisa waktu di dasar dimulai ulang tepat saat timer AppContext dijadwal
//    ulang (antrean berubah).
// Sumber data tetap `toastQueue` dari AppContext (state lama tidak diubah).
// ─────────────────────────────────────────────

import { CheckCircle, XCircle, AlertTriangle, Info } from 'lucide-react'
import { useApp } from '@/contexts/AppContext'
import { Z } from '@/constants/z-index'

const ICONS = {
  success: CheckCircle,
  error:   XCircle,
  warning: AlertTriangle,
  info:    Info,
} as const

export function Toast() {
  const { toastQueue } = useApp()

  const toast = toastQueue[0]
  const queuedAfter = toastQueue.length - 1
  const variant = toast?.variant ?? 'info'
  const Icon = ICONS[variant]

  return (
    <div className="rg-toast-w" style={{ zIndex: Z.TOAST }} aria-live="polite" aria-atomic="true">
      {toast && (
        <div
          key={toast.id}
          role={variant === 'error' || variant === 'warning' ? 'alert' : 'status'}
          className={`rg-toast ${variant}`}
        >
          <Icon size={18} className="i" aria-hidden="true" />
          <span className="msg">{toast.message}</span>
          {queuedAfter > 0 && (
            <span className="more" aria-label={`${queuedAfter} notifikasi lagi menunggu`}>+{queuedAfter}</span>
          )}
          <i
            key={`${toast.id}|${toastQueue.length}`}
            className="pb"
            style={{ animationDuration: `${toast.duration ?? 3000}ms` }}
            aria-hidden="true"
          />
        </div>
      )}
    </div>
  )
}
