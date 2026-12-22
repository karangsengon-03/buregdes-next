// Tes komponen kecil halaman buku (Fase 4): BookStats, BookToolbar, BookHeader, AddRowBar, EnterFx.
import { describe, it, expect, afterEach, vi } from 'vitest'
import { render, screen, fireEvent, cleanup } from '@testing-library/react'
import { createRef } from 'react'
import { BOOKS } from '@/constants/books'
import type { BookRow } from '@/types'
import { BookStats } from './BookStats'
import { BookToolbar } from './BookToolbar'
import { BookHeader } from './BookHeader'
import { AddRowBar } from './AddRowBar'
import { EnterFx } from './EnterFx'

afterEach(() => cleanup())

const a1 = BOOKS[0]
const rows: BookRow[] = [
  { _id: '0', no: 1, tglDitetapkan: '2026-01-15' },
  { _id: '1', no: 2, tglDitetapkan: '20/01/2026' },
  { _id: '2', no: 3, tglDitetapkan: '2026-10-02' },
  { _id: '3', no: 4, tglDitetapkan: 'belum ada' },
  { _id: '4', no: 5, tglDitetapkan: '2025-12-31' },
]

describe('BookStats', () => {
  it('baris kosong (belum diisi) tidak masuk Total entri, grafik, maupun catatan "tanpa tanggal"', () => {
    const withEmpty: BookRow[] = [...rows, { _id: '5', no: 6 }, { _id: '6', no: 7, tglDitetapkan: '' }]
    const { container } = render(<BookStats rows={withEmpty} cols={a1.cols} year="2026" lockedCount={0} />)
    expect(container.querySelectorAll('.rg-cd:not(.rg-cht)')[0].querySelector('b')?.textContent).toBe('5')
    expect(container.querySelector('.rg-note')?.textContent).toContain('1 entri tanpa tanggal terbaca')
  })


  it('kartu Total entri dan Terkunci (tanpa "Data lengkap")', () => {
    const { container } = render(<BookStats rows={rows} cols={a1.cols} year="2026" lockedCount={2} />)
    const cards = container.querySelectorAll('.rg-cd:not(.rg-cht)')
    expect(cards).toHaveLength(2)
    expect(cards[0].textContent).toContain('Total entri')
    expect(cards[0].querySelector('b')?.textContent).toBe('5')
    expect(cards[1].textContent).toContain('Terkunci')
    expect(cards[1].querySelector('b')?.textContent).toBe('2')
    expect(container.textContent).not.toMatch(/Data lengkap|Belum lengkap/i)
  })

  it('grafik: 12 bulan, angka per bulan, bulan berjalan bertanda, ringkasan untuk pembaca layar', () => {
    const { container } = render(<BookStats rows={rows} cols={a1.cols} year="2026" lockedCount={0} now={new Date(2026, 9, 28)} />)
    const bars = container.querySelectorAll('.rg-bar')
    expect(bars).toHaveLength(12)
    expect(bars[0].querySelector('b')?.textContent).toBe('2')      // Jan: 2 entri
    expect(bars[9].querySelector('b')?.textContent).toBe('1')      // Okt: 1 entri
    expect(container.querySelectorAll('.rg-bar.cur')).toHaveLength(1)
    expect(bars[9].className).toContain('cur')
    expect(container.querySelector('.rg-chart')?.getAttribute('aria-label')).toContain('Jan 2')
    expect(container.querySelector('.rg-cht .rg-cc')?.textContent).toBe('3 entri')
  })

  it('melaporkan entri tanpa tanggal terbaca dan yang di luar tahun', () => {
    const { container } = render(<BookStats rows={rows} cols={a1.cols} year="2026" lockedCount={0} />)
    const note = container.querySelector('.rg-note')?.textContent ?? ''
    expect(note).toContain('1 entri tanpa tanggal terbaca')
    expect(note).toContain('1 entri bertanggal di luar tahun 2026')
  })

  it('tahun bukan tahun berjalan → tak ada bulan bertanda emas', () => {
    const { container } = render(<BookStats rows={rows} cols={a1.cols} year="2025" lockedCount={0} now={new Date(2026, 9, 28)} />)
    expect(container.querySelectorAll('.rg-bar.cur')).toHaveLength(0)
  })

  it('buku tanpa kolom tanggal → grafik disembunyikan', () => {
    const cols = [{ k: 'no', l: 'No', ro: true }, { k: 'x', l: 'X' }]
    const { container } = render(<BookStats rows={[]} cols={cols} year="2026" lockedCount={0} />)
    expect(container.querySelector('.rg-cht')).toBeNull()
    expect(container.querySelector('.rg-sg')?.className).toContain('nochart')
  })
})

