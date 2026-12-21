// Tes PinKeypad (Fase 5): titik indikator, keypad tidak mengirim otomatis, maksimum 6 digit,
// tombol hapus, tombol mata, dan papan ketik fisik (isian + penangan saat fokus di tombol keypad).
import { describe, it, expect, afterEach, vi } from 'vitest'
import { useState } from 'react'
import { render, screen, fireEvent, cleanup } from '@testing-library/react'
import { PinKeypad } from './PinKeypad'

function Harness({ onEnter = () => {}, initial = '', invalid = false }: { onEnter?: () => void; initial?: string; invalid?: boolean }) {
  const [v, setV] = useState(initial)
  const [show, setShow] = useState(false)
  return (
    <PinKeypad
      value={v} onChange={setV} onEnter={onEnter} inputRef={null}
      show={show} onToggleShow={() => setShow(s => !s)} label="PIN (angka)" invalid={invalid}
    />
  )
}
const input = () => screen.getByLabelText('PIN (angka)') as HTMLInputElement
const key = (d: string) => screen.getByRole('button', { name: d })
const dots = (c: HTMLElement) => ({
  all: c.querySelectorAll('.rg-dots i').length,
  filled: c.querySelectorAll('.rg-dots i.f').length,
})

afterEach(() => cleanup())

describe('PinKeypad', () => {
  it('awal: 4 titik kosong; tiap angka menambah satu titik terisi', () => {
    const { container } = render(<Harness />)
    expect(dots(container)).toEqual({ all: 4, filled: 0 })
    fireEvent.click(key('1')); fireEvent.click(key('2'))
    expect(dots(container)).toEqual({ all: 4, filled: 2 })
    expect(input().value).toBe('12')
  })

  it('titik bertambah mengikuti jumlah digit (5 dan 6 titik) dan berhenti di 6', () => {
    const { container } = render(<Harness />)
    for (const d of ['1', '2', '3', '4', '5']) fireEvent.click(key(d))
    expect(dots(container)).toEqual({ all: 5, filled: 5 })
    fireEvent.click(key('6')); fireEvent.click(key('7')); fireEvent.click(key('8'))
    expect(input().value).toBe('123456')
    expect(dots(container)).toEqual({ all: 6, filled: 6 })
  })

  it('tidak ada kirim otomatis pada angka ke-4 (onEnter hanya dari Enter)', () => {
    const onEnter = vi.fn()
    render(<Harness onEnter={onEnter} />)
    for (const d of ['1', '2', '3', '4']) fireEvent.click(key(d))
    expect(onEnter).not.toHaveBeenCalled()
    fireEvent.keyDown(input(), { key: 'Enter' })
    expect(onEnter).toHaveBeenCalledTimes(1)
  })

  it('tombol Hapus membuang angka terakhir dan nonaktif saat kosong', () => {
    render(<Harness initial="123" />)
    const del = screen.getByRole('button', { name: 'Hapus angka terakhir' })
    fireEvent.click(del)
    expect(input().value).toBe('12')
    fireEvent.click(del); fireEvent.click(del)
    expect(input().value).toBe('')
    expect(del).toBeDisabled()
  })

  it('tombol mata menampilkan angka (aria-pressed) dan menyembunyikannya lagi', () => {
    const { container } = render(<Harness initial="42" />)
    const eye = screen.getByRole('button', { name: 'Tampilkan PIN' })
    expect(eye).toHaveAttribute('aria-pressed', 'false')
    expect(input().type).toBe('password')
    fireEvent.click(eye)
    expect(screen.getByRole('button', { name: 'Sembunyikan PIN' })).toHaveAttribute('aria-pressed', 'true')
    expect(input().type).toBe('text')
    expect(Array.from(container.querySelectorAll('.rg-dots b')).map(b => b.textContent)).toEqual(['4', '2'])
  })

  it('papan ketik layar tidak dimunculkan: isian inputMode=none, maxLength 6, nama aksesibel', () => {
    render(<Harness />)
    expect(input()).toHaveAttribute('inputmode', 'none')
    expect(input().maxLength).toBe(6)
    expect(input()).toHaveAttribute('autocomplete', 'off')
  })

  it('papan ketik fisik: saat fokus di tombol keypad, angka dan Backspace tetap bekerja', () => {
    render(<Harness />)
    const five = key('5')
    five.focus()
    fireEvent.keyDown(five, { key: '7' })
    fireEvent.keyDown(five, { key: '9' })
    expect(input().value).toBe('79')
    fireEvent.keyDown(five, { key: 'Backspace' })
    expect(input().value).toBe('7')
    // huruf & kombinasi Ctrl diabaikan
    fireEvent.keyDown(five, { key: 'a' })
    fireEvent.keyDown(five, { key: '3', ctrlKey: true })
    expect(input().value).toBe('7')
  })

  it('Enter pada tombol keypad tidak memicu onEnter dua kali (klik asli yang bekerja)', () => {
    const onEnter = vi.fn()
    render(<Harness onEnter={onEnter} />)
    const five = key('5')
    five.focus()
    fireEvent.keyDown(five, { key: 'Enter' })
    expect(onEnter).not.toHaveBeenCalled()
  })

  it('invalid → kelas .bad dan aria-invalid pada isian', () => {
    const { container } = render(<Harness invalid />)
    expect(container.querySelector('.rg-pin')!.classList.contains('bad')).toBe(true)
    expect(input()).toHaveAttribute('aria-invalid', 'true')
  })
})
