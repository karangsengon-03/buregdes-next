'use client'
// ─────────────────────────────────────────────
// Registra Desa — components/ui/useDialogA11y.ts (Fase 5, BARU)
// Aksesibilitas dialog (pola RowDetailPanel, dipakai semua modal Fase 5):
//  · fokus masuk saat dialog dibuka — ke elemen [data-autofocus] bila ada,
//    kalau tidak ke kontrol pertama;
//  · Tab / Shift+Tab terkurung di dalam dialog (juga bila fokus sempat lepas);
//  · Escape menutup;
//  · fokus dikembalikan ke elemen pemicu saat dialog ditutup;
//  · `refocusKey` berubah (mis. pindah langkah/panel) → fokus dipindah ulang,
//    supaya tidak jatuh ke <body> saat kontrol yang tadi difokus hilang.
// Murni tampilan — tidak menyentuh alur/validasi modal.
// ─────────────────────────────────────────────

import { useEffect, useRef, type RefObject } from 'react'

const FOCUSABLE = [
  'button:not(:disabled)',
  'input:not(:disabled):not([type="file"]):not([type="hidden"])',
  'select:not(:disabled)',
  'textarea:not(:disabled)',
  'a[href]',
  '[tabindex]:not([tabindex="-1"])',
].join(',')

const focusables = (root: HTMLElement) => Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE))

function focusInitial(panel: HTMLElement | null) {
  if (!panel) return
  const target = panel.querySelector<HTMLElement>('[data-autofocus]:not(:disabled)') ?? focusables(panel)[0] ?? panel
  // preventScroll: dialog terbuka di posisi atas — fokus ke tombol di dasar tidak boleh menggulir isi.
  target.focus({ preventScroll: true })
}

export function useDialogA11y(
  panelRef: RefObject<HTMLElement | null>,
  onClose: () => void,
  refocusKey?: string,
) {
  // onClose lewat ref: efek di bawah hanya jalan SEKALI saat dialog dibuka —
  // bila bergantung langsung pada onClose (berganti tiap render induk), fokus
  // akan terlempar saat pengguna sedang mengetik.
  const closeRef = useRef(onClose)
  useEffect(() => { closeRef.current = onClose })

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null
    focusInitial(panelRef.current)
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { closeRef.current(); return }
      const panel = panelRef.current
      if (e.key !== 'Tab' || !panel) return
      const items = focusables(panel)
      if (items.length === 0) { e.preventDefault(); panel.focus(); return }
      const first  = items[0]
      const last   = items[items.length - 1]
      const active = document.activeElement
      if (!panel.contains(active)) { e.preventDefault(); (e.shiftKey ? last : first).focus() }
      else if (e.shiftKey && active === first) { e.preventDefault(); last.focus() }
      else if (!e.shiftKey && active === last) { e.preventDefault(); first.focus() }
    }
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      opener?.focus?.()
    }
  }, [panelRef])

  // Pindah langkah/panel: fokuskan ulang (lewati render pertama — sudah ditangani di atas).
  const firstRun = useRef(true)
  useEffect(() => {
    if (firstRun.current) { firstRun.current = false; return }
    focusInitial(panelRef.current)
  }, [refocusKey, panelRef])
}
