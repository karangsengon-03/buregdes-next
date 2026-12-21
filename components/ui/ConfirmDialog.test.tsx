// Tes ConfirmDialog (Fase 5): props tetap, gaya dialog/sheet, tombol bahaya, Escape/latar/X = batal,
// fokus awal di "Batal" (Enter tidak langsung menghapus), keadaan loading.
import { describe, it, expect, afterEach, vi } from 'vitest'
import { render, screen, fireEvent, cleanup } from '@testing-library/react'
import { ConfirmDialog } from './ConfirmDialog'

const setup = (over: Partial<React.ComponentProps<typeof ConfirmDialog>> = {}) => {
  const onConfirm = vi.fn(); const onCancel = vi.fn()
  const utils = render(
    <ConfirmDialog open title="Hapus Baris" message="Yakin hapus baris No. 3?" onConfirm={onConfirm} onCancel={onCancel} {...over} />,
  )
  return { onConfirm, onCancel, ...utils }
}

afterEach(() => cleanup())

describe('ConfirmDialog', () => {
  it('open=false tidak merender apa pun', () => {
    const { container } = setup({ open: false })
    expect(container.firstChild).toBeNull()
  })

  it('alertdialog modal berlabel judul dan berdeskripsi pesan', () => {
    setup()
    const dlg = screen.getByRole('alertdialog')
    expect(dlg).toHaveAttribute('aria-modal', 'true')
    expect(document.getElementById(dlg.getAttribute('aria-labelledby')!)!.textContent).toBe('Hapus Baris')
    expect(document.getElementById(dlg.getAttribute('aria-describedby')!)!.textContent).toBe('Yakin hapus baris No. 3?')
  })

  it('label bawaan: "Hapus" (bahaya) dan "Batal"; judul bawaan "Konfirmasi"', () => {
    setup({ title: undefined })
    expect(screen.getByRole('heading', { level: 2 }).textContent).toBe('Konfirmasi')
    const hapus = screen.getByRole('button', { name: 'Hapus' })
    expect(hapus.classList.contains('dg')).toBe(true)
    expect(screen.getByRole('button', { name: 'Batal' })).toBeInTheDocument()
  })

  it('label kustom dipakai', () => {
    setup({ confirmLabel: 'Ya, Keluar', cancelLabel: 'Kembali' })
    expect(screen.getByRole('button', { name: 'Ya, Keluar' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Kembali' })).toBeInTheDocument()
  })

  it('Hapus → onConfirm; Batal/X/Escape/klik latar → onCancel', () => {
    const { onConfirm, onCancel, container } = setup()
    fireEvent.click(screen.getByRole('button', { name: 'Hapus' }))
    expect(onConfirm).toHaveBeenCalledTimes(1)
    fireEvent.click(screen.getByRole('button', { name: 'Batal' }))
    fireEvent.click(screen.getByRole('button', { name: 'Tutup' }))
    fireEvent.keyDown(document.body, { key: 'Escape' })
    fireEvent.click(container.querySelector('.rg-ov')!)
    expect(onCancel).toHaveBeenCalledTimes(4)
    expect(onConfirm).toHaveBeenCalledTimes(1)
  })

  it('fokus awal di "Batal" (bukan tombol bahaya)', () => {
    setup()
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Batal' }))
  })

  it('loading: tombol Hapus dan Batal nonaktif, ada indikator putar', () => {
    const { container } = setup({ loading: true })
    expect(screen.getByRole('button', { name: 'Hapus' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Batal' })).toBeDisabled()
    expect(container.querySelector('.rg-spin')).toBeInTheDocument()
  })
})
