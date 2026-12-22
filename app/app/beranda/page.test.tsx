// Tes halaman Beranda (Fase 6 — G3): sapaan per jam + tanggal, kartu Total/Terkunci, grafik semua
// buku, 6 ubin, aktivitas terbaru, keadaan memuat/kosong/galat. Hook data di-mock; yang diuji adalah
// perakitan halaman. TANPA tombol aksi cepat dan TANPA "progres kelengkapan" (K2/B4).
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { render, screen, fireEvent, cleanup, within } from '@testing-library/react'
import { BOOKS } from '@/constants/books'

const m = vi.hoisted(() => ({
  year: '2026',
  status: 'ready' as 'loading' | 'ready' | 'error',
  counts: null as Record<string, number> | null,
  tableData: null as unknown,
  globalLocked: false,
  locked: new Set<string>(),
  activity: { status: 'ready' as 'loading' | 'ready' | 'error', items: [] as unknown[] },
  user: { displayName: 'Siti Aminah', email: 'siti@desa.id' } as { displayName?: string | null; email?: string | null } | null,
  push: undefined as unknown as (p: string) => void,
  setActiveBook: undefined as unknown as (b: unknown) => void,
}))

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: (p: string) => m.push(p) }) }))
vi.mock('@/contexts/AppContext', () => ({
  // sengaja TANPA showToast: Beranda tidak boleh memunculkan toast (gagal muat → keadaan kosong)
  useApp: () => ({ activeYear: m.year, setActiveBook: (b: unknown) => m.setActiveBook(b) }),
}))
vi.mock('@/hooks/useAuth', () => ({ useAuth: () => ({ user: m.user }) }))
vi.mock('@/hooks/useLock', () => ({
  useLock: () => ({
    isGlobalLocked: m.globalLocked,
    isRowLocked: (bookId: string, rowUid?: string) => !!rowUid && m.locked.has(`${bookId}__${rowUid}`),
  }),
}))
vi.mock('@/hooks/useOverview', () => ({
  useOverview: () => ({ year: m.year, status: m.status, bookCounts: m.counts, tableData: m.tableData }),
}))
vi.mock('@/hooks/useRecentActivity', () => ({ useRecentActivity: () => m.activity }))

import BerandaPage from '@/app/app/beranda/page'
import { writeDesaProfile } from '@/lib/desaProfile'

const COUNTS = { A1: 4, A2: 3, A3: 0, A4: 2, A5: 5, A6: 1 }
const RAW_TABLE = {
  A1: [
    { no: 1, tglDitetapkan: '2026-01-10' }, { no: 2, tglDitetapkan: '15/01/2026' },
    { no: 3, tglDitetapkan: '2026-03-02' }, { no: 4, tglDitetapkan: 'belum ada' },
  ],
  A2: [{ no: 1, tglDitetapkan: '2025-12-30' }, { no: 2, tglDitetapkan: '2026-03-20' }, { no: 3, tglDitetapkan: '2026-10-01' }],
  A4: [{ no: 1, tglDitetapkan: '2026-10-05' }, { no: 2, tglDitetapkan: '2026-10-09' }],
  A5: [{ no: 1, tanggal: '05-11-2026' }, { no: 2, tanggal: '2026-02-02' }, { no: 3, tanggal: '2026-02-03' }, { no: 4, tanggal: '2026-02-04' }, { no: 5, tanggal: '2026-02-05' }],
  A6: [{ no: 1, tanggal: '2026-12-31' }],
}

// Kunci baris berbasis rowUid: tiap baris diberi rowUid "u{posisi}" (A1__u0 = baris pertama A.1).
const TABLE = Object.fromEntries(
  Object.entries(RAW_TABLE).map(([id, rows]) => [id, rows.map((r, i) => ({ ...r, rowUid: `u${i}` }))]),
)

