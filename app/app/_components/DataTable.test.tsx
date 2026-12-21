// Tes DataTable + EntryCard (Fase 4): K1 (indeks asli saat difilter), kolom beku,
// aksi baris, tanpa bar tambah di dalam tabel.
import { describe, it, expect, afterEach, vi } from 'vitest'
import { render, screen, fireEvent, cleanup, within, act } from '@testing-library/react'
import { BOOKS } from '@/constants/books'
import { buildOriginalIndexMap, originalIndexOf } from '@/lib/bookView'
import type { BookRow } from '@/types'
import { DataTable } from './DataTable'
import { EntryCard } from './EntryCard'

afterEach(() => cleanup())

const book = BOOKS[0]                                   // A.1 — punya 6 kolom, 2 kolom tanggal
const allRows: BookRow[] = [0, 1, 2, 3, 4].map(i => ({
  _id: String(i), no: i + 1, noDitetapkan: `N-${i + 1}`, tentang: `Tentang ${i + 1}`, tglDitetapkan: '2026-01-15',
}))
const map = buildOriginalIndexMap(allRows)
const indexOf = (r: BookRow) => originalIndexOf(map, r)
const hl = (t: string) => [{ text: t, highlight: false }]

function renderTable(over: Partial<React.ComponentProps<typeof DataTable>> = {}) {
  const props = {
    cols: book.cols, rows: allRows, isFiltering: false, isBookLocked: false,
    indexOf, isRowLocked: () => false, highlightText: hl,
    onSaveCell: vi.fn().mockResolvedValue(undefined),
    onOpenDetail: vi.fn(), onOpenRowHistory: vi.fn(), onToggleRowLock: vi.fn(), onRequestDelete: vi.fn(),
    ...over,
  }
  const utils = render(<DataTable {...props} />)
  return { ...utils, props }
}

describe('DataTable — K1 (indeks asli)', () => {
  it('toggle kunci pada daftar TERFILTER memakai indeks asli, bukan posisi di hasil filter', () => {
    const filtered = [allRows[3], allRows[1]]
    const { props } = renderTable({ rows: filtered, isFiltering: true })
    fireEvent.click(screen.getByRole('button', { name: 'Kunci baris No. 4' }))
    expect(props.onToggleRowLock).toHaveBeenLastCalledWith(3)      // bug lama: 0
    fireEvent.click(screen.getByRole('button', { name: 'Kunci baris No. 2' }))
    expect(props.onToggleRowLock).toHaveBeenLastCalledWith(1)      // bug lama: 1 (kebetulan) — di sini sengaja urutan terbalik
  })

  it('status terkunci dibaca pada indeks asli (kunci baris asli #3 tidak bocor ke posisi 0)', () => {
    const lockedAt = (i: number) => i === 3
    const filtered = [allRows[3], allRows[0]]
    const { container } = renderTable({ rows: filtered, isFiltering: true, isRowLocked: lockedAt })
    const trs = container.querySelectorAll('tbody tr')
    expect(trs[0].className).toContain('lk')          // baris No. 4 (asli #3)
    expect(trs[1].className).not.toContain('lk')      // baris No. 1 (asli #0)
    expect(screen.getByRole('button', { name: 'Buka kunci baris No. 4' }).getAttribute('aria-pressed')).toBe('true')
    expect(screen.getByRole('button', { name: 'Kunci baris No. 1' }).getAttribute('aria-pressed')).toBe('false')
  })
})

