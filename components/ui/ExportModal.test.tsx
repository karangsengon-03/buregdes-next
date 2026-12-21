// Tes ExportModal (Fase 5): semua panel; alur & validasi tidak berubah; peringatan Restore menegaskan
// "menimpa data TA {year}"; konfirmasi DUA langkah (pilih file → pratinjau → tombol konfirmasi terpisah).
import { describe, it, expect, afterEach, beforeEach, vi, type Mock } from 'vitest'
import { render, screen, fireEvent, cleanup, waitFor, act } from '@testing-library/react'
import { BOOKS } from '@/constants/books'
import type { BookRow } from '@/types'

type Fn = Mock<(...args: unknown[]) => unknown>
const mkFn = (impl?: (...args: unknown[]) => unknown) => vi.fn(impl) as unknown as Fn
const m = vi.hoisted(() => ({
  exportExcel: null as unknown as Fn,
  exportAllBooks: null as unknown as Fn,
  exportPDF: null as unknown as Fn,
  backupJSON: null as unknown as Fn,
  validate: null as unknown as Fn,
  restoreJSON: null as unknown as Fn,
}))
vi.mock('@/hooks/useDesaInfo', () => ({
  useDesaInfo: () => ({ desaInfo: { desa: 'Sukamaju', kecamatan: 'Ciawi', kabupaten: 'Bogor', provinsi: 'Jawa Barat', tahun: '2025' } }),
}))
vi.mock('@/hooks/useBookData', () => ({ useBookData: () => ({ rows: [] }) }))
vi.mock('@/lib/exportExcel', () => ({ exportExcel: (...a: unknown[]) => m.exportExcel(...a), exportAllBooks: (...a: unknown[]) => m.exportAllBooks(...a) }))
vi.mock('@/lib/exportPDF', () => ({ exportPDF: (...a: unknown[]) => m.exportPDF(...a) }))
vi.mock('@/lib/backupRestore', () => ({
  backupJSON: (...a: unknown[]) => m.backupJSON(...a),
  validateBackupPayload: (...a: unknown[]) => m.validate(...a),
  restoreJSON: (...a: unknown[]) => m.restoreJSON(...a),
}))

import { ExportModal } from './ExportModal'

const book = BOOKS[0]
const rows = [{ _id: '0', no: 1 }, { _id: '1', no: 2 }, { _id: '2', no: 3 }] as BookRow[]
const setup = (over: Partial<React.ComponentProps<typeof ExportModal>> = {}) => {
  const onClose = vi.fn()
  const utils = render(<ExportModal open book={book} rows={rows} year="2026" onClose={onClose} {...over} />)
  return { onClose, ...utils }
}
const goto = (name: string) => fireEvent.click(screen.getByRole('button', { name: new RegExp(name) }))
const heading = () => screen.getByRole('heading', { level: 2 }).textContent
const pickFile = async (container: HTMLElement) => {
  const input = container.querySelector('input[type="file"]') as HTMLInputElement
  const file = new File(['{}'], 'backup-2026.json', { type: 'application/json' })
  await act(async () => { fireEvent.change(input, { target: { files: [file] } }) })
}
const okValidation = () => ({
  valid: true, issues: [], hasDesaInfo: true,
  preview: [{ bookId: 'A1', rowCount: 12 }, { bookId: 'A2', rowCount: 5 }],
  meta: { version: 1, year: '2026', exportedAt: '2026-10-01T08:00:00.000Z', source: 'BuRegDes Next' },
})

beforeEach(() => {
  m.exportExcel = mkFn(); m.exportAllBooks = mkFn(); m.exportPDF = mkFn().mockResolvedValue(undefined)
  m.backupJSON = mkFn().mockResolvedValue(undefined)
  m.validate = mkFn().mockResolvedValue(okValidation())
  m.restoreJSON = mkFn().mockResolvedValue({ booksRestored: ['A1', 'A2'], desaInfo: true })
})
afterEach(() => cleanup())