function setNow(h = 9, min = 5) { vi.setSystemTime(new Date(2026, 9, 31, h, min)) }

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  setNow()
  window.localStorage.clear()
  writeDesaProfile({ desa: '', kecamatan: '', kabupaten: '' })
  m.year = '2026'; m.status = 'ready'; m.counts = { ...COUNTS }; m.tableData = TABLE
  m.globalLocked = false; m.locked = new Set(); m.activity = { status: 'ready', items: [] }
  m.user = { displayName: 'Siti Aminah', email: 'siti@desa.id' }
  m.push = vi.fn(); m.setActiveBook = vi.fn()
})
afterEach(() => { cleanup(); vi.useRealTimers() })

describe('Beranda — sapaan', () => {
  it('sapaan pagi + tanggal panjang + nama pengguna + "Desa X · Tahun Anggaran"', () => {
    writeDesaProfile({ desa: 'Sukamaju', kecamatan: 'Ciawi', kabupaten: 'Bogor' })
    render(<BerandaPage />)
    const hero = screen.getByRole('region', { name: 'Sapaan' })
    expect(within(hero).getByText('Selamat pagi,')).toBeTruthy()
    expect(within(hero).getByRole('heading', { level: 1 }).textContent).toBe('Siti Aminah')
    expect(hero.textContent).toMatch(/Sabtu, 31 Oktober 2026/)
    expect(hero.textContent).toContain('Desa Sukamaju · Tahun Anggaran 2026')
  })

  it.each([
    [10, 'Selamat pagi,'], [11, 'Selamat siang,'], [14, 'Selamat siang,'],
    [15, 'Selamat sore,'], [17, 'Selamat sore,'], [18, 'Selamat malam,'], [23, 'Selamat malam,'],
  ])('jam %i → %s', (hour, text) => {
    setNow(hour, 30)
    render(<BerandaPage />)
    expect(screen.getByText(text)).toBeTruthy()
  })

  it('profil desa kosong: tanpa nama desa, hanya "Tahun Anggaran" (tanpa nama hardcode)', () => {
    const { container } = render(<BerandaPage />)
    const hero = screen.getByRole('region', { name: 'Sapaan' })
    expect(hero.textContent).toContain('Tahun Anggaran 2026')
    expect(hero.textContent).not.toMatch(/Desa /)
    expect(container.textContent).not.toMatch(/Karang Sengon|Klabang|Bondowoso/)
  })

  it('tanpa displayName: memakai bagian depan email, lalu "Pengguna"', () => {
    m.user = { displayName: null, email: 'budi@desa.id' }
    const { unmount } = render(<BerandaPage />)
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('budi')
    unmount()
    m.user = null
    render(<BerandaPage />)
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Pengguna')
  })

  it('tahun anggaran mengikuti tahun aktif', () => {
    m.year = '2025'
    render(<BerandaPage />)
    expect(screen.getByRole('region', { name: 'Sapaan' }).textContent).toContain('Tahun Anggaran 2025')
  })
})

describe('Beranda — kartu Total entri & Terkunci', () => {
  const card = (label: string) => screen.getByText(label).closest('.rg-cd') as HTMLElement

  it('Total entri = jumlah semua buku', () => {
    render(<BerandaPage />)
    expect(within(card('Total entri')).getByText('15')).toBeTruthy()
    expect(card('Total entri').textContent).toContain('di 6 buku register')
  })

  it('Terkunci = kunci per-baris (indeks 0..n-1)', () => {
    m.locked = new Set(['A1__u0', 'A5__u2', 'A1__u99'])
    render(<BerandaPage />)
    expect(within(card('Terkunci')).getByText('2')).toBeTruthy()
  })

  it('kunci buku aktif: seluruh baris A.1–A.4 + kunci per-baris A.5', () => {
    m.globalLocked = true
    m.locked = new Set(['A5__u1'])
    render(<BerandaPage />)
    expect(within(card('Terkunci')).getByText('10')).toBeTruthy()   // 4+3+0+2 + 1
  })

  it('memuat: "–" (bukan 0)', () => {
    m.status = 'loading'; m.counts = null; m.tableData = null
    render(<BerandaPage />)
    expect(within(card('Total entri')).getByText('–')).toBeTruthy()
    expect(within(card('Terkunci')).getByText('–')).toBeTruthy()
  })
})

