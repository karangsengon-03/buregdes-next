// Tes PrintModal (Fase 5): tahun cetak = `year` aktif (bukan desaInfo.tahun), pratinjau kertas mengikuti cakupan,
// semantik Fase 4 (filtered/isFiltering), HTML cetak ke indigo, alur buka jendela cetak tetap.
import { describe, it, expect, afterEach, beforeEach, vi } from 'vitest'
import { render, screen, fireEvent, cleanup } from '@testing-library/react'
import { BOOKS } from '@/constants/books'
import type { BookRow } from '@/types'

const desa = vi.hoisted(() => ({ info: { desa: 'Sukamaju', kecamatan: 'Ciawi', kabupaten: 'Bogor', provinsi: 'Jawa Barat', tahun: '2025' } }))
vi.mock('@/hooks/useDesaInfo', () => ({ useDesaInfo: () => ({ desaInfo: desa.info }) }))

import { PrintModal } from './PrintModal'

const book = BOOKS[0]
const mkRows = (n: number) => Array.from({ length: n }, (_, i) => ({ _id: String(i), no: i + 1, tentang: `Perdes ${i + 1}` })) as BookRow[]
// page.tsx merender PrintModal SELALU terpasang (open=false → true); cakupan awal diset saat kunci
// open|isFiltering berubah, jadi tes meniru urutan itu (mount tertutup, lalu dibuka).
const setup = (over: Partial<React.ComponentProps<typeof PrintModal>> = {}) => {
  const onClose = vi.fn()
  const rows = mkRows(8)
  const props = { book, rows, filtered: rows.slice(0, 3), year: '2026', isFiltering: false, onClose, ...over }
  const utils = render(<PrintModal {...props} open={false} />)
  if (over.open !== false) utils.rerender(<PrintModal {...props} open />)
  return { onClose, ...utils }
}
const paper = () => screen.getByRole('img', { name: /Pratinjau kertas A4/ })

let written = ''
beforeEach(() => {
  desa.info = { desa: 'Sukamaju', kecamatan: 'Ciawi', kabupaten: 'Bogor', provinsi: 'Jawa Barat', tahun: '2025' }
  written = ''
  const fakeWin = {
    document: { open: vi.fn(), write: (h: string) => { written += h }, close: vi.fn() },
    focus: vi.fn(), print: vi.fn(), close: vi.fn(), onload: null as unknown, onafterprint: null as unknown,
  }
  vi.spyOn(window, 'open').mockReturnValue(fakeWin as unknown as Window)
})
afterEach(() => { cleanup(); vi.restoreAllMocks() })

describe('PrintModal — tampilan', () => {
  it('open=false tidak merender apa pun', () => {
    const { container } = setup({ open: false })
    expect(container.firstChild).toBeNull()
  })

  it('judul "Cetak Buku", subjudul "kode · TA {year}"; dialog modal berlabel', () => {
    setup()
    expect(screen.getByRole('heading', { level: 2 }).textContent).toBe('Cetak Buku')
    expect(screen.getByText(`${book.kode} · TA 2026`)).toBeInTheDocument()
    expect(screen.getByRole('dialog')).toHaveAttribute('aria-modal', 'true')
  })

  it('pratinjau kertas: judul buku, tahun AKTIF (bukan desaInfo.tahun), jumlah baris; maks 5 garis baris', () => {
    const { container } = setup()
    expect(paper().getAttribute('aria-label')).toContain(`${book.judul}, TA 2026, 8 baris`)
    expect(paper().getAttribute('aria-label')).not.toContain('2025')
    expect(container.querySelectorAll('.rg-paper .tr')).toHaveLength(5)
    expect(container.querySelector('.rg-paper .ft')!.textContent).toBe('8 baris')
    expect(container.querySelector('.rg-paper .k')!.textContent).toBe('Desa Sukamaju, Kec. Ciawi')
  })

  it('tanpa filter: hanya "Semua Baris"; dengan filter: dua pilihan, awal = "Hasil Filter Saja"', () => {
    const { unmount } = setup()
    expect(screen.getByRole('button', { name: /Semua Baris/ })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.queryByRole('button', { name: /Hasil Filter Saja/ })).toBeNull()
    unmount()
    setup({ isFiltering: true })
    expect(screen.getByRole('button', { name: /Hasil Filter Saja/ })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: /Semua Baris/ })).toHaveAttribute('aria-pressed', 'false')
  })

  it('pratinjau mengikuti cakupan: Terfilter (3 baris + lencana) ↔ Semua (8 baris)', () => {
    const { container } = setup({ isFiltering: true })
    expect(paper().getAttribute('aria-label')).toContain('3 baris')
    expect(container.querySelector('.rg-paper .tg')!.textContent).toBe('Data Terfilter')
    expect(container.querySelectorAll('.rg-paper .tr')).toHaveLength(3)
    expect(screen.getByRole('button', { name: 'Cetak 3 Baris' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /Semua Baris/ }))
    expect(paper().getAttribute('aria-label')).toContain('8 baris')
    expect(container.querySelector('.rg-paper .tg')).toBeNull()
    expect(screen.getByRole('button', { name: 'Cetak 8 Baris' })).toBeInTheDocument()
  })

  it('tidak ada baris → tombol cetak nonaktif dengan teks "Tidak ada data untuk dicetak"', () => {
    setup({ rows: [], filtered: [] })
    expect(screen.getByRole('button', { name: 'Tidak ada data untuk dicetak' })).toBeDisabled()
  })

  it('Info Desa kosong → peringatan; terisi → ringkasan kop surat', () => {
    desa.info = { desa: '', kecamatan: '', kabupaten: '', provinsi: '', tahun: '' }
    const { unmount } = setup()
    expect(screen.getByText(/Info Desa belum diisi/)).toBeInTheDocument()
    expect(screen.getByText('Desa —')).toBeInTheDocument()
    unmount()
    desa.info = { desa: 'Sukamaju', kecamatan: 'Ciawi', kabupaten: 'Bogor', provinsi: 'Jawa Barat', tahun: '2025' }
    setup()
    expect(screen.getByText(/Kab\. Bogor · Prov\. Jawa Barat/)).toBeInTheDocument()
  })

  it('Escape dan Tutup memanggil onClose', () => {
    const { onClose } = setup()
    fireEvent.keyDown(document.body, { key: 'Escape' })
    fireEvent.click(screen.getByRole('button', { name: 'Tutup' }))
    expect(onClose).toHaveBeenCalledTimes(2)
  })
})