describe('DataTable — struktur', () => {
  it('header: label + nomor kolom; kolom No beku (s1) dan kolom aksi (sr)', () => {
    const { container } = renderTable()
    const ths = container.querySelectorAll('thead th')
    expect(ths).toHaveLength(book.cols.length + 1)
    expect(ths[0].className).toContain('s1')
    expect(ths[0].textContent).toContain('No')
    expect(ths[1].textContent).toContain('2')                       // nomor kolom di bawah label
    expect(ths[ths.length - 1].className).toContain('sr')
    expect(container.querySelectorAll('tbody tr:first-child td.s1')).toHaveLength(1)
  })

  it('TIDAK memuat bar "Tambah baris" (dipasang satu kali oleh halaman)', () => {
    renderTable()
    expect(screen.queryByText('Tambah baris')).toBeNull()
  })

  it('latar sel tidak ditulis inline (opak ditentukan CSS): tak ada background transparan di sel', () => {
    const { container } = renderTable()
    for (const td of Array.from(container.querySelectorAll('tbody td'))) {
      expect((td as HTMLElement).style.background).toBe('')
    }
  })

  it('kunci buku: tombol kunci dan hapus diganti spacer; sel baca-saja', () => {
    const { container } = renderTable({ isBookLocked: true })
    expect(screen.queryByRole('button', { name: /Kunci baris/ })).toBeNull()
    expect(screen.queryByRole('button', { name: /Hapus baris/ })).toBeNull()
    expect(container.querySelectorAll('tbody tr.lk')).toHaveLength(allRows.length)
    expect(screen.getAllByRole('button', { name: /Detail baris/ })).toHaveLength(allRows.length)
  })

  it('baris terkunci per-baris: hapus disembunyikan, kunci tetap ada', () => {
    renderTable({ isRowLocked: i => i === 2 })
    expect(screen.queryByRole('button', { name: 'Hapus baris No. 3' })).toBeNull()
    expect(screen.getByRole('button', { name: 'Hapus baris No. 4' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Buka kunci baris No. 3' })).toBeTruthy()
  })

  it('aksi baris memanggil handler dengan baris yang benar', () => {
    const { props } = renderTable()
    fireEvent.click(screen.getByRole('button', { name: 'Detail baris No. 2' }))
    expect(props.onOpenDetail).toHaveBeenCalledWith(allRows[1])
    fireEvent.click(screen.getByRole('button', { name: 'Riwayat baris No. 3' }))
    expect(props.onOpenRowHistory).toHaveBeenCalledWith(allRows[2])
    fireEvent.click(screen.getByRole('button', { name: 'Hapus baris No. 5' }))
    expect(props.onRequestDelete).toHaveBeenCalledWith(allRows[4])
  })

  it('tanggal tampil DD/MM/YYYY (K10)', () => {
    renderTable()
    expect(screen.getAllByText('15/01/2026').length).toBeGreaterThan(0)
  })

  it('baris yang disorot (flashId) mendapat kelas rg-flash', () => {
    const { container } = renderTable({ flashId: '2' })
    expect(container.querySelector('tr[data-row-id="2"]')?.className).toContain('rg-flash')
    expect(container.querySelectorAll('tr.rg-flash')).toHaveLength(1)
  })

  it('mode memuat: skeleton, tanpa tombol aksi', () => {
    const { container } = renderTable({ loading: true, rows: [] })
    expect(container.querySelectorAll('tbody tr')).toHaveLength(5)
    expect(screen.queryByRole('button')).toBeNull()
  })

  it('klik sel mengubahnya menjadi input; Enter menyimpan lewat onSaveCell', async () => {
    const { props, container } = renderTable()
    const cell = within(container.querySelector('tbody tr') as HTMLElement).getByText('Tentang 1')
    fireEvent.click(cell)
    const input = await screen.findByLabelText('Ubah nilai sel')
    fireEvent.change(input, { target: { value: 'Baru' } })
    await act(async () => { fireEvent.keyDown(input, { key: 'Enter' }) })
    expect(props.onSaveCell).toHaveBeenCalledWith('0', 'tentang', 'Baru')
  })

  it('sel baca-saja (baris terkunci) tidak masuk mode edit', () => {
    renderTable({ isRowLocked: i => i === 0 })
    fireEvent.click(screen.getByText('Tentang 1'))
    expect(screen.queryByLabelText('Ubah nilai sel')).toBeNull()
  })
})

describe('EntryCard — K1 & tampilan', () => {
  const baseProps = () => ({
    row: allRows[3], rowIdx: 3, order: 0, cols: book.cols, titleKey: 'tentang',
    isLocked: false, rowLocked: false, globalLocked: false, isMatch: false, highlightText: hl,
    onOpenDetail: vi.fn(), onOpenHistory: vi.fn(), onDelete: vi.fn(), onToggleLock: vi.fn(),
  })

  it('toggle kunci mengirim indeks ASLI (rowIdx), nomor yang tampil tetap row.no', () => {
    const p = baseProps()
    render(<EntryCard {...p} />)
    fireEvent.click(screen.getByRole('button', { name: 'Kunci baris No. 4' }))
    expect(p.onToggleLock).toHaveBeenCalledWith(3)
  })

  it('judul = kolom utama; kolom lain tampil sebagai pasangan label/nilai; kolom No tidak diulang', () => {
    const p = baseProps()
    const { container } = render(<EntryCard {...p} />)
    expect(container.querySelector('h3')?.textContent).toBe('Tentang 4')
    expect(screen.getByText('Nomor Ditetapkan')).toBeTruthy()
    expect(screen.getByText('N-4')).toBeTruthy()
    expect(container.querySelectorAll('.rg-ef small')).toHaveLength(book.cols.filter(c => !c.ro && c.k !== 'tentang').length)
  })

  it('terkunci: tag Terkunci, kelas lk, tanpa tombol hapus', () => {
    const p = { ...baseProps(), isLocked: true, rowLocked: true }
    const { container } = render(<EntryCard {...p} />)
    expect(screen.getByText('Terkunci')).toBeTruthy()
    expect(container.querySelector('.rg-ec')?.className).toContain('lk')
    expect(screen.queryByRole('button', { name: /Hapus baris/ })).toBeNull()
    expect(screen.getByRole('button', { name: 'Buka kunci baris No. 4' })).toBeTruthy()
  })

  it('kunci buku: tombol kunci tidak ada', () => {
    render(<EntryCard {...baseProps()} isLocked globalLocked />)
    expect(screen.queryByRole('button', { name: /kunci baris/i })).toBeNull()
  })

  it('judul kosong → "Tanpa judul"; nilai kosong → "—"', () => {
    const p = { ...baseProps(), row: { _id: '9', no: 10 } as BookRow, rowIdx: 9 }
    render(<EntryCard {...p} />)
    expect(screen.getByText('Tanpa judul')).toBeTruthy()
    expect(screen.getAllByText('—').length).toBeGreaterThan(0)
  })
})
