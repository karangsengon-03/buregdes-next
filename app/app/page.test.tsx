// Tes halaman buku (Fase 4) — hook Firebase di-mock; yang diuji adalah perakitan halaman:
// K1 end-to-end, SATU bar tambah, filter/pencarian, panel detail, Ctrl+K, K2 (tanpa "Belum lengkap").
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { render, screen, fireEvent, cleanup, within, waitFor, act } from '@testing-library/react'
import type { BookRow } from '@/types'

// ── state mock yang dikendalikan tes ──
const m = vi.hoisted(() => ({
  bookIdx: 0,
  rows: [] as BookRow[],
  status: 'ready' as 'idle' | 'loading' | 'ready' | 'error',
  lockedRows: new Set<string>(),
  globalLocked: false,
  addRow: undefined as unknown as ReturnType<typeof vi.fn>,
  updateCell: undefined as unknown as ReturnType<typeof vi.fn>,
  deleteRow: undefined as unknown as ReturnType<typeof vi.fn>,
  toggleRowLock: undefined as unknown as ReturnType<typeof vi.fn>,
  logAction: undefined as unknown as ReturnType<typeof vi.fn>,
  addSubRow: undefined as unknown as ReturnType<typeof vi.fn>,
  showToast: undefined as unknown as ReturnType<typeof vi.fn>,
  histEntries: [] as unknown[],
}))

vi.mock('@/contexts/AppContext', async () => {
  const React = await import('react')
  const { BOOKS: B } = await import('@/constants/books')
  return {
    useApp: () => {
      const [searchQuery, setSearchQuery] = React.useState('')
      return {
        activeBook: B[m.bookIdx], activeYear: '2026', showToast: m.showToast,
        searchQuery, setSearchQuery, setSearchCounts: () => {},
        pendingDialog: null, clearPendingDialog: () => {},
      }
    },
  }
})
vi.mock('@/hooks/useBookData', () => ({
  useBookData: () => ({ rows: m.rows, status: m.status, error: 'boom', addRow: m.addRow, addSubRow: m.addSubRow, updateCell: m.updateCell, deleteRow: m.deleteRow }),
}))
vi.mock('@/hooks/useHistory', () => ({
  useHistory: () => ({ entries: [], legacyEntries: m.histEntries, status: 'ready', logAction: m.logAction }),
  // riwayat per baris: entri (rowUid cocok) — penggabungan dengan entri lama dites di hooks/useHistory.test
  useRowHistory: (_b: string, _y: string, uid: string | null, legacy: Array<{ rowUid?: string | null }>) => ({
    entries: uid ? legacy.filter(e => e.rowUid === uid) : [], status: 'ready',
  }),
}))
vi.mock('@/hooks/useLock', () => ({
  useLock: () => ({
    isGlobalLocked: m.globalLocked, hasPin: true, unlockedSession: false,
    setPin: vi.fn(), unlock: vi.fn(), lock: vi.fn().mockResolvedValue(undefined),
    toggleRowLock: m.toggleRowLock,
    isRowLocked: (bookId: string, rowUid?: string) => !!rowUid && m.lockedRows.has(`${bookId}__${rowUid}`),
    migrateLegacyLocks: vi.fn().mockResolvedValue(undefined),
    verifyMaster: vi.fn(), setMasterHash: vi.fn(),
  }),
}))
vi.mock('@/components/ui/ExportModal',  () => ({ ExportModal: () => null }))
vi.mock('@/components/ui/HistoryDrawer', () => ({
  HistoryDrawer: ({ open, bookName }: { open: boolean; bookName: string }) => (open ? <div data-testid="hist">{bookName}</div> : null),
}))
vi.mock('@/components/ui/LockModal',    () => ({ LockModal: () => null }))
vi.mock('@/components/ui/PrintModal', () => ({
  PrintModal: ({ open, filtered, isFiltering }: { open: boolean; filtered: BookRow[]; isFiltering: boolean }) =>
    (open ? <div data-testid="print">{`${filtered.length}|${isFiltering}`}</div> : null),
}))
vi.mock('@/components/ui/ConfirmDialog', () => ({
  ConfirmDialog: ({ open, message, onConfirm }: { open: boolean; message: string; onConfirm: () => void }) =>
    (open ? <div role="alertdialog"><span>{message}</span><button onClick={onConfirm}>Hapus</button></div> : null),
}))

import AppPage from '@/app/app/page'

const mkRows = (n: number): BookRow[] => Array.from({ length: n }, (_, i) => ({
  _id: String(i), no: i + 1, rowUid: `u${i}`,
  noDitetapkan: `ND-${i + 1}`, tentang: i % 2 === 0 ? `APBDes ${i + 1}` : `Pungutan ${i + 1}`,
  tglDitetapkan: `2026-0${(i % 9) + 1}-10`,
}))

