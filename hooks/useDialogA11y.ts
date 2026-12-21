'use client'
// ─────────────────────────────────────────────
// BuRegDes Next — useDialogA11y
// Perilaku aksesibilitas dasar untuk dialog/drawer modal:
//  • fokus dipindah ke dalam dialog saat dibuka
//  • Tab/Shift+Tab berputar di dalam dialog (focus trap)
//  • Escape memanggil onClose (opsional)
//  • fokus dikembalikan ke elemen pemicu saat ditutup
// Pakai: const ref = useDialogA11y(open, onClose)
//        <div ref={ref} role="dialog" aria-modal="true" aria-label="…" tabIndex={-1}>
// ─────────────────────────────────────────────

import { useEffect, useRef } from 'react'

const FOCUSABLE =
  'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])'

export function useDialogA11y(open: boolean, onClose?: () => void) {
  const containerRef = useRef<HTMLDivElement>(null)
  const closeRef = useRef(onClose)
  useEffect(() => { closeRef.current = onClose })

  useEffect(() => {
    if (!open) return
    const container = containerRef.current
    const previouslyFocused = document.activeElement as HTMLElement | null

    const items = () =>
      container ? Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE)) : []

    if (container && !container.contains(document.activeElement)) {
      // jeda satu frame supaya input/komponen anak sudah ter-render
      const raf = requestAnimationFrame(() => {
        if (container.contains(document.activeElement)) return
        ;(items()[0] ?? container).focus()
      })
      void raf
    }

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && closeRef.current) {
        e.stopPropagation()
        closeRef.current()
        return
      }
      if (e.key !== 'Tab' || !container) return
      const list = items()
      if (list.length === 0) { e.preventDefault(); container.focus(); return }
      const first = list[0]
      const last  = list[list.length - 1]
      const active = document.activeElement
      if (e.shiftKey && (active === first || !container.contains(active))) {
        e.preventDefault(); last.focus()
      } else if (!e.shiftKey && (active === last || !container.contains(active))) {
        e.preventDefault(); first.focus()
      }
    }
    document.addEventListener('keydown', onKey, true)
    return () => {
      document.removeEventListener('keydown', onKey, true)
      previouslyFocused?.focus?.()
    }
  }, [open])

  return containerRef
}