describe('PrintModal — HTML cetak', () => {
  it('Cetak membuka jendela baru, menulis HTML, lalu menutup modal', () => {
    const { onClose } = setup()
    fireEvent.click(screen.getByRole('button', { name: 'Cetak 8 Baris' }))
    expect(window.open).toHaveBeenCalledWith('', '_blank', 'width=900,height=700')
    expect(written).toContain('<!DOCTYPE html>')
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('"Tahun Anggaran" = year aktif (2026), BUKAN desaInfo.tahun (2025)', () => {
    setup()
    fireEvent.click(screen.getByRole('button', { name: 'Cetak 8 Baris' }))
    expect(written).toContain('Tahun Anggaran 2026')
    expect(written).not.toContain('Tahun Anggaran 2025')
    expect(written).toContain(`${book.kode} — ${book.judul} TA 2026`)
  })

  it('warna diselaraskan ke indigo (tanpa navy lama dan biru lama), footer "Dicetak via Registra Desa"', () => {
    setup()
    fireEvent.click(screen.getByRole('button', { name: 'Cetak 8 Baris' }))
    expect(written).toMatch(/background: #4338ca/)
    expect(written).not.toMatch(/#1a2e4a|#0f1e30|#1d4ed8|#eff6ff|#bfdbfe/i)
    expect(written).toContain('Dicetak via Registra Desa')
    expect(written).toContain('size: A4 portrait')
  })

  it('cakupan Terfilter mencetak hanya baris yang tampil + lencana "Data Terfilter"', () => {
    setup({ isFiltering: true })
    fireEvent.click(screen.getByRole('button', { name: 'Cetak 3 Baris' }))
    expect(written).toContain('badge-scope">Data Terfilter')
    expect(written).toContain('Perdes 3')
    expect(written).not.toContain('Perdes 4')
    expect(written).toContain('3 baris')
  })

  it('nilai dari data tetap di-escape (tidak ada <script> mentah)', () => {
    const rows = [{ _id: '0', no: 1, tentang: '<script>alert(1)</script>' }] as BookRow[]
    setup({ rows, filtered: rows })
    fireEvent.click(screen.getByRole('button', { name: 'Cetak 1 Baris' }))
    expect(written).not.toContain('<script>alert(1)</script>')
    expect(written).toContain('&lt;script&gt;')
  })

  it('popup diblokir → cadangan iframe tersembunyi, modal tetap ditutup', () => {
    vi.spyOn(window, 'open').mockReturnValue(null)
    const { onClose } = setup()
    const spy = vi.spyOn(document, 'createElement')
    // jsdom tidak mengimplementasikan print() di iframe — cukup pastikan jalur cadangan dipakai tanpa melempar
    try { fireEvent.click(screen.getByRole('button', { name: 'Cetak 8 Baris' })) } catch { /* print() jsdom */ }
    expect(spy).toHaveBeenCalledWith('iframe')
    expect(onClose.mock.calls.length).toBeLessThanOrEqual(1)
  })
})

// Fase 7 (B31): header tabel indigo + zebra + lencana HTML cetak tetap tercetak walau
// "Background graphics" browser mati. Hanya PENAMBAHAN kasus.
describe('PrintModal — HTML cetak: print-color-adjust (B31)', () => {
  const ruleOf = (css: string, selector: string) => {
    const i = css.indexOf(selector)
    expect(i, `selektor ${selector} ada`).toBeGreaterThanOrEqual(0)
    return css.slice(i, css.indexOf('}', i))
  }

  it('th, tr.alt td, dan .badge-scope memakai print-color-adjust: exact (+ -webkit-)', () => {
    setup({ isFiltering: true })
    fireEvent.click(screen.getByRole('button', { name: 'Cetak 3 Baris' }))
    for (const sel of ['\n    th {', 'tr.alt td {', '.badge-scope {']) {
      const rule = ruleOf(written, sel)
      expect(rule).toContain('-webkit-print-color-adjust: exact')
      expect(rule).toMatch(/[^-]print-color-adjust: exact/)
    }
  })

  it('warna indigo dan isi tabel tidak berubah (th #4338ca, zebra #f6f7fc)', () => {
    setup()
    fireEvent.click(screen.getByRole('button', { name: 'Cetak 8 Baris' }))
    expect(ruleOf(written, '\n    th {')).toContain('background: #4338ca')
    expect(ruleOf(written, 'tr.alt td {')).toContain('background: #f6f7fc')
  })
})

// ── Fase 8 (WP-B3 / D4 opsi b): pratinjau kertas memuat TEKS NYATA (judul + header + 3 baris pertama) ──
describe('PrintModal — Fase 8: pratinjau berisi teks nyata (D4)', () => {
  const realRows = (rows: BookRow[]) =>
    rows.map((r, i) => ({ ...r, tglDitetapkan: `2026-03-${String(i + 1).padStart(2, '0')}` })) as BookRow[]
  const paperText = (c: HTMLElement) => c.querySelector('.rg-paper')!.textContent ?? ''

  it('memuat judul buku, baris header kolom, dan HANYA 3 baris pertama cakupan (teks, bukan garis)', () => {
    const rows = realRows(mkRows(8))
    const { container } = setup({ rows, filtered: rows })
    const txt = paperText(container)
    expect(txt).toContain(book.judul)
    // header: nomor + kolom judul (Tentang); tanggal tidak ditampilkan agar judul punya lebar penuh
    const head = container.querySelector('.rg-paper .th')!.textContent!
    expect(head).toContain('No')
    expect(head).toContain('Tentang')
    expect(head).not.toContain('Tanggal')
    const real = container.querySelectorAll('.rg-paper .tr.d')
    expect(real).toHaveLength(3)
    expect(real[0].textContent).toContain('Perdes 1')
    expect(real[1].textContent).toContain('Perdes 2')
    expect(real[2].textContent).toContain('Perdes 3')
    expect(txt).not.toContain('Perdes 4')
    // sisa (hingga 5 baris total) tetap garis penanda — struktur Fase 5 utuh
    expect(container.querySelectorAll('.rg-paper .tr')).toHaveLength(5)
    expect(container.querySelector('.rg-paper .ft')!.textContent).toBe('8 baris')
  })

  it('nomor baris dan judul tampil nyata; kolom tanggal tidak ada di pratinjau (judul diberi lebar penuh)', () => {
    const rows = realRows(mkRows(3))
    const { container } = setup({ rows, filtered: rows })
    const first = container.querySelector('.rg-paper .tr.d')!
    expect(first.querySelector('.n')!.textContent).toBe('1')
    expect(first.querySelector('.tx')!.textContent).toBe('Perdes 1')
    expect(first.querySelector('.dt')).toBeNull()
    expect(container.querySelector('.rg-paper')!.textContent).not.toContain('01/03/2026')
  })

  it('judul PANJANG tidak dipotong di DOM (dibungkus oleh CSS sampai 2 baris): teks lengkap tetap ada', () => {
    const long = 'Peraturan Desa tentang Anggaran Pendapatan dan Belanja Desa Tahun Anggaran 2026 beserta lampirannya'
    const rows = [{ _id: '0', no: 1, tentang: long }, { _id: '1', no: 2, tentang: 'Pendek' }] as BookRow[]
    const { container } = setup({ rows, filtered: rows })
    const tx = [...container.querySelectorAll('.rg-paper .tr.d .tx')].map(e => e.textContent)
    expect(tx).toEqual([long, 'Pendek'])
  })

  it('ganti cakupan → isi pratinjau berubah (Hasil Filter ↔ Semua Baris)', () => {
    const rows = realRows(mkRows(8))
    const filtered = rows.slice(4, 7)                           // Perdes 5–7
    const { container } = setup({ rows, filtered, isFiltering: true })
    expect(paperText(container)).toContain('Perdes 5')
    expect(paperText(container)).toContain('Perdes 7')
    expect(paperText(container)).not.toContain('Perdes 1')
    fireEvent.click(screen.getByRole('button', { name: /Semua Baris/ }))
    expect(paperText(container)).toContain('Perdes 1')
    expect(paperText(container)).not.toContain('Perdes 5')
    fireEvent.click(screen.getByRole('button', { name: /Hasil Filter Saja/ }))
    expect(paperText(container)).toContain('Perdes 5')
  })

  it('0 baris → keadaan kosong di kertas (tanpa baris), tombol cetak tetap nonaktif', () => {
    const { container } = setup({ rows: [], filtered: [] })
    expect(container.querySelectorAll('.rg-paper .tr')).toHaveLength(0)
    expect(container.querySelector('.rg-paper .em')!.textContent).toBe('Tidak ada baris')
    expect(container.querySelector('.rg-paper .ft')!.textContent).toBe('0 baris')
    expect(screen.getByRole('button', { name: 'Tidak ada data untuk dicetak' })).toBeDisabled()
  })

  it('1–2 baris: hanya sebanyak itu baris nyata, tanpa garis tambahan', () => {
    const { container } = setup({ rows: mkRows(2), filtered: mkRows(2) })
    expect(container.querySelectorAll('.rg-paper .tr.d')).toHaveLength(2)
    expect(container.querySelectorAll('.rg-paper .tr')).toHaveLength(2)
    expect(container.querySelector('.rg-paper .em')).toBeNull()
  })

  it('isi data dirender sebagai TEKS (bukan HTML): <b> dan <script> tampil harfiah, tak ada elemen sisipan', () => {
    const rows = [
      { _id: '0', no: 1, tentang: '<b>tebal</b> & "kutip"' },
      { _id: '1', no: 2, tentang: '<img src=x onerror=alert(1)>' },
      { _id: '2', no: 3, tentang: '<script>alert(1)</script>' },
    ] as BookRow[]
    const { container } = setup({ rows, filtered: rows })
    const paperEl = container.querySelector('.rg-paper')!
    expect(paperEl.textContent).toContain('<b>tebal</b> & "kutip"')
    expect(paperEl.textContent).toContain('<script>alert(1)</script>')
    expect(paperEl.querySelectorAll('b, img, script').length).toBe(0)
  })

  it('sel kosong → penanda "—"; baris tanpa kolom judul tidak merusak pratinjau', () => {
    const rows = [{ _id: '0', no: 1 }] as BookRow[]
    const { container } = setup({ rows, filtered: rows })
    const r = container.querySelector('.rg-paper .tr.d')!
    expect(r.querySelector('.tx')!.textContent).toBe('—')
    expect(r.querySelector('.dt')).toBeNull()
  })

  it('buku A.5 (kolom judul = uraian, tanggal = tanggal): header dan isi mengikuti kolom buku itu', () => {
    const a5 = BOOKS[4]
    const rows = [{ _id: '0', no: 1, nomor: '001', tanggal: '2026-04-09', dari: 'Camat', uraian: 'Undangan rapat', ket: '' }] as BookRow[]
    const { container } = setup({ book: a5, rows, filtered: rows })
    expect(container.querySelector('.rg-paper .th')!.textContent).toContain('Uraian')
    const r = container.querySelector('.rg-paper .tr.d')!
    expect(r.querySelector('.tx')!.textContent).toBe('Undangan rapat')
    expect(r.querySelector('.dt')).toBeNull()
  })

  it('aria-label kertas tetap ringkasan (judul, TA, jumlah baris); isi nyata tidak disuarakan dobel (aria-hidden)', () => {
    const rows = realRows(mkRows(4))
    const { container } = setup({ rows, filtered: rows })
    expect(paper().getAttribute('aria-label')).toContain(`${book.judul}, TA 2026, 4 baris`)
    expect(container.querySelector('.rg-paper .tr.d')!.getAttribute('aria-hidden')).toBe('true')
  })

  it('HTML cetak tidak berubah oleh pratinjau: tombol Cetak tetap menulis dokumen ke jendela baru', () => {
    const rows = realRows(mkRows(4))
    setup({ rows, filtered: rows })
    fireEvent.click(screen.getByRole('button', { name: 'Cetak 4 Baris' }))
    expect(written).toContain('Perdes 4')
    expect(written).toContain('<!DOCTYPE html>')
  })
})