describe('ExportModal — menu & kerangka', () => {
  it('open=false tidak merender apa pun', () => {
    const { container } = setup({ open: false })
    expect(container.firstChild).toBeNull()
  })

  it('menu: judul "Export & Backup" dan lima pilihan dengan keterangan', () => {
    setup()
    expect(heading()).toBe('Export & Backup')
    expect(screen.getByRole('dialog')).toHaveAttribute('aria-modal', 'true')
    for (const t of ['Excel — Buku Ini', 'Excel — Semua Buku', 'PDF — Buku Ini', 'Backup JSON', 'Restore JSON']) {
      expect(screen.getByRole('button', { name: new RegExp(t) })).toBeInTheDocument()
    }
    expect(screen.getByText(`${book.kode} · 3 baris`)).toBeInTheDocument()
    expect(screen.getByText('Snapshot data TA 2026')).toBeInTheDocument()
    expect(screen.getByText('Upload file backup ke RTDB')).toBeInTheDocument()
  })

  it('panel → tombol kembali ke menu; Escape dan Tutup memanggil onClose', () => {
    const { onClose } = setup()
    goto('Backup JSON')
    expect(heading()).toBe('Backup JSON')
    fireEvent.click(screen.getByRole('button', { name: 'Kembali ke menu Export' }))
    expect(heading()).toBe('Export & Backup')
    fireEvent.keyDown(document.body, { key: 'Escape' })
    fireEvent.click(screen.getByRole('button', { name: 'Tutup' }))
    expect(onClose).toHaveBeenCalledTimes(2)
  })

  it('pindah panel memindahkan fokus (tidak jatuh ke <body>)', () => {
    setup()
    goto('Excel — Buku Ini')
    expect(document.body).not.toBe(document.activeElement)
    expect(screen.getByRole('dialog').contains(document.activeElement)).toBe(true)
  })
})

describe('ExportModal — ekspor', () => {
  it('Excel buku ini: info baris + panggilan exportExcel dengan argumen yang sama seperti sebelumnya; tutup otomatis', async () => {
    const { onClose } = setup()
    goto('Excel — Buku Ini')
    expect(screen.getByText('3 baris data')).toBeInTheDocument()
    expect(screen.getByText('Desa Sukamaju')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /Download Excel$/ }))
    await waitFor(() => expect(m.exportExcel).toHaveBeenCalledTimes(1))
    expect(m.exportExcel.mock.calls[0][0]).toMatchObject({ book, rows, year: '2026' })
    expect(await screen.findByRole('button', { name: /Berhasil!/ })).toBeDisabled()
    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1), { timeout: 2500 })
  })

  it('buku kosong menampilkan peringatan "belum memiliki data"', () => {
    setup({ rows: [] })
    goto('PDF — Buku Ini')
    expect(screen.getByText('Buku ini belum memiliki data. File akan kosong.')).toBeInTheDocument()
    expect(screen.getByText('Landscape A4')).toBeInTheDocument()
  })

  it('PDF dan Backup memanggil exportPDF / backupJSON(year)', async () => {
    setup()
    goto('PDF — Buku Ini')
    fireEvent.click(screen.getByRole('button', { name: /Download PDF/ }))
    await waitFor(() => expect(m.exportPDF).toHaveBeenCalledTimes(1))
    cleanup()
    setup()
    goto('Backup JSON')
    expect(screen.getByText('data/TA2026 + desaInfo')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /Download Backup JSON/ }))
    await waitFor(() => expect(m.backupJSON).toHaveBeenCalledWith('2026'))
    expect(await screen.findByRole('button', { name: /Backup Berhasil!/ })).toBeInTheDocument()
  })

  it('gagal ekspor → pesan galat yang sama ("Gagal export Excel.") dan tombol aktif lagi', async () => {
    m.exportExcel = mkFn(() => { throw new Error('x') })
    setup()
    goto('Excel — Buku Ini')
    fireEvent.click(screen.getByRole('button', { name: /Download Excel$/ }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Gagal export Excel.')
    expect(screen.getByRole('button', { name: /Download Excel$/ })).toBeEnabled()
  })
})

