// Tes ModalShell + useDialogA11y (Fase 5): fokus masuk, Tab terkurung, Escape, fokus kembali ke pemicu,
// latar menutup hanya bila tekan DAN lepas di latar, lapisan z-index dari Z.
import { describe, it, expect, afterEach, vi } from 'vitest'
import { useState } from 'react'
import { render, screen, fireEvent, cleanup } from '@testing-library/react'
import { ModalShell } from './ModalShell'
import { Z } from '@/constants/z-index'

function Demo({ onClose = () => {}, layer }: { onClose?: () => void; layer?: 'overlay' | 'drawer' | 'dialog' }) {
  return (
    <ModalShell onClose={onClose} titleId="ttl" layer={layer}>
      <h2 id="ttl">Judul</h2>
      <button>Satu</button>
      <input aria-label="isian" />
      <button>Tiga</button>
    </ModalShell>
  )
}
function WithOpener() {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button onClick={() => setOpen(true)}>Buka</button>
      {open && <ModalShell onClose={() => setOpen(false)} titleId="t2"><h2 id="t2">X</h2><button>Dalam</button></ModalShell>}
    </>
  )
}

afterEach(() => cleanup())

describe('ModalShell', () => {
  it('role dialog + aria-modal + aria-labelledby; fokus masuk ke kontrol pertama', () => {
    render(<Demo />)
    const dlg = screen.getByRole('dialog')
    expect(dlg).toHaveAttribute('aria-modal', 'true')
    expect(dlg).toHaveAttribute('aria-labelledby', 'ttl')
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Satu' }))
  })

  it('[data-autofocus] diutamakan untuk fokus awal', () => {
    render(
      <ModalShell onClose={() => {}} titleId="t"><h2 id="t">J</h2><button>A</button><button data-autofocus>B</button></ModalShell>,
    )
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'B' }))
  })

  it('Escape menutup', () => {
    const onClose = vi.fn()
    render(<Demo onClose={onClose} />)
    fireEvent.keyDown(document.body, { key: 'Escape' })
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('Tab terkurung: dari kontrol terakhir kembali ke pertama; Shift+Tab dari pertama ke terakhir', () => {
    render(<Demo />)
    const first = screen.getByRole('button', { name: 'Satu' })
    const last  = screen.getByRole('button', { name: 'Tiga' })
    last.focus()
    expect(fireEvent.keyDown(last, { key: 'Tab' })).toBe(false)      // dicegah
    expect(document.activeElement).toBe(first)
    expect(fireEvent.keyDown(first, { key: 'Tab', shiftKey: true })).toBe(false)
    expect(document.activeElement).toBe(last)
  })

  it('Tab saat fokus lepas ke luar dialog → ditarik kembali ke kontrol pertama', () => {
    render(<><button>Luar</button><Demo /></>)
    screen.getByRole('button', { name: 'Luar' }).focus()
    fireEvent.keyDown(document.body, { key: 'Tab' })
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Satu' }))
  })

  it('saat ditutup, fokus kembali ke pemicu', () => {
    render(<WithOpener />)
    const opener = screen.getByRole('button', { name: 'Buka' })
    opener.focus()
    fireEvent.click(opener)
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Dalam' }))
    fireEvent.keyDown(document.body, { key: 'Escape' })
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(document.activeElement).toBe(opener)
  })

  it('klik latar menutup; klik di dalam sheet tidak', () => {
    const onClose = vi.fn()
    const { container } = render(<Demo onClose={onClose} />)
    fireEvent.click(screen.getByRole('button', { name: 'Satu' }))
    expect(onClose).not.toHaveBeenCalled()
    fireEvent.click(container.querySelector('.rg-ov')!)
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('menyeret dari dalam sheet lalu melepas di latar TIDAK menutup (seleksi teks di isian)', () => {
    const onClose = vi.fn()
    const { container } = render(<Demo onClose={onClose} />)
    const ov = container.querySelector('.rg-ov')!
    fireEvent.pointerDown(screen.getByLabelText('isian'))
    fireEvent.click(ov)                       // tekan di dalam, lepas di latar → klik jatuh ke latar
    expect(onClose).not.toHaveBeenCalled()
    // tekan lalu lepas di latar → menutup (bendera sudah direset)
    fireEvent.pointerDown(ov)
    fireEvent.click(ov)
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('lapisan z-index dari Z: overlay 40/50, drawer 60/61, dialog 1000', () => {
    const z = (layer: 'overlay' | 'drawer' | 'dialog') => {
      const { container, unmount } = render(<Demo layer={layer} />)
      const out = [(container.querySelector('.rg-ov') as HTMLElement).style.zIndex, (screen.getByRole('dialog') as HTMLElement).style.zIndex]
      unmount()
      return out
    }
    expect(z('overlay')).toEqual([String(Z.OVERLAY_BACKDROP), String(Z.OVERLAY_PANEL)])
    expect(z('drawer')).toEqual([String(Z.DRAWER_BACKDROP), String(Z.DRAWER_PANEL)])
    expect(z('dialog')).toEqual([String(Z.DIALOG), String(Z.DIALOG)])
  })

  it('refocusKey berubah → fokus dipindah ulang (kontrol lama hilang tidak menjatuhkan fokus ke body)', () => {
    function Steps() {
      const [step, setStep] = useState(0)
      return (
        <ModalShell onClose={() => {}} titleId="s" refocusKey={String(step)}>
          <h2 id="s">S</h2>
          {step === 0 ? <button onClick={() => setStep(1)}>Maju</button> : <button>Langkah dua</button>}
        </ModalShell>
      )
    }
    render(<Steps />)
    fireEvent.click(screen.getByRole('button', { name: 'Maju' }))
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Langkah dua' }))
  })
})