beforeEach(() => {
  window.localStorage.clear()
  m.bookIdx = 0; m.rows = mkRows(6); m.status = 'ready'
  m.lockedRows = new Set(); m.globalLocked = false; m.histEntries = []
  m.addRow = vi.fn().mockResolvedValue({ result: 'ok', rowUid: 'unew', no: 7 })
  m.updateCell = vi.fn().mockResolvedValue('ok')
  m.deleteRow = vi.fn().mockResolvedValue('ok')
  m.toggleRowLock = vi.fn().mockResolvedValue(undefined)
  m.logAction = vi.fn().mockResolvedValue(undefined)
  m.addSubRow = vi.fn().mockResolvedValue({ result: 'ok', rowUid: 'ux', no: '1a' })
  m.showToast = vi.fn()
})
afterEach(() => cleanup())

const addButtons = () => screen.queryAllByRole('button', { name: /^Tambah baris/ })

describe('AppPage — header, ringkasan, daftar', () => {
  it('header halaman buku: judul, kode, "TA 2026 · 6 entri"; kartu Total entri = 6, Terkunci = 0', () => {
    const { container } = render(<AppPage />)
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Buku Peraturan Desa')
    expect(container.textContent).toContain('TA 2026 · 6 entri')
    const cards = container.querySelectorAll('.rg-cd:not(.rg-cht)')
    expect(cards[0].querySelector('b')?.textContent).toBe('6')
    expect(cards[1].querySelector('b')?.textContent).toBe('0')
    expect(container.querySelectorAll('tbody tr')).toHaveLength(6)
  })

  it('hanya SATU kontrol "+ Tambah baris" (tabel) dan klik memanggil addRow + toast', async () => {
    render(<AppPage />)
    expect(addButtons()).toHaveLength(1)
    await act(async () => { fireEvent.click(addButtons()[0]) })
    expect(m.addRow).toHaveBeenCalledTimes(1)
    expect(m.showToast).toHaveBeenCalledWith(expect.objectContaining({ message: 'Baris baru ditambahkan' }))
  })

  it('tampilan Kartu: tetap SATU kontrol tambah (di luar area geser), preferensi brViewMode tersimpan', () => {
    const { container } = render(<AppPage />)
    fireEvent.click(screen.getByRole('button', { name: 'Tampilan Kartu' }))
    expect(window.localStorage.getItem('brViewMode')).toBe('card')
    expect(container.querySelectorAll('.rg-ec')).toHaveLength(6)
    expect(addButtons()).toHaveLength(1)
    expect(container.querySelector('.rg-gw')?.contains(addButtons()[0])).toBe(false)   // di luar area geser
  })

  it('tabel: bar tambah di dalam kartu tabel tetapi di luar area geser (.rg-tw)', () => {
    const { container } = render(<AppPage />)
    expect(container.querySelector('.rg-tw')?.contains(addButtons()[0])).toBe(false)
    expect(container.querySelector('.rg-tcard')?.contains(addButtons()[0])).toBe(true)
  })

  it('keadaan kosong: SATU tombol "Tambah Baris Pertama" (bar tambah tidak ikut muncul)', () => {
    m.rows = []
    render(<AppPage />)
    expect(screen.getByText('Belum ada entri')).toBeTruthy()
    expect(screen.queryAllByRole('button', { name: /Tambah/ })).toHaveLength(1)
    expect(screen.getByRole('button', { name: /Tambah Baris Pertama/ })).toBeTruthy()
  })

  it('memuat: skeleton, tanpa kartu ringkasan/kotak cari; error: tombol Coba lagi', () => {
    m.status = 'loading'
    const { container, unmount } = render(<AppPage />)
    expect(container.querySelector('.rg-sg')).toBeNull()
    expect(screen.queryByLabelText('Cari di buku ini')).toBeNull()
    expect(container.querySelectorAll('tbody tr .rg-sk').length).toBeGreaterThan(0)
    unmount()
    m.status = 'error'
    render(<AppPage />)
    expect(screen.getByText('Gagal memuat data')).toBeTruthy()
    expect(screen.getByRole('button', { name: /Coba lagi/ })).toBeTruthy()
  })
})