describe('ExportModal — Restore (konfirmasi dua langkah)', () => {
  it('peringatan menegaskan "menimpa" data TA tahun aktif; format "JSON dari Backup Registra Desa"', () => {
    setup({ year: '2027' })
    goto('Restore JSON')
    expect(screen.getByText(/menimpa/)).toBeInTheDocument()
    expect(screen.getByText(/data tabel TA 2027 dan info desa/)).toBeInTheDocument()
    expect(screen.getByText('data/TA2027/tableData')).toBeInTheDocument()
    expect(screen.getByText('JSON dari Backup Registra Desa')).toBeInTheDocument()
  })

  it('memilih file HANYA memvalidasi: pratinjau tampil, restoreJSON BELUM dipanggil', async () => {
    const { container } = setup()
    goto('Restore JSON')
    await pickFile(container)
    expect(m.validate).toHaveBeenCalledTimes(1)
    expect(m.restoreJSON).not.toHaveBeenCalled()
    expect(screen.getByText('backup-2026.json')).toBeInTheDocument()
    expect(screen.getByText('Akan ditulis')).toBeInTheDocument()
    expect(screen.getByText('12 baris')).toBeInTheDocument()
    expect(screen.getByText('akan diperbarui')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Ya, Timpa & Restore/ })).toBeEnabled()
  })

  it('tombol konfirmasi terpisah → restoreJSON(file, year) → pesan berhasil', async () => {
    const { container } = setup()
    goto('Restore JSON')
    await pickFile(container)
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: /Ya, Timpa & Restore/ })) })
    expect(m.restoreJSON).toHaveBeenCalledTimes(1)
    expect(m.restoreJSON.mock.calls[0][1]).toBe('2026')
    expect(await screen.findByText('Berhasil restore 2 buku (A1, A2). Info desa diperbarui.')).toBeInTheDocument()
  })

  it('Batal pada pratinjau kembali ke tahap awal tanpa menulis', async () => {
    const { container } = setup()
    goto('Restore JSON')
    await pickFile(container)
    fireEvent.click(screen.getByRole('button', { name: 'Batal' }))
    expect(m.restoreJSON).not.toHaveBeenCalled()
    expect(screen.getByRole('button', { name: /Pilih File Backup/ })).toBeInTheDocument()
  })

  it('file tidak valid: masalah ditampilkan, TANPA tombol konfirmasi', async () => {
    m.validate = mkFn().mockResolvedValue({
      valid: false, hasDesaInfo: false, preview: [], meta: null,
      issues: [{ level: 'error', message: 'Versi backup tidak didukung' }],
    })
    const { container } = setup()
    goto('Restore JSON')
    await pickFile(container)
    expect(screen.getByText('Versi backup tidak didukung')).toBeInTheDocument()
    expect(screen.getByText('File ini tidak bisa direstore — lihat masalah di atas. Pilih file lain.')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Ya, Timpa/ })).toBeNull()
  })

  it('gagal membaca file → "Gagal membaca file — pastikan file tidak rusak."', async () => {
    m.validate = mkFn().mockRejectedValue(new Error('x'))
    const { container } = setup()
    goto('Restore JSON')
    await pickFile(container)
    expect(await screen.findByRole('alert')).toHaveTextContent('Gagal membaca file — pastikan file tidak rusak.')
  })
})

