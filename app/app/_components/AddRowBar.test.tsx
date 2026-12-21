// Tes AddRowBar (Fase 8, WP-A2 / D2): "+ Tambah baris" dinonaktifkan saat pemanggil menyatakan
// buku terkunci. Tampilan nonaktif hanya mengubah gaya (redup) — bukan ukuran/tata letak.
import { describe, it, expect, afterEach, vi } from 'vitest'
import { render, screen, fireEvent, cleanup } from '@testing-library/react'
import { AddRowBar } from './AddRowBar'

afterEach(() => cleanup())

describe('AddRowBar', () => {
  it('bawaan: aktif, teks "Tambah baris", klik memanggil onAdd', () => {
    const onAdd = vi.fn()
    render(<AddRowBar onAdd={onAdd} />)
    const btn = screen.getByRole('button', { name: /^Tambah baris/ }) as HTMLButtonElement
    expect(btn.disabled).toBe(false)
    expect(btn.getAttribute('title')).toBeNull()
    expect(btn.type).toBe('button')
    fireEvent.click(btn)
    expect(onAdd).toHaveBeenCalledTimes(1)
  })

  it('disabled: tombol nonaktif, ada petunjuk "Buka kunci untuk menambah baris", klik TIDAK memanggil onAdd', () => {
    const onAdd = vi.fn()
    render(<AddRowBar onAdd={onAdd} disabled />)
    const btn = screen.getByRole('button', { name: /^Tambah baris/ }) as HTMLButtonElement
    expect(btn.disabled).toBe(true)
    expect(btn.getAttribute('title')).toBe('Buka kunci untuk menambah baris')
    fireEvent.click(btn)
    expect(onAdd).not.toHaveBeenCalled()
  })

  it('disabled={false} sama dengan bawaan (tanpa title)', () => {
    render(<AddRowBar onAdd={() => {}} disabled={false} />)
    const btn = screen.getByRole('button', { name: /^Tambah baris/ }) as HTMLButtonElement
    expect(btn.disabled).toBe(false)
    expect(btn.hasAttribute('title')).toBe(false)
  })

  it('kelas dasar tetap (rg-addbar) dan varian solo dipertahankan saat nonaktif', () => {
    const { rerender } = render(<AddRowBar onAdd={() => {}} />)
    const btn = screen.getByRole('button', { name: /^Tambah baris/ })
    expect(btn.classList.contains('rg-addbar')).toBe(true)
    expect(btn.classList.contains('solo')).toBe(false)
    rerender(<AddRowBar solo disabled onAdd={() => {}} />)
    const btn2 = screen.getByRole('button', { name: /^Tambah baris/ })
    expect(btn2.classList.contains('rg-addbar')).toBe(true)
    expect(btn2.classList.contains('solo')).toBe(true)
  })

  it('beralih aktif ↔ nonaktif langsung mengikuti prop (buka/kunci kembali)', () => {
    const onAdd = vi.fn()
    const { rerender } = render(<AddRowBar onAdd={onAdd} disabled />)
    expect((screen.getByRole('button') as HTMLButtonElement).disabled).toBe(true)
    rerender(<AddRowBar onAdd={onAdd} />)
    const btn = screen.getByRole('button') as HTMLButtonElement
    expect(btn.disabled).toBe(false)
    fireEvent.click(btn)
    expect(onAdd).toHaveBeenCalledTimes(1)
    rerender(<AddRowBar onAdd={onAdd} disabled />)
    expect((screen.getByRole('button') as HTMLButtonElement).disabled).toBe(true)
  })
})
