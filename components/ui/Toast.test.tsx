// Tes Toast (Fase 5, K8): di atas, tanpa tombol X, tidak menangkap klik, antrean "+N", durasi per panggilan,
// role status/alert per varian, animasi masuk tidak berulang untuk toast yang sama.
import { describe, it, expect, afterEach, vi } from 'vitest'
import { render, screen, cleanup } from '@testing-library/react'
import type { ToastMessage } from '@/types'

const state = vi.hoisted(() => ({ queue: [] as ToastMessage[], dismiss: null as unknown as () => void }))
vi.mock('@/contexts/AppContext', () => ({
  useApp: () => ({ toastQueue: state.queue, dismissToast: state.dismiss }),
}))

import { Toast } from './Toast'
import { Z } from '@/constants/z-index'

const t = (over: Partial<ToastMessage> = {}): ToastMessage => ({ id: 't1', message: 'Halo', variant: 'info', ...over })

afterEach(() => { cleanup(); state.queue = [] })

describe('Toast', () => {
  it('antrean kosong: hanya pembungkus live-region (tanpa kartu)', () => {
    const { container } = render(<Toast />)
    const w = container.querySelector('.rg-toast-w') as HTMLElement
    expect(w).toBeInTheDocument()
    expect(w).toHaveAttribute('aria-live', 'polite')
    expect(w.children).toHaveLength(0)
  })

  it('tanpa tombol X: tidak ada <button> sama sekali di toast', () => {
    state.queue = [t({ message: 'Perubahan tersimpan', variant: 'success' })]
    const { container } = render(<Toast />)
    expect(screen.getByText('Perubahan tersimpan')).toBeInTheDocument()
    expect(container.querySelectorAll('button')).toHaveLength(0)
    expect(screen.queryByRole('button')).toBeNull()
    expect(screen.queryByLabelText('Tutup')).toBeNull()
  })

  it('z-index lewat Z.TOAST (inline); kartu memakai kelas varian', () => {
    state.queue = [t({ variant: 'warning' })]
    const { container } = render(<Toast />)
    expect((container.querySelector('.rg-toast-w') as HTMLElement).style.zIndex).toBe(String(Z.TOAST))
    expect(container.querySelector('.rg-toast')!.classList.contains('warning')).toBe(true)
  })

  it('role: success/info = status; error/warning = alert', () => {
    for (const [variant, role] of [['success', 'status'], ['info', 'status'], ['error', 'alert'], ['warning', 'alert']] as const) {
      state.queue = [t({ variant, message: `pesan ${variant}` })]
      const { unmount } = render(<Toast />)
      expect(screen.getByRole(role)).toHaveTextContent(`pesan ${variant}`)
      unmount()
    }
  })

  it('varian tidak diisi → info', () => {
    state.queue = [{ id: 'x', message: 'Tanpa varian' }]
    const { container } = render(<Toast />)
    expect(container.querySelector('.rg-toast')!.classList.contains('info')).toBe(true)
  })

  it('antrean: tampil yang pertama + penanda "+N" untuk sisanya', () => {
    state.queue = [t({ id: 'a', message: 'Pertama' }), t({ id: 'b', message: 'Kedua' }), t({ id: 'c', message: 'Ketiga' })]
    render(<Toast />)
    expect(screen.getByText('Pertama')).toBeInTheDocument()
    expect(screen.queryByText('Kedua')).toBeNull()
    expect(screen.getByText('+2')).toBeInTheDocument()
  })

  it('durasi per panggilan menjadi lama garis sisa waktu (default 3000 ms)', () => {
    state.queue = [t({ id: 'a', duration: 1200 })]
    const { container, rerender } = render(<Toast />)
    expect((container.querySelector('.pb') as HTMLElement).style.animationDuration).toBe('1200ms')
    state.queue = [t({ id: 'b' })]
    rerender(<Toast />)
    expect((container.querySelector('.pb') as HTMLElement).style.animationDuration).toBe('3000ms')
  })

  it('animasi masuk tidak berulang: render ulang toast yang SAMA tidak me-remount kartu', () => {
    state.queue = [t({ id: 'same' })]
    const { container, rerender } = render(<Toast />)
    const card = container.querySelector('.rg-toast')
    rerender(<Toast />)
    expect(container.querySelector('.rg-toast')).toBe(card)
    // toast BARU (id berbeda) → kartu baru (animasi masuk diputar)
    state.queue = [t({ id: 'other' })]
    rerender(<Toast />)
    expect(container.querySelector('.rg-toast')).not.toBe(card)
  })

  it('tidak memanggil dismissToast (tidak ada cara menutup manual)', () => {
    const dismiss = vi.fn()
    state.dismiss = dismiss
    state.queue = [t()]
    const { container } = render(<Toast />)
    container.querySelector('.rg-toast')!.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    expect(dismiss).not.toHaveBeenCalled()
  })
})