// Fase 7 (B33): selama Restore SEDANG MENULIS ke RTDB (setelah konfirmasi), modal tidak boleh
// tertutup lewat X / latar / Escape / tombol kembali — proses tetap jalan di belakang dan hasilnya
// (berhasil/gagal) harus terlihat. Memeriksa/memvalidasi file (tanpa tulis) tetap boleh ditutup.
// Hanya PENAMBAHAN kasus; jalur ekspor lain tidak berubah.
describe('ExportModal — penutupan saat Restore menulis (B33)', () => {
  const startRestoreWrite = async (container: HTMLElement) => {
    let resolveRestore: (v: unknown) => void = () => {}
    let rejectRestore: (e: unknown) => void = () => {}
    m.restoreJSON = mkFn().mockImplementation(() => new Promise((res, rej) => { resolveRestore = res; rejectRestore = rej }))
    goto('Restore JSON')
    await pickFile(container)
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: /Ya, Timpa & Restore/ })) })
    return { resolveRestore: (v: unknown) => resolveRestore(v), rejectRestore: (e: unknown) => rejectRestore(e) }
  }

  it('saat menulis: Escape, X, latar, dan tombol kembali TIDAK menutup; setelah selesai bisa ditutup', async () => {
    const { container, onClose } = setup()
    const { resolveRestore } = await startRestoreWrite(container)
    expect(screen.getByRole('button', { name: /Menulis data/ })).toBeDisabled()

    fireEvent.keyDown(document.body, { key: 'Escape' })
    fireEvent.click(screen.getByRole('button', { name: 'Tutup' }))
    fireEvent.click(container.querySelector('.rg-ov') as HTMLElement)          // tekan latar
    fireEvent.click(screen.getByRole('button', { name: 'Kembali ke menu Export' }))
    expect(onClose).not.toHaveBeenCalled()
    expect(screen.getByRole('button', { name: /Menulis data/ })).toBeInTheDocument()   // masih di panel Restore

    await act(async () => { resolveRestore({ booksRestored: ['A1', 'A2'], desaInfo: true }) })
    expect(await screen.findByText('Berhasil restore 2 buku (A1, A2). Info desa diperbarui.')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Tutup' }))
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('restore gagal → pesan galat tampil dan modal bisa ditutup lagi', async () => {
    const { container, onClose } = setup()
    const { rejectRestore } = await startRestoreWrite(container)
    fireEvent.keyDown(document.body, { key: 'Escape' })
    expect(onClose).not.toHaveBeenCalled()
    await act(async () => { rejectRestore(new Error('Gagal menulis data buku "A1" ke database')) })
    expect(await screen.findByRole('alert')).toHaveTextContent('Gagal menulis data buku "A1" ke database')
    fireEvent.keyDown(document.body, { key: 'Escape' })
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('memeriksa file (validasi, belum menulis) tetap boleh ditutup', async () => {
    let resolveValidate: (v: unknown) => void = () => {}
    m.validate = mkFn().mockImplementation(() => new Promise(res => { resolveValidate = res }))
    const { container, onClose } = setup()
    goto('Restore JSON')
    const input = container.querySelector('input[type="file"]') as HTMLInputElement
    const file = new File(['{}'], 'backup-2026.json', { type: 'application/json' })
    await act(async () => { fireEvent.change(input, { target: { files: [file] } }) })
    expect(screen.getByRole('button', { name: /Memeriksa file/ })).toBeDisabled()
    fireEvent.keyDown(document.body, { key: 'Escape' })
    expect(onClose).toHaveBeenCalledTimes(1)
    await act(async () => { resolveValidate(okValidation()) })
  })

  it('ekspor lain (mis. PDF sedang dibuat) tetap bisa ditutup seperti sebelumnya', async () => {
    m.exportPDF = mkFn().mockImplementation(() => new Promise(() => {}))
    const { onClose } = setup()
    goto('PDF — Buku Ini')
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: /Download PDF/ })) })
    expect(screen.getByRole('button', { name: /Membuat PDF/ })).toBeDisabled()
    fireEvent.keyDown(document.body, { key: 'Escape' })
    expect(onClose).toHaveBeenCalledTimes(1)
  })
})