describe('Beranda — grafik semua buku', () => {
  const chart = () => screen.getByRole('img', { name: /Grafik jumlah entri per bulan · semua buku/ })

  it('menjumlahkan semua buku per bulan (Jan–Des) dan menampilkan total di chip', () => {
    const { container } = render(<BerandaPage />)
    const label = chart().getAttribute('aria-label')!
    expect(label).toContain('Jan 2, Feb 4, Mar 2, Apr 0')
    expect(label).toContain('Okt 3, Nov 1, Des 1')
    expect(screen.getByText('Jumlah entri per bulan · semua buku')).toBeTruthy()
    expect(screen.getByText('Tahun 2026 · dihitung dari kolom tanggal tiap buku')).toBeTruthy()
    expect(container.querySelectorAll('.rg-bar')).toHaveLength(12)
    expect(container.querySelector('.rg-hch .rg-cc')!.textContent).toBe('13 entri')
  })

  it('bulan berjalan (Okt) bertanda emas HANYA bila tahun yang dilihat = tahun sekarang', () => {
    const { container, rerender } = render(<BerandaPage />)
    const cur = container.querySelectorAll('.rg-bar.cur')
    expect(cur).toHaveLength(1)
    expect(cur[0].textContent).toContain('Okt')
    m.year = '2025'
    rerender(<BerandaPage />)
    expect(container.querySelectorAll('.rg-bar.cur')).toHaveLength(0)
  })

  it('melaporkan terpisah: tanpa tanggal terbaca dan di luar tahun anggaran', () => {
    render(<BerandaPage />)
    expect(screen.getByText('1 entri tanpa tanggal terbaca · 1 entri bertanggal di luar tahun 2026')).toBeTruthy()
  })

  it('tanpa catatan bila semua tanggal terbaca dan di tahun yang sama', () => {
    m.tableData = { A1: [{ no: 1, tglDitetapkan: '2026-01-10' }] }
    render(<BerandaPage />)
    expect(screen.queryByText(/tanpa tanggal terbaca|di luar tahun/)).toBeNull()
  })

  it('memuat: kerangka grafik, tanpa gambar grafik', () => {
    m.status = 'loading'; m.counts = null; m.tableData = null
    render(<BerandaPage />)
    expect(screen.getByRole('status', { name: 'Memuat grafik' })).toBeTruthy()
    expect(screen.queryByRole('img', { name: /Grafik/ })).toBeNull()
  })

  it('galat: peringatan jelas tanpa toast, grafik disembunyikan, kartu "–"', () => {
    m.status = 'error'; m.counts = null; m.tableData = null
    render(<BerandaPage />)
    expect(screen.getByRole('alert').textContent).toMatch(/Gagal memuat ringkasan data/)
    expect(screen.queryByRole('img', { name: /Grafik/ })).toBeNull()
    expect(screen.queryByRole('status', { name: 'Memuat grafik' })).toBeNull()
  })

  it('tahun tanpa data: grafik nol, tanpa galat', () => {
    m.counts = { A1: 0, A2: 0, A3: 0, A4: 0, A5: 0, A6: 0 }; m.tableData = null
    render(<BerandaPage />)
    expect(chart().getAttribute('aria-label')).toContain('Jan 0')
  })
})

