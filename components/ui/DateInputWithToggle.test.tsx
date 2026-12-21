// Tes DateInputWithToggle (Fase 7, B19): ukuran sentuh ≥44px (tampilan saja) +
// penguncian perilaku picker ↔ manual yang tidak boleh berubah.
import { describe, it, expect, vi, afterEach } from 'vitest'
import { render, screen, fireEvent, cleanup } from '@testing-library/react'
import { DateInputWithToggle } from './DateInputWithToggle'

afterEach(() => cleanup())

const px = (v: string) => parseFloat(v)

describe('DateInputWithToggle — ukuran sentuh (B19)', () => {
  it('di panel/modal: isian 48px dan tombol toggle 44×44', () => {
    const { container } = render(<DateInputWithToggle value="2026-03-01" onChange={() => {}} />)
    const input = container.querySelector('input') as HTMLInputElement
    const btn = screen.getByRole('button')
    expect(px(input.style.height)).toBeGreaterThanOrEqual(48)
    expect(px(btn.style.width)).toBeGreaterThanOrEqual(44)
    expect(px(btn.style.height)).toBeGreaterThanOrEqual(44)
  })

  it('di sel tabel (compact): isian 44px dan tombol toggle 36×36 (= tombol aksi baris)', () => {
    const { container } = render(<DateInputWithToggle value="2026-03-01" onChange={() => {}} compact />)
    const input = container.querySelector('input') as HTMLInputElement
    const btn = screen.getByRole('button')
    expect(px(input.style.height)).toBeGreaterThanOrEqual(44)
    expect(px(btn.style.width)).toBe(36)
    expect(px(btn.style.height)).toBe(36)
  })

  it('font memakai rem (mengikuti Teks Besar), bukan px', () => {
    const a = render(<DateInputWithToggle value="" onChange={() => {}} />)
    expect((a.container.querySelector('input') as HTMLInputElement).style.fontSize).toMatch(/rem$/)
    cleanup()
    const b = render(<DateInputWithToggle value="" onChange={() => {}} compact />)
    expect((b.container.querySelector('input') as HTMLInputElement).style.fontSize).toMatch(/rem$/)
  })

  it('kolom isian tak lebih rendah dari 44px walau disabled (tombol toggle tidak ditampilkan)', () => {
    const { container } = render(<DateInputWithToggle value="2026-03-01" onChange={() => {}} disabled />)
    expect(screen.queryByRole('button')).toBeNull()
    expect(px((container.querySelector('input') as HTMLInputElement).style.height)).toBeGreaterThanOrEqual(44)
  })
})

describe('DateInputWithToggle — perilaku (tidak berubah)', () => {
  it('nilai satu tanggal → mode picker (type=date); format dd/mm/yyyy dikonversi', () => {
    const { container, rerender } = render(<DateInputWithToggle value="2026-03-01" onChange={() => {}} />)
    expect((container.querySelector('input') as HTMLInputElement).type).toBe('date')
    expect((container.querySelector('input') as HTMLInputElement).value).toBe('2026-03-01')
    rerender(<DateInputWithToggle value="05/04/2026" onChange={() => {}} />)
    expect((container.querySelector('input') as HTMLInputElement).value).toBe('2026-04-05')
  })

  it('nilai dua tanggal → mode manual (type=text) dengan placeholder contoh', () => {
    const { container } = render(<DateInputWithToggle value="28/04/2026 dan 30/04/2026" onChange={() => {}} />)
    const input = container.querySelector('input') as HTMLInputElement
    expect(input.type).toBe('text')
    expect(input.placeholder).toContain('28/04/2026')
  })

  it('toggle ke manual mengubah YYYY-MM-DD menjadi DD/MM/YYYY lewat onChange', () => {
    const onChange = vi.fn()
    render(<DateInputWithToggle value="2026-03-01" onChange={onChange} />)
    fireEvent.click(screen.getByRole('button'))
    expect(onChange).toHaveBeenCalledWith('01/03/2026')
  })

  it('toggle ke picker dari isi yang tak bisa dikonversi meminta konfirmasi; batal → tidak berubah', () => {
    const onChange = vi.fn()
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false)
    render(<DateInputWithToggle value="28/04/2026 dan 30/04/2026" onChange={onChange} />)
    fireEvent.click(screen.getByRole('button'))
    expect(confirm).toHaveBeenCalledTimes(1)
    expect(onChange).not.toHaveBeenCalled()
    confirm.mockRestore()
  })

  it('toggle ke picker dari isi yang bisa dikonversi tanpa konfirmasi', () => {
    const onChange = vi.fn()
    const confirm = vi.spyOn(window, 'confirm')
    render(<DateInputWithToggle value="01/03/2026" onChange={onChange} />)
    // mode awal picker (satu tanggal) → klik = ke manual dulu, lalu klik lagi = kembali ke picker
    fireEvent.click(screen.getByRole('button'))
    fireEvent.click(screen.getByRole('button'))
    expect(confirm).not.toHaveBeenCalled()
    expect(onChange).toHaveBeenLastCalledWith('2026-03-01')
    confirm.mockRestore()
  })
})