// Fase 7: Restore ikut memulihkan kunci baris — pratinjau menampilkan jumlahnya dan pesan hasil
// menyebutnya. Tanpa kunci, tampilan dan pesan PERSIS seperti sebelumnya (tes lama tak berubah).
describe('ExportModal — kunci baris pada Restore (Fase 7)', () => {
  it('pratinjau: baris "Kunci Baris" tampil hanya bila ada kunci yang akan dipulihkan', async () => {
    m.validate = mkFn().mockResolvedValue({ ...okValidation(), lockedCount: 7 })
    const { container } = setup()
    goto('Restore JSON')
    await pickFile(container)
    expect(screen.getByText('Kunci Baris')).toBeInTheDocument()
    expect(screen.getByText('7 dipulihkan')).toBeInTheDocument()
  })

  it('pratinjau: tanpa kunci (lockedCount 0 atau tidak ada) → tidak ada baris "Kunci Baris"', async () => {
    const a = setup(); goto('Restore JSON'); await pickFile(a.container)
    expect(screen.queryByText('Kunci Baris')).toBeNull()
    cleanup()
    m.validate = mkFn().mockResolvedValue({ ...okValidation(), lockedCount: 0 })
    const b = setup(); goto('Restore JSON'); await pickFile(b.container)
    expect(screen.queryByText('Kunci Baris')).toBeNull()
  })

  it('peringatan Restore menyebut kunci baris ikut diganti; kalimat lama tetap utuh', () => {
    setup({ year: '2027' }); goto('Restore JSON')
    expect(screen.getByText(/Kunci baris pada buku yang dipulihkan ikut diganti/)).toBeInTheDocument()
    expect(screen.getByText(/data tabel TA 2027 dan info desa/)).toBeInTheDocument()
  })

  it('hasil sukses menyebut jumlah kunci baris dipulihkan', async () => {
    m.restoreJSON = mkFn().mockResolvedValue({ booksRestored: ['A1', 'A2'], desaInfo: true, lockedRows: 5 })
    const { container } = setup()
    goto('Restore JSON'); await pickFile(container)
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: /Ya, Timpa & Restore/ })) })
    expect(await screen.findByText('Berhasil restore 2 buku (A1, A2). Info desa diperbarui. 5 kunci baris dipulihkan.')).toBeInTheDocument()
  })

  it('kunci gagal dipulihkan → pesan tegas agar dipasang ulang manual (data buku tetap berhasil)', async () => {
    m.restoreJSON = mkFn().mockResolvedValue({ booksRestored: ['A1'], desaInfo: false, lockedRows: 0, lockedRowsFailed: true })
    const { container } = setup()
    goto('Restore JSON'); await pickFile(container)
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: /Ya, Timpa & Restore/ })) })
    expect(await screen.findByText(/Berhasil restore 1 buku \(A1\)\..*Kunci baris GAGAL dipulihkan — pasang ulang kunci baris secara manual\./)).toBeInTheDocument()
  })
})

// ── Fase 8 (WP-B2 / D5): ikon pilihan menu = ubin indigo seragam (prototype); hanya Restore amber ──
describe('ExportModal — Fase 8: warna ikon pilihan (D5)', () => {
  const icOf = (name: string) =>
    screen.getByRole('button', { name: new RegExp(name) }).querySelector('.ic') as HTMLElement

  it.each(['Excel — Buku Ini', 'Excel — Semua Buku', 'PDF — Buku Ini', 'Backup JSON'])(
    '%s: ubin ikon indigo bawaan (tanpa nada hijau/merah/amber)', (name) => {
      setup()
      const ic = icOf(name)
      expect(ic.classList.contains('ic')).toBe(true)
      for (const tone of ['ok', 'dg', 'wn']) expect(ic.classList.contains(tone)).toBe(false)
    })

  it('Restore JSON tetap amber (nada peringatan, seperti prototype)', () => {
    setup()
    expect(icOf('Restore JSON').classList.contains('wn')).toBe(true)
  })

  it('tepat SATU ikon bernada di menu (Restore); sisanya seragam', () => {
    const { container } = setup()
    expect(container.querySelectorAll('.rg-op .ic').length).toBe(5)
    expect(container.querySelectorAll('.rg-op .ic.ok, .rg-op .ic.dg').length).toBe(0)
    expect(container.querySelectorAll('.rg-op .ic.wn').length).toBe(1)
  })
})