describe('Beranda — 6 ubin buku', () => {
  it('6 ubin: kode, nama singkat, jumlah entri; A.3 = Permakades', () => {
    render(<BerandaPage />)
    for (const b of BOOKS) {
      const tile = screen.getByRole('button', { name: new RegExp(`^${b.kode} ${b.judul}`) })
      expect(tile.textContent).toContain(b.kode)
      expect(tile.textContent).toContain(b.shortName!)
    }
    expect(screen.getByRole('button', { name: 'A.1 Buku Peraturan Desa, 4 entri' })).toBeTruthy()
    expect(screen.getByText('Permakades')).toBeTruthy()
  })

  it('jumlah terkunci tampil bila > 0 (nama ikut menyebut), disembunyikan bila 0', () => {
    m.locked = new Set(['A1__u0', 'A1__u1'])
    render(<BerandaPage />)
    expect(screen.getByRole('button', { name: 'A.1 Buku Peraturan Desa, 4 entri, 2 terkunci' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'A.2 Buku Peraturan Kepala Desa, 3 entri' }).textContent).not.toMatch(/terkunci/)
  })

  it('mengetuk ubin: setActiveBook(buku itu) lalu ke /app', () => {
    render(<BerandaPage />)
    fireEvent.click(screen.getByRole('button', { name: /^A\.4 / }))
    expect(m.setActiveBook).toHaveBeenCalledWith(BOOKS[3])
    expect(m.push).toHaveBeenCalledWith('/app')
  })

  it('memuat: jumlah "–" pada ubin', () => {
    m.status = 'loading'; m.counts = null; m.tableData = null
    render(<BerandaPage />)
    const tile = screen.getByRole('button', { name: 'A.1 Buku Peraturan Desa' })
    expect(tile.textContent).toContain('–')
  })

  it('TANPA tombol aksi cepat dan TANPA "progres kelengkapan"/"Data lengkap"/"Belum lengkap"', () => {
    const { container } = render(<BerandaPage />)
    expect(screen.getAllByRole('button')).toHaveLength(6)   // hanya 6 ubin
    expect(container.textContent).not.toMatch(/progres|kelengkapan|Data lengkap|Belum lengkap|Tambah baris/i)
    expect(container.querySelector('.rg-pr, progress, [role="progressbar"]')).toBeNull()
  })
})

describe('Beranda — aktivitas terbaru', () => {
  const act = (id: string, ageMin: number, over: Record<string, unknown> = {}) => ({
    id, ts: Date.now() - ageMin * 60_000, user: 'Budi', bookId: 'A2', colLabel: 'TENTANG', action: 'edit', ...over,
  })

  it('menampilkan butir: "{pengguna} mengubah {kolom}" + buku · waktu relatif', () => {
    m.activity = { status: 'ready', items: [act('a', 5), act('b', 180, { user: 'Siti', bookId: 'A5', colLabel: 'URAIAN' })] }
    render(<BerandaPage />)
    const list = screen.getByRole('list', { name: 'Aktivitas terbaru' })
    const items = within(list).getAllByRole('listitem')
    expect(items).toHaveLength(2)
    expect(items[0].textContent).toBe('Budi mengubah TENTANGA.2 Perkades · 5 mnt lalu')
    expect(items[1].textContent).toContain('Siti mengubah URAIAN')
    expect(items[1].textContent).toContain('A.5')
    expect(items[1].textContent).toContain('3 jam lalu')
  })

  it('label kolom kosong → "data"; buku tak dikenal → kode mentah', () => {
    m.activity = { status: 'ready', items: [act('a', 1, { colLabel: '', bookId: 'Z9' })] }
    render(<BerandaPage />)
    expect(screen.getByRole('listitem').textContent).toBe('Budi mengubah dataZ9 · 1 mnt lalu')
  })

  it('kosong ATAU gagal → keadaan kosong tanpa toast', () => {
    m.activity = { status: 'ready', items: [] }
    const { unmount } = render(<BerandaPage />)
    expect(screen.getByText('Belum ada aktivitas tercatat.')).toBeTruthy()
    unmount()
    m.activity = { status: 'error', items: [] }
    render(<BerandaPage />)
    expect(screen.getByText('Belum ada aktivitas tercatat.')).toBeTruthy()
  })

  it('memuat: kerangka', () => {
    m.activity = { status: 'loading', items: [] }
    render(<BerandaPage />)
    expect(screen.getByRole('status', { name: 'Memuat aktivitas terbaru' })).toBeTruthy()
    expect(screen.queryByText('Belum ada aktivitas tercatat.')).toBeNull()
  })
})