describe('AppPage — pencarian & filter', () => {
  it('mengetik memfilter, badge x/y muncul, bar tambah disembunyikan, hapus mengembalikan', () => {
    const { container } = render(<AppPage />)
    fireEvent.change(screen.getByLabelText('Cari di buku ini'), { target: { value: 'APBDes' } })
    expect(container.querySelectorAll('tbody tr')).toHaveLength(3)
    expect(screen.getByText('3/6')).toBeTruthy()
    expect(addButtons()).toHaveLength(0)
    fireEvent.click(screen.getByRole('button', { name: 'Hapus pencarian' }))
    expect(container.querySelectorAll('tbody tr')).toHaveLength(6)
    expect(addButtons()).toHaveLength(1)
  })

  it('tidak ditemukan: pesan dengan kata kunci', () => {
    render(<AppPage />)
    fireEvent.change(screen.getByLabelText('Cari di buku ini'), { target: { value: 'zzzz' } })
    expect(screen.getByText('Tidak ditemukan')).toBeTruthy()
    expect(screen.getByText(/untuk “zzzz”/)).toBeTruthy()
  })

  it('pencarian TIDAK me-remount baris (key stabil → tanpa animasi ulang)', () => {
    const { container } = render(<AppPage />)
    const row3 = container.querySelector('tr[data-row-id="2"]')            // "APBDes 3" — cocok
    fireEvent.change(screen.getByLabelText('Cari di buku ini'), { target: { value: 'APBDes' } })
    expect(container.querySelector('tr[data-row-id="2"]')).toBe(row3)      // elemen DOM yang sama
    fireEvent.change(screen.getByLabelText('Cari di buku ini'), { target: { value: 'APBDes 3' } })
    expect(container.querySelector('tr[data-row-id="2"]')).toBe(row3)
  })

  it('filter hanya Semua/Terkunci; "Belum lengkap" dan "Data lengkap" tidak ada (K2)', () => {
    const { container } = render(<AppPage />)
    expect(screen.getByRole('button', { name: 'Semua' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Terkunci' })).toBeTruthy()
    expect(container.textContent).not.toMatch(/Belum lengkap|Data lengkap/i)
  })

  it('K1 end-to-end: filter Terkunci menampilkan baris yang benar; toggle dari daftar terfilter memakai indeks asli', () => {
    m.lockedRows = new Set(['A1__u3', 'A1__u5'])
    const { container } = render(<AppPage />)
    expect(container.querySelectorAll('.rg-cd:not(.rg-cht)')[1].querySelector('b')?.textContent).toBe('2')
    fireEvent.click(screen.getByRole('button', { name: 'Terkunci' }))
    const trs = Array.from(container.querySelectorAll('tbody tr'))
    expect(trs.map(t => t.getAttribute('data-row-id'))).toEqual(['3', '5'])
    expect(trs.every(t => t.className.includes('lk'))).toBe(true)
    expect(screen.getByText('2/6')).toBeTruthy()
    expect(addButtons()).toHaveLength(0)                       // filter aktif → bar tambah hilang
    // buka kunci baris No. 6 (asli #5) dari daftar terfilter — posisi di hasil filter = 1, TAPI harus 5
    fireEvent.click(screen.getByRole('button', { name: 'Buka kunci baris No. 6' }))
    expect(m.toggleRowLock).toHaveBeenCalledWith('A1', 'u5', '2026')
  })

  it('K1 + pencarian: baris terkunci tetap terlihat terkunci setelah dicari', () => {
    m.lockedRows = new Set(['A1__u4'])                          // "APBDes 5"
    const { container } = render(<AppPage />)
    fireEvent.change(screen.getByLabelText('Cari di buku ini'), { target: { value: 'APBDes 5' } })
    const tr = container.querySelector('tbody tr') as HTMLElement
    expect(container.querySelectorAll('tbody tr')).toHaveLength(1)
    expect(tr.className).toContain('lk')                      // bug lama: posisi 0 → tak terkunci
    fireEvent.click(within(tr).getByRole('button', { name: 'Buka kunci baris No. 5' }))
    expect(m.toggleRowLock).toHaveBeenCalledWith('A1', 'u4', '2026')
  })

  it('filter Terkunci tanpa baris terkunci: "Tidak ada baris untuk filter ini"; kembali ke Semua pulih', () => {
    render(<AppPage />)
    fireEvent.click(screen.getByRole('button', { name: 'Terkunci' }))
    expect(screen.getByText('Tidak ada baris untuk filter ini')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Semua' }))
    expect(addButtons()).toHaveLength(1)
  })

  it('kunci buku aktif (A.1): semua baris terkunci, Terkunci = jumlah baris, tanpa tombol kunci/hapus baris', () => {
    m.globalLocked = true
    const { container } = render(<AppPage />)
    expect(container.querySelectorAll('.rg-cd:not(.rg-cht)')[1].querySelector('b')?.textContent).toBe('6')
    expect(container.querySelectorAll('tbody tr.lk')).toHaveLength(6)
    expect(screen.queryByRole('button', { name: /Hapus baris/ })).toBeNull()
    expect(screen.queryByRole('button', { name: /Kunci baris/ })).toBeNull()
  })

  it('Ctrl+K memfokuskan kotak cari; diabaikan saat panel detail terbuka', async () => {
    render(<AppPage />)
    const input = screen.getByLabelText('Cari di buku ini')
    expect(document.activeElement).not.toBe(input)
    fireEvent.keyDown(window, { key: 'k', ctrlKey: true })
    expect(document.activeElement).toBe(input)
    ;(input as HTMLInputElement).blur()
    fireEvent.click(screen.getByRole('button', { name: 'Detail baris No. 1' }))
    fireEvent.keyDown(window, { key: 'k', ctrlKey: true })
    expect(document.activeElement).not.toBe(input)
  })

  it('pindah buku mereset pencarian dan filter', () => {
    const { rerender } = render(<AppPage />)
    fireEvent.change(screen.getByLabelText('Cari di buku ini'), { target: { value: 'APBDes' } })
    fireEvent.click(screen.getByRole('button', { name: 'Terkunci' }))
    m.bookIdx = 4; m.rows = []
    rerender(<AppPage />)
    expect((screen.getByLabelText('Cari di buku ini') as HTMLInputElement).value).toBe('')
    expect(screen.getByRole('button', { name: 'Semua' }).getAttribute('aria-pressed')).toBe('true')
  })
})

describe('AppPage — panel detail & aksi', () => {
  it('detail: membuka panel baris yang benar; simpan memakai handleUpdateCell (updateCell + logAction dengan rowUid)', async () => {
    render(<AppPage />)
    fireEvent.click(screen.getByRole('button', { name: 'Detail baris No. 3' }))
    const dlg = screen.getByRole('dialog')
    expect(within(dlg).getByRole('heading', { level: 2 }).textContent).toContain('Entri No. 3')
    fireEvent.change(within(dlg).getByLabelText('Tentang'), { target: { value: 'Baru' } })
    await act(async () => { fireEvent.click(within(dlg).getByRole('button', { name: 'Simpan Perubahan' })) })
    expect(m.updateCell).toHaveBeenCalledWith('2', 'tentang', 'Baru', 'u2')
    expect(m.logAction).toHaveBeenCalledWith(expect.objectContaining({ action: 'edit', bookId: 'A1', rowUid: 'u2', key: 'tentang', newVal: 'Baru' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  })

  it('panel: kunci/buka kunci memakai handler yang ada (indeks asli)', () => {
    render(<AppPage />)
    fireEvent.click(screen.getByRole('button', { name: 'Detail baris No. 4' }))
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Kunci baris' }))
    expect(m.toggleRowLock).toHaveBeenCalledWith('A1', 'u3', '2026')
  })

  it('panel pada baris terkunci: baca-saja', () => {
    m.lockedRows = new Set(['A1__u1'])
    render(<AppPage />)
    fireEvent.click(screen.getByRole('button', { name: 'Detail baris No. 2' }))
    const dlg = screen.getByRole('dialog')
    expect((within(dlg).getByLabelText('Tentang') as HTMLInputElement).disabled).toBe(true)
    expect(within(dlg).queryByRole('button', { name: 'Simpan Perubahan' })).toBeNull()
  })

  it('panel pada kunci buku: baca-saja dan tanpa tombol kunci baris', () => {
    m.globalLocked = true
    render(<AppPage />)
    fireEvent.click(screen.getByRole('button', { name: 'Detail baris No. 1' }))
    const dlg = screen.getByRole('dialog')
    expect((within(dlg).getByLabelText('Tentang') as HTMLInputElement).disabled).toBe(true)
    expect(within(dlg).queryByRole('button', { name: /kunci baris/i })).toBeNull()
  })

  it('panel menampilkan riwayat baris itu saja; "Lihat semua" membuka HistoryDrawer baris tsb dan menutup panel', () => {
    m.histEntries = [
      { _pushKey: 'a', action: 'edit', bookId: 'A1', colLabel: 'Tentang', key: 'tentang', newVal: 'X-baris-3', ri: 2, rowUid: 'u2', ts: Date.now(), user: 'Siti' },
      { _pushKey: 'b', action: 'edit', bookId: 'A1', colLabel: 'Tentang', key: 'tentang', newVal: 'X-baris-1', ri: 0, rowUid: 'u0', ts: Date.now(), user: 'Budi' },
    ]
    render(<AppPage />)
    fireEvent.click(screen.getByRole('button', { name: 'Detail baris No. 3' }))
    const dlg = screen.getByRole('dialog')
    expect(within(dlg).getByText(/X-baris-3/)).toBeTruthy()
    expect(within(dlg).queryByText(/X-baris-1/)).toBeNull()
    fireEvent.click(within(dlg).getByRole('button', { name: 'Lihat semua riwayat' }))
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(screen.getByTestId('hist').textContent).toContain('Baris No. 3')
  })

  it('hapus: konfirmasi lalu deleteRow dengan _id baris', async () => {
    render(<AppPage />)
    fireEvent.click(screen.getByRole('button', { name: 'Hapus baris No. 2' }))
    expect(screen.getByRole('alertdialog').textContent).toContain('No. 2')
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Hapus' })) })
    expect(m.deleteRow).toHaveBeenCalledWith('1')
  })

  it('Cetak memakai hasil yang tampil (pencarian/filter) dan menandai isFiltering', () => {
    render(<AppPage />)
    fireEvent.change(screen.getByLabelText('Cari di buku ini'), { target: { value: 'APBDes' } })
    fireEvent.click(screen.getByRole('button', { name: 'Cetak' }))
    expect(screen.getByTestId('print').textContent).toBe('3|true')
  })

  it('tambah baris: baris baru disorot (rg-flash) setelah muncul', async () => {
    const { container, rerender } = render(<AppPage />)
    await act(async () => { fireEvent.click(addButtons()[0]) })
    m.rows = mkRows(7)
    rerender(<AppPage />)
    expect(container.querySelector('tr[data-row-id="6"]')?.className).toContain('rg-flash')
    expect(container.querySelectorAll('tr.rg-flash')).toHaveLength(1)
  })

  it('A.5: tanpa tombol Kunci buku; judul kartu memakai "uraian"', () => {
    m.bookIdx = 4
    m.rows = [{ _id: '0', no: 1, nomor: '001', tanggal: '2026-03-01', dari: 'Camat', uraian: 'Undangan', ket: '' }]
    const { container } = render(<AppPage />)
    expect(screen.queryByRole('button', { name: /PIN|Kunci sekarang|Terkunci —/ })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Tampilan Kartu' }))
    expect(container.querySelector('.rg-ec h3')?.textContent).toBe('Undangan')
  })
})

// ─────────────────────────────────────────────────────────────────────────
// Fase 7 — B17 (simpan sel/panel GAGAL tidak boleh menutup editor/panel) dan
// B18 (penjaga klik-ganda "+ Tambah baris"). Hanya PENAMBAHAN kasus.
// Jalur SUKSES dikunci lebih dulu (lulus pada kode Fase 6 maupun Fase 7);
// jalur GAGAL adalah perilaku yang diperbaiki.
// ─────────────────────────────────────────────────────────────────────────
describe('AppPage — Fase 7: simpan sel/panel (B17)', () => {
  const cellOf = (container: HTMLElement, rowId: string, text: string) =>
    Array.from(container.querySelectorAll(`tr[data-row-id="${rowId}"] td`)).find(td => td.textContent?.includes(text)) as HTMLElement

  it('SUKSES inline: Enter menyimpan, editor menutup, toast sukses, riwayat dicatat (tidak berubah)', async () => {
    const { container } = render(<AppPage />)
    fireEvent.click(cellOf(container, '0', 'APBDes 1'))
    const input = container.querySelector('input.rg-ci') as HTMLInputElement
    fireEvent.change(input, { target: { value: 'Judul Baru' } })
    await act(async () => { fireEvent.keyDown(input, { key: 'Enter' }) })
    expect(m.updateCell).toHaveBeenCalledWith('0', 'tentang', 'Judul Baru', 'u0')
    expect(m.showToast).toHaveBeenCalledWith(expect.objectContaining({ message: 'Perubahan tersimpan', variant: 'success' }))
    expect(m.logAction).toHaveBeenCalledWith(expect.objectContaining({ action: 'edit', bookId: 'A1', rowUid: 'u0', key: 'tentang', newVal: 'Judul Baru', oldVal: 'APBDes 1' }))
    expect(container.querySelector('input.rg-ci')).toBeNull()
  })

  it('GAGAL inline: toast error, editor TETAP terbuka dengan draft, riwayat TIDAK dicatat, tanpa rejection tak tertangani', async () => {
    m.updateCell = vi.fn().mockRejectedValue(new Error('permission_denied'))
    const unhandled = vi.fn()
    process.on('unhandledRejection', unhandled)
    const { container } = render(<AppPage />)
    fireEvent.click(cellOf(container, '0', 'APBDes 1'))
    const input = container.querySelector('input.rg-ci') as HTMLInputElement
    fireEvent.change(input, { target: { value: 'Judul Baru' } })
    await act(async () => { fireEvent.keyDown(input, { key: 'Enter' }) })
    await act(async () => { await new Promise(r => setTimeout(r, 0)) })
    process.off('unhandledRejection', unhandled)
    expect(m.showToast).toHaveBeenCalledWith(expect.objectContaining({ message: 'Gagal menyimpan perubahan', variant: 'error' }))
    expect(m.logAction).not.toHaveBeenCalled()
    const still = container.querySelector('input.rg-ci') as HTMLInputElement
    expect(still).not.toBeNull()
    expect(still.value).toBe('Judul Baru')
    expect(still.disabled).toBe(false)
    expect(unhandled).not.toHaveBeenCalled()
  })

  it('GAGAL panel: dialog TETAP terbuka (draft utuh), toast error, riwayat tidak dicatat', async () => {
    m.updateCell = vi.fn().mockRejectedValue(new Error('offline'))
    render(<AppPage />)
    fireEvent.click(screen.getByRole('button', { name: 'Detail baris No. 3' }))
    const dlg = screen.getByRole('dialog')
    fireEvent.change(within(dlg).getByLabelText('Tentang'), { target: { value: 'Baru' } })
    await act(async () => { fireEvent.click(within(dlg).getByRole('button', { name: 'Simpan Perubahan' })) })
    expect(m.showToast).toHaveBeenCalledWith(expect.objectContaining({ message: 'Gagal menyimpan perubahan', variant: 'error' }))
    expect(m.logAction).not.toHaveBeenCalled()
    expect(screen.getByRole('dialog')).toBeTruthy()
    expect((within(screen.getByRole('dialog')).getByLabelText('Tentang') as HTMLInputElement).value).toBe('Baru')
  })

  it('panel: beberapa kolom, satu gagal → panel tetap terbuka; yang berhasil tetap tersimpan + dicatat', async () => {
    m.updateCell = vi.fn().mockImplementation(async (_id: string, field: string) => { if (field === 'noDitetapkan') throw new Error('x') })
    render(<AppPage />)
    fireEvent.click(screen.getByRole('button', { name: 'Detail baris No. 3' }))
    const dlg = screen.getByRole('dialog')
    fireEvent.change(within(dlg).getByLabelText('Tentang'), { target: { value: 'Baru' } })
    fireEvent.change(within(dlg).getByLabelText('Nomor Ditetapkan'), { target: { value: 'ND-X' } })
    await act(async () => { fireEvent.click(within(dlg).getByRole('button', { name: 'Simpan Perubahan' })) })
    expect(m.updateCell).toHaveBeenCalledTimes(2)
    expect(m.logAction).toHaveBeenCalledTimes(1)
    expect(m.logAction).toHaveBeenCalledWith(expect.objectContaining({ action: 'edit', key: 'tentang' }))
    expect(screen.getByRole('dialog')).toBeTruthy()
  })
})

describe('AppPage — Fase 7: penjaga klik-ganda tambah baris (B18)', () => {
  it('dua klik beruntun saat addRow masih berjalan → addRow dipanggil SEKALI; setelah selesai bisa menambah lagi', async () => {
    let resolveAdd: () => void = () => {}
    m.addRow = vi.fn().mockImplementation(() => new Promise<void>(r => { resolveAdd = r }))
    render(<AppPage />)
    const btn = addButtons()[0]
    await act(async () => { fireEvent.click(btn); fireEvent.click(btn) })
    expect(m.addRow).toHaveBeenCalledTimes(1)
    await act(async () => { resolveAdd() })
    expect(m.showToast).toHaveBeenCalledTimes(1)
    await act(async () => { fireEvent.click(addButtons()[0]) })
    expect(m.addRow).toHaveBeenCalledTimes(2)
  })

  it('addRow gagal → penjaga dilepas (bisa coba lagi) dan toast error tampil', async () => {
    m.addRow = vi.fn().mockRejectedValueOnce(new Error('offline')).mockResolvedValue(undefined)
    render(<AppPage />)
    await act(async () => { fireEvent.click(addButtons()[0]) })
    expect(m.showToast).toHaveBeenCalledWith(expect.objectContaining({ message: 'Gagal menambah baris', variant: 'error' }))
    await act(async () => { fireEvent.click(addButtons()[0]) })
    expect(m.addRow).toHaveBeenCalledTimes(2)
  })

  it('keadaan kosong: dua klik "Tambah Baris Pertama" → addRow SEKALI', async () => {
    m.rows = []
    let resolveAdd: () => void = () => {}
    m.addRow = vi.fn().mockImplementation(() => new Promise<void>(r => { resolveAdd = r }))
    render(<AppPage />)
    const btn = screen.getByRole('button', { name: /Tambah Baris Pertama/ })
    await act(async () => { fireEvent.click(btn); fireEvent.click(btn) })
    expect(m.addRow).toHaveBeenCalledTimes(1)
    await act(async () => { resolveAdd() })
  })
})

// Fase 7 — B27: kerangka kartu ringkasan + bar cari saat memuat (menggantikan "disembunyikan").
// Tes lama 'memuat: skeleton, tanpa kartu ringkasan/kotak cari' tetap benar (kerangka memakai
// `.rg-sgs`, bukan `.rg-sg`, dan tanpa input berlabel "Cari di buku ini").
describe('AppPage — Fase 7: kerangka memuat (B27)', () => {
  it('memuat: kerangka kartu ringkasan + bar cari tampil (aria-hidden, tanpa kontrol), yang asli belum ada', () => {
    m.status = 'loading'
    const { container } = render(<AppPage />)
    const stats = screen.getByTestId('book-stats-skeleton')
    const bar = screen.getByTestId('book-toolbar-skeleton')
    expect(stats.getAttribute('aria-hidden')).toBe('true')
    expect(bar.getAttribute('aria-hidden')).toBe('true')
    expect(stats.querySelectorAll('.rg-cd')).toHaveLength(3)        // Total, Terkunci, grafik (A.1 punya kolom tanggal)
    expect(stats.querySelector('.rg-cht')).not.toBeNull()
    expect(bar.querySelectorAll('input, button')).toHaveLength(0)    // tak bisa difokus/diklik
    expect(container.querySelector('.rg-sg')).toBeNull()
    expect(screen.queryByLabelText('Cari di buku ini')).toBeNull()
    expect(container.querySelector('.rg-bar2:not([aria-hidden])')).toBeNull()
  })

  it('siap: kerangka hilang, kartu ringkasan + kotak cari asli muncul', () => {
    m.status = 'loading'
    const { container, rerender } = render(<AppPage />)
    expect(screen.getByTestId('book-stats-skeleton')).toBeTruthy()
    m.status = 'ready'
    rerender(<AppPage />)
    expect(screen.queryByTestId('book-stats-skeleton')).toBeNull()
    expect(screen.queryByTestId('book-toolbar-skeleton')).toBeNull()
    expect(container.querySelector('.rg-sg')).not.toBeNull()
    expect(screen.getByLabelText('Cari di buku ini')).toBeTruthy()
  })

  it('galat: tanpa kerangka (hanya blok galat)', () => {
    m.status = 'error'
    render(<AppPage />)
    expect(screen.queryByTestId('book-stats-skeleton')).toBeNull()
    expect(screen.queryByTestId('book-toolbar-skeleton')).toBeNull()
    expect(screen.getByText('Gagal memuat data')).toBeTruthy()
  })
})

// Fase 7 — B22: riwayat di panel detail mengikuti rowUid (tahan penghapusan baris lain).
describe('AppPage — Fase 7: riwayat panel via rowUid (B22)', () => {
  it('entri ber-rowUid yang posisinya (ri) sudah bergeser tetap tampil di barisnya; entri baris yang sudah dihapus tidak menempel', () => {
    // rows[4] = No. 5 (rowUid u4). Entri "geser" dicatat saat baris itu masih di posisi 6 (kini 4);
    // entri "hantu" dicatat untuk baris lain yang sudah dihapus tetapi ri-nya kini menunjuk No. 5.
    m.histEntries = [
      { _pushKey: 'g', bookId: 'A1', colLabel: 'Tentang', key: 'tentang', newVal: 'X-geser', ri: 6, rowUid: 'u4', ts: Date.now(), user: 'Siti' },
      { _pushKey: 'h', bookId: 'A1', colLabel: 'Tentang', key: 'tentang', newVal: 'X-hantu', ri: 4, rowUid: 'baris-sudah-dihapus', ts: Date.now(), user: 'Budi' },
      { _pushKey: 'l', bookId: 'A1', colLabel: 'Tentang', key: 'tentang', newVal: 'X-lama', ri: 4, ts: Date.now(), user: 'Dewi' },
    ]
    render(<AppPage />)
    fireEvent.click(screen.getByRole('button', { name: 'Detail baris No. 5' }))
    const dlg = screen.getByRole('dialog')
    expect(within(dlg).getByText(/X-geser/)).toBeTruthy()          // lewat rowUid
    expect(within(dlg).queryByText(/X-hantu/)).toBeNull()          // rowUid berbeda → bukan baris ini
    expect(within(dlg).queryByText(/X-lama/)).toBeNull()           // entri lama tanpa rowUid TIDAK ditempel ke baris (posisi tak bisa dipercaya)
  })
})

// ── v2.1: kunci baris berbasis rowUid (BUG-01 teratasi di akar; tidak ada lagi "geser kunci") ──
// Hapus baris mencatat audit 'delete' + snapshot; kunci milik baris lain tidak disentuh.
describe('AppPage — v2.1: hapus baris, audit, sub-nomor', () => {
  const hapus = async (no: number) => {
    fireEvent.click(screen.getByRole('button', { name: `Hapus baris No. ${no}` }))
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Hapus' })) })
  }

  it('hapus sukses → deleteRow(_id) lalu audit "delete" dengan rowUid + snapshot tanpa _id; toast sukses', async () => {
    render(<AppPage />)
    await hapus(3)
    expect(m.deleteRow).toHaveBeenCalledWith('2')
    expect(m.logAction).toHaveBeenCalledTimes(1)
    const arg = m.logAction.mock.calls[0][0]
    expect(arg).toMatchObject({ action: 'delete', bookId: 'A1', year: '2026', rowUid: 'u2', rowNo: 3 })
    expect(arg.snapshot).toMatchObject({ tentang: 'APBDes 3', noDitetapkan: 'ND-3' })
    expect(arg.snapshot._id).toBeUndefined()
    expect(screen.queryByRole('alertdialog')).toBeNull()
    expect(m.showToast).toHaveBeenCalledWith(expect.objectContaining({ message: 'Baris No. 3 dihapus', variant: 'success' }))
  })

  it('hapus baris TIDAK mengubah kunci baris lain (toggleRowLock tidak dipanggil)', async () => {
    m.lockedRows = new Set(['A1__u4'])
    render(<AppPage />)
    await hapus(2)
    expect(m.toggleRowLock).not.toHaveBeenCalled()
  })

  it('hapus GAGAL → tidak ada audit, toast galat', async () => {
    m.deleteRow = vi.fn().mockRejectedValue(new Error('gagal'))
    render(<AppPage />)
    await hapus(2)
    expect(m.logAction).not.toHaveBeenCalled()
    expect(m.showToast).toHaveBeenCalledWith(expect.objectContaining({ message: 'Gagal menghapus baris', variant: 'error' }))
    expect(m.showToast).not.toHaveBeenCalledWith(expect.objectContaining({ variant: 'success' }))
  })

  it('baris terkunci tidak bisa dihapus (pagar cadangan) walau dialog terbuka', async () => {
    render(<AppPage />)
    fireEvent.click(screen.getByRole('button', { name: 'Hapus baris No. 2' }))
    m.lockedRows = new Set(['A1__u1'])
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Hapus' })) })
    expect(m.deleteRow).not.toHaveBeenCalled()
  })

  it('tambah baris dicatat sebagai audit "add" dengan rowUid dari addRow', async () => {
    render(<AppPage />)
    await act(async () => { fireEvent.click(addButtons()[0]) })
    expect(m.logAction).toHaveBeenCalledWith(expect.objectContaining({ action: 'add', bookId: 'A1', rowUid: 'unew', rowNo: 7 }))
  })

  it('hasil "pending" (offline) → toast peringatan, bukan sukses', async () => {
    m.addRow = vi.fn().mockResolvedValue({ result: 'pending', rowUid: 'unew', no: 7 })
    render(<AppPage />)
    await act(async () => { fireEvent.click(addButtons()[0]) })
    expect(m.showToast).toHaveBeenCalledWith(expect.objectContaining({ variant: 'warning' }))
  })

  it('tombol "Sub-nomor" membuka dialog; kirim memanggil addSubRow(nomor induk) + audit', async () => {
    render(<AppPage />)
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: /Sub-nomor/ })) })
    const dlg = screen.getByRole('dialog')
    fireEvent.change(within(dlg).getByLabelText('Nomor baris'), { target: { value: '3' } })
    expect(within(dlg).getByText('3a')).toBeTruthy()
    await act(async () => { fireEvent.click(within(dlg).getByRole('button', { name: 'Tambah' })) })
    expect(m.addSubRow).toHaveBeenCalledWith(3)
    expect(m.logAction).toHaveBeenCalledWith(expect.objectContaining({ action: 'add', rowUid: 'ux' }))
  })

  it('buku terkunci: tombol Sub-nomor ikut nonaktif', () => {
    m.globalLocked = true
    render(<AppPage />)
    expect((screen.getByRole('button', { name: /Sub-nomor/ }) as HTMLButtonElement).disabled).toBe(true)
  })
})

// ── Fase 8 (WP-A2 / D2): "+ Tambah baris" dinonaktifkan saat buku A.1–A.4 terkunci global ──
describe('AppPage — Fase 8: tambah baris saat buku terkunci (WP-A2)', () => {
  const firstRowBtn = () => screen.getByRole('button', { name: /Tambah Baris Pertama/ }) as HTMLButtonElement

  it('A.1 terkunci global (tabel): bar tambah nonaktif + petunjuk, klik tidak memanggil addRow', async () => {
    m.globalLocked = true
    render(<AppPage />)
    expect(addButtons()).toHaveLength(1)                                   // tetap SATU kontrol (tata letak tidak berubah)
    const btn = addButtons()[0] as HTMLButtonElement
    expect(btn.disabled).toBe(true)
    expect(btn.getAttribute('title')).toBe('Buka kunci untuk menambah baris')
    await act(async () => { fireEvent.click(btn) })
    expect(m.addRow).not.toHaveBeenCalled()
    expect(m.showToast).not.toHaveBeenCalledWith(expect.objectContaining({ message: 'Baris baru ditambahkan' }))
  })

  it('A.1 terkunci global (kartu): bar tambah solo juga nonaktif', async () => {
    m.globalLocked = true
    render(<AppPage />)
    fireEvent.click(screen.getByRole('button', { name: 'Tampilan Kartu' }))
    expect(addButtons()).toHaveLength(1)
    const btn = addButtons()[0] as HTMLButtonElement
    expect(btn.disabled).toBe(true)
    await act(async () => { fireEvent.click(btn) })
    expect(m.addRow).not.toHaveBeenCalled()
  })

  it('A.1 terkunci global tanpa baris: "Tambah Baris Pertama" nonaktif', async () => {
    m.globalLocked = true
    m.rows = []
    render(<AppPage />)
    expect(firstRowBtn().disabled).toBe(true)
    expect(firstRowBtn().getAttribute('title')).toBe('Buka kunci untuk menambah baris')
    await act(async () => { fireEvent.click(firstRowBtn()) })
    expect(m.addRow).not.toHaveBeenCalled()
  })

  it('tidak terkunci: bar tambah dan "Tambah Baris Pertama" tetap aktif, addRow terpanggil', async () => {
    const { unmount } = render(<AppPage />)
    expect((addButtons()[0] as HTMLButtonElement).disabled).toBe(false)
    await act(async () => { fireEvent.click(addButtons()[0]) })
    expect(m.addRow).toHaveBeenCalledTimes(1)
    unmount()
    m.rows = []
    render(<AppPage />)
    expect(firstRowBtn().disabled).toBe(false)
  })

  it('A.5/A.6 tidak punya kunci global → tetap aktif walau status kunci global menyala', async () => {
    m.globalLocked = true
    m.bookIdx = 4
    m.rows = [{ _id: '0', no: 1, nomor: '001', tanggal: '2026-03-01', dari: 'Camat', uraian: 'Undangan', ket: '' }]
    render(<AppPage />)
    expect((addButtons()[0] as HTMLButtonElement).disabled).toBe(false)
    await act(async () => { fireEvent.click(addButtons()[0]) })
    expect(m.addRow).toHaveBeenCalledTimes(1)
  })

  it('kunci per-BARIS (bukan global) tidak menonaktifkan tambah baris', () => {
    m.lockedRows = new Set(['A1__u1', 'A1__u3'])
    render(<AppPage />)
    expect((addButtons()[0] as HTMLButtonElement).disabled).toBe(false)
  })

  it('kunci/buka kunci mengubah status langsung (tanpa muat ulang) dan penambahan berfungsi lagi setelah dibuka', async () => {
    m.globalLocked = true
    const { rerender } = render(<AppPage />)
    expect((addButtons()[0] as HTMLButtonElement).disabled).toBe(true)
    m.globalLocked = false                                                 // buka dengan PIN
    rerender(<AppPage />)
    expect((addButtons()[0] as HTMLButtonElement).disabled).toBe(false)
    await act(async () => { fireEvent.click(addButtons()[0]) })
    expect(m.addRow).toHaveBeenCalledTimes(1)
    m.globalLocked = true                                                  // kunci lagi
    rerender(<AppPage />)
    expect((addButtons()[0] as HTMLButtonElement).disabled).toBe(true)
  })

  it('terkunci + pencarian aktif: bar tambah tetap tersembunyi (perilaku Fase 4 tidak berubah)', () => {
    m.globalLocked = true
    render(<AppPage />)
    fireEvent.change(screen.getByLabelText('Cari di buku ini'), { target: { value: 'APBDes' } })
    expect(addButtons()).toHaveLength(0)
  })
})