describe('BookToolbar', () => {
  const setup = (over: Partial<React.ComponentProps<typeof BookToolbar>> = {}) => {
    const props = {
      query: '', onQueryChange: vi.fn(), inputRef: createRef<HTMLInputElement>(),
      count: null, filter: 'all' as const, onFilterChange: vi.fn(), ...over,
    }
    return { ...render(<BookToolbar {...props} />), props }
  }

  it('mengetik memanggil onQueryChange; tanpa kata kunci tak ada badge dan tak ada tombol hapus', () => {
    const { props } = setup()
    fireEvent.change(screen.getByLabelText('Cari di buku ini'), { target: { value: 'apbdes' } })
    expect(props.onQueryChange).toHaveBeenCalledWith('apbdes')
    expect(screen.queryByRole('button', { name: 'Hapus pencarian' })).toBeNull()
  })

  it('badge x/y dan tombol hapus saat ada kata kunci; hapus mengosongkan', () => {
    const { props } = setup({ query: 'abc', count: { shown: 2, total: 6 } })
    expect(screen.getByText('2/6')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Hapus pencarian' }))
    expect(props.onQueryChange).toHaveBeenCalledWith('')
  })

  it('filter hanya Semua / Terkunci (tanpa "Belum lengkap"); aria-pressed mengikuti pilihan', () => {
    const { props } = setup({ filter: 'locked' })
    const chips = screen.getAllByRole('button').filter(b => b.className.includes('rg-chip'))
    expect(chips.map(c => c.textContent)).toEqual(['Semua', 'Terkunci'])
    expect(screen.getByRole('button', { name: 'Terkunci' }).getAttribute('aria-pressed')).toBe('true')
    expect(screen.getByRole('button', { name: 'Semua' }).getAttribute('aria-pressed')).toBe('false')
    fireEvent.click(screen.getByRole('button', { name: 'Semua' }))
    expect(props.onFilterChange).toHaveBeenCalledWith('all')
  })
})

describe('BookHeader', () => {
  const setup = (bookIdx = 0, over: Partial<React.ComponentProps<typeof BookHeader>> = {}) => {
    const book = BOOKS[bookIdx]
    const props = {
      book, year: '2026', count: 12, viewMode: 'table' as const,
      onSetViewMode: vi.fn(), onOpenHistory: vi.fn(), hasHistoryEntries: false,
      lockButton: bookIdx < 4 ? { onOpen: vi.fn(), isGlobalLocked: false, unlockedSession: false, hasPin: true } : null,
      onOpenPrint: vi.fn(), onOpenExport: vi.fn(), ...over,
    }
    return { ...render(<BookHeader {...props} />), props }
  }

  it('judul lengkap + kode + "TA · N entri"', () => {
    const { container } = setup()
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Buku Peraturan Desa')
    expect(container.textContent).toContain('A.1')
    expect(container.textContent).toContain('TA 2026 · 12 entri')
  })

  it('memuat: tanpa jumlah entri', () => {
    const { container } = setup(0, { count: null })
    expect(container.textContent).toContain('TA 2026')
    expect(container.textContent).not.toContain('entri')
  })

  it('Kunci buku hanya A.1–A.4; A.5/A.6 tanpa tombol kunci', () => {
    for (let i = 0; i < 6; i++) {
      const { unmount } = setup(i)
      const has = !!screen.queryByRole('button', { name: /PIN|Kunci sekarang|Terkunci/ })
      expect(has, BOOKS[i].id).toBe(i < 4)
      unmount()
    }
  })

  it('toggle Tabel/Kartu, Riwayat, Cetak, Export memanggil handler', () => {
    const { props } = setup()
    fireEvent.click(screen.getByRole('button', { name: 'Tampilan Kartu' }))
    expect(props.onSetViewMode).toHaveBeenCalledWith('card')
    expect(screen.getByRole('button', { name: 'Tampilan Tabel' }).getAttribute('aria-pressed')).toBe('true')
    fireEvent.click(screen.getByRole('button', { name: 'Riwayat edit' }))
    fireEvent.click(screen.getByRole('button', { name: 'Cetak' }))
    fireEvent.click(screen.getByRole('button', { name: 'Export / Backup' }))
    expect(props.onOpenHistory).toHaveBeenCalled()
    expect(props.onOpenPrint).toHaveBeenCalled()
    expect(props.onOpenExport).toHaveBeenCalled()
  })

  it('tombol kunci: label mengikuti status', () => {
    setup(0, { lockButton: { onOpen: vi.fn(), isGlobalLocked: true, unlockedSession: false, hasPin: true } })
    expect(screen.getByRole('button', { name: 'Terkunci — ketuk untuk buka' })).toBeTruthy()
  })
})

describe('AddRowBar', () => {
  it('satu tombol "Tambah baris"; solo menambah kelas', () => {
    const onAdd = vi.fn()
    const { container } = render(<AddRowBar onAdd={onAdd} solo />)
    fireEvent.click(screen.getByRole('button', { name: /Tambah baris/ }))
    expect(onAdd).toHaveBeenCalledTimes(1)
    expect(container.querySelector('.rg-addbar')?.className).toContain('solo')
  })
})

// CATATAN: pelepasan kelas `rg-fx` lewat onAnimationEnd TIDAK bisa diuji di jsdom — jsdom tak punya
// AnimationEvent sehingga React tidak memasang pendengar `animationend` (terbukti dengan uji coba).
// Perilaku itu diverifikasi di browser sungguhan (uji Playwright, lihat CHANGELOG).
describe('EnterFx', () => {
  it('saat dibuat: kelas animasi masuk aktif; `fill` hanya menambah kelas tata letak', () => {
    const { container, rerender } = render(<EnterFx fill><span>isi</span></EnterFx>)
    const box = container.firstElementChild as HTMLElement
    expect(box.classList.contains('rg-fxw')).toBe(true)
    expect(box.classList.contains('rg-fx')).toBe(true)
    expect(box.classList.contains('fill')).toBe(true)
    rerender(<EnterFx><span>isi</span></EnterFx>)
    expect((container.firstElementChild as HTMLElement).classList.contains('fill')).toBe(false)
  })

  it('render ulang dengan isi baru tidak membuat ulang pembungkus (key stabil → tak ada animasi ulang)', () => {
    const { container, rerender } = render(<EnterFx key="a"><span>satu</span></EnterFx>)
    const first = container.firstElementChild
    rerender(<EnterFx key="a"><span>dua</span></EnterFx>)
    expect(container.firstElementChild).toBe(first)
    rerender(<EnterFx key="b"><span>dua</span></EnterFx>)
    expect(container.firstElementChild).not.toBe(first)       // key berubah → subtree dibuat ulang
  })
})
