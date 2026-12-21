// Tes Sidebar (Fase 3): kisi buku + jumlah entri, K7 (Cetak/Export dari halaman lain),
// ciut/lebarkan, Escape menutup laci HP, item Beranda (Fase 6), nama desa dari profil tersimpan.
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { render, screen, fireEvent, cleanup, within } from '@testing-library/react'
import { BOOKS } from '@/constants/books'

const push = vi.fn()
const replace = vi.fn()
let pathname = '/app'
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push, replace }),
  usePathname: () => pathname,
}))

const setActiveBook = vi.fn()
const setActiveYear = vi.fn()
const setSidebarCollapsed = vi.fn()
const requestDialog = vi.fn()
let collapsed = false
vi.mock('@/contexts/AppContext', () => ({
  useApp: () => ({
    activeBook: BOOKS[0], setActiveBook,
    activeYear: '2026', setActiveYear,
    sidebarCollapsed: collapsed, setSidebarCollapsed,
    requestDialog,
  }),
}))

const logout = vi.fn().mockResolvedValue(undefined)
vi.mock('@/hooks/useAuth', () => ({
  useAuth: () => ({ user: { displayName: 'Siti Aminah', email: 'siti@desa.id' }, logout }),
}))
vi.mock('@/hooks/useSettings', () => ({ APP_VERSION: '2.0.0' }))

import { Sidebar } from '@/components/layout/Sidebar'
import { writeDesaProfile } from '@/lib/desaProfile'

function mockMedia(drawer: boolean) {
  window.matchMedia = ((q: string) => ({
    matches: drawer && q.includes('max-width: 899px'),
    media: q,
    addEventListener: () => {}, removeEventListener: () => {},
    addListener: () => {}, removeListener: () => {},
    dispatchEvent: () => false, onchange: null,
  })) as unknown as typeof window.matchMedia
}

const COUNTS = { A1: 6, A2: 2, A3: 0, A4: 2, A5: 3, A6: 2 }

beforeEach(() => {
  window.localStorage.clear()
  writeDesaProfile({ desa: '', kecamatan: '', kabupaten: '' })
  pathname = '/app'
  collapsed = false
  mockMedia(false)
  vi.clearAllMocks()
})
afterEach(() => cleanup())

describe('Sidebar — isi', () => {
  it('kisi 6 buku dengan nama singkat, kode, dan jumlah entri', () => {
    render(<Sidebar open={false} onClose={() => {}} bookCounts={COUNTS} />)
    const nav = screen.getByRole('navigation', { name: /buku register/i })
    for (const b of BOOKS) {
      const btn = within(nav).getByRole('button', { name: new RegExp(`^${b.kode} ${b.judul}`) })
      expect(btn.textContent).toContain(b.shortName)
      expect(btn.textContent).toContain(b.kode)
    }
    expect(screen.getByRole('button', { name: 'A.1 Buku Peraturan Desa, 6 entri' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'A.3 Buku Peraturan Bersama Kepala Desa, 0 entri' })).toBeTruthy()
  })

  it('jumlah belum dimuat → "–" (bukan angka bohong)', () => {
    render(<Sidebar open={false} onClose={() => {}} bookCounts={null} />)
    expect(screen.getByRole('button', { name: 'A.1 Buku Peraturan Desa' }).textContent).toContain('–')
  })

  it('A.3 memakai nama singkat Permakades', () => {
    render(<Sidebar open={false} onClose={() => {}} bookCounts={COUNTS} />)
    expect(screen.getByText('Permakades')).toBeTruthy()
  })

  // Fase 6: tes lama "TIDAK ada item Beranda" menguji perilaku yang diminta fase ini — diganti.
  it('ada item Beranda (Fase 6) dan TIDAK membawa "Anotasi & layar demo"', () => {
    render(<Sidebar open={false} onClose={() => {}} bookCounts={COUNTS} />)
    expect(screen.getByRole('button', { name: 'Beranda' })).toBeTruthy()
    expect(screen.queryByText(/anotasi/i)).toBeNull()
  })

  it('buku aktif bertanda aria-current; di Pengaturan yang aktif Pengaturan', () => {
    const { rerender } = render(<Sidebar open={false} onClose={() => {}} bookCounts={COUNTS} />)
    expect(screen.getByRole('button', { name: /^A\.1 / }).getAttribute('aria-current')).toBe('page')
    pathname = '/app/settings'
    rerender(<Sidebar open={false} onClose={() => {}} bookCounts={COUNTS} />)
    expect(screen.getByRole('button', { name: /^A\.1 / }).getAttribute('aria-current')).toBeNull()
    expect(screen.getByRole('button', { name: 'Pengaturan' }).getAttribute('aria-current')).toBe('page')
  })

  it('K9: tanpa profil tersimpan tampil netral (tidak ada nama desa hardcode)', () => {
    render(<Sidebar open={false} onClose={() => {}} bookCounts={COUNTS} />)
    expect(screen.getByText('Info desa')).toBeTruthy()
    expect(screen.queryByText(/Karang Sengon|Klabang|Bondowoso/)).toBeNull()
  })

  it('K9: nama desa, kecamatan, kabupaten dari profil tersimpan', () => {
    writeDesaProfile({ desa: 'Sukamaju', kecamatan: 'Ciawi', kabupaten: 'Bogor' })
    render(<Sidebar open={false} onClose={() => {}} bookCounts={COUNTS} />)
    expect(screen.getByText('Desa Sukamaju')).toBeTruthy()
    expect(screen.getByText('Kec. Ciawi · Kab. Bogor')).toBeTruthy()
  })

  it('pemilih TA mengganti tahun aktif', () => {
    render(<Sidebar open={false} onClose={() => {}} bookCounts={COUNTS} />)
    const [select] = screen.getAllByLabelText('Tahun anggaran')
    fireEvent.change(select, { target: { value: '2025' } })
    expect(setActiveYear).toHaveBeenCalledWith('2025')
  })
})

describe('Sidebar — navigasi', () => {
  it('memilih buku di /app: setActiveBook, tanpa pindah halaman, laci menutup', () => {
    const onClose = vi.fn()
    render(<Sidebar open onClose={onClose} bookCounts={COUNTS} />)
    fireEvent.click(screen.getByRole('button', { name: /^A\.4 / }))
    expect(setActiveBook).toHaveBeenCalledWith(BOOKS[3])
    expect(push).not.toHaveBeenCalled()
    expect(onClose).toHaveBeenCalled()
  })

  it('memilih buku dari Pengaturan: pindah ke /app', () => {
    pathname = '/app/settings'
    render(<Sidebar open={false} onClose={() => {}} bookCounts={COUNTS} />)
    fireEvent.click(screen.getByRole('button', { name: /^A\.2 / }))
    expect(push).toHaveBeenCalledWith('/app')
  })

  it('Pengaturan → /app/settings', () => {
    render(<Sidebar open={false} onClose={() => {}} bookCounts={COUNTS} />)
    fireEvent.click(screen.getByRole('button', { name: 'Pengaturan' }))
    expect(push).toHaveBeenCalledWith('/app/settings')
  })

  it('Keluar memanggil logout lalu kembali ke /login', async () => {
    render(<Sidebar open={false} onClose={() => {}} bookCounts={COUNTS} />)
    fireEvent.click(screen.getByRole('button', { name: 'Keluar' }))
    await vi.waitFor(() => expect(replace).toHaveBeenCalledWith('/login'))
    expect(logout).toHaveBeenCalled()
  })
})

describe('Sidebar — Cetak & Export (K7)', () => {
  it('di /app: kirim custom event lama, tanpa berpindah halaman', () => {
    const seen: string[] = []
    const onPrint = () => seen.push('print')
    const onExport = () => seen.push('export')
    window.addEventListener('buregdes:openPrint', onPrint)
    window.addEventListener('buregdes:openExport', onExport)

    render(<Sidebar open={false} onClose={() => {}} bookCounts={COUNTS} />)
    fireEvent.click(screen.getByRole('button', { name: 'Cetak buku aktif' }))
    fireEvent.click(screen.getByRole('button', { name: 'Export dan backup data' }))

    window.removeEventListener('buregdes:openPrint', onPrint)
    window.removeEventListener('buregdes:openExport', onExport)
    expect(seen).toEqual(['print', 'export'])
    expect(push).not.toHaveBeenCalled()
    expect(requestDialog).not.toHaveBeenCalled()
  })

  it('dari /app/settings: titip permintaan di AppContext lalu pindah ke /app', () => {
    pathname = '/app/settings'
    const seen = vi.fn()
    window.addEventListener('buregdes:openPrint', seen)
    render(<Sidebar open={false} onClose={() => {}} bookCounts={COUNTS} />)

    fireEvent.click(screen.getByRole('button', { name: 'Cetak buku aktif' }))
    expect(requestDialog).toHaveBeenLastCalledWith('print')
    expect(push).toHaveBeenLastCalledWith('/app')

    fireEvent.click(screen.getByRole('button', { name: 'Export dan backup data' }))
    expect(requestDialog).toHaveBeenLastCalledWith('export')
    expect(push).toHaveBeenCalledTimes(2)

    window.removeEventListener('buregdes:openPrint', seen)
    expect(seen).not.toHaveBeenCalled()
  })
})

describe('Sidebar — ciut/lebarkan dan laci HP', () => {
  it('tombol « mengubah status ciut lewat AppContext (brSidebar)', () => {
    render(<Sidebar open={false} onClose={() => {}} bookCounts={COUNTS} />)
    fireEvent.click(screen.getByRole('button', { name: 'Ciutkan sidebar' }))
    expect(setSidebarCollapsed).toHaveBeenCalledWith(true)
  })

  it('saat diciutkan tombolnya menjadi "Lebarkan sidebar" dan kelas rel ikon dipasang', () => {
    collapsed = true
    const { container } = render(<Sidebar open={false} onClose={() => {}} bookCounts={COUNTS} />)
    const btn = screen.getByRole('button', { name: 'Lebarkan sidebar' })
    expect(btn.getAttribute('aria-expanded')).toBe('false')
    expect(container.querySelector('aside')!.className).toContain(' c')
    fireEvent.click(btn)
    expect(setSidebarCollapsed).toHaveBeenCalledWith(false)
  })

  it('<900px: Escape menutup laci terbuka; kunci scroll body hanya saat terbuka', () => {
    mockMedia(true)
    const onClose = vi.fn()
    const { rerender } = render(<Sidebar open={false} onClose={onClose} bookCounts={COUNTS} />)
    expect(document.body.style.overflow).toBe('')
    fireEvent.keyDown(window, { key: 'Escape' })
    expect(onClose).not.toHaveBeenCalled()

    rerender(<Sidebar open onClose={onClose} bookCounts={COUNTS} />)
    expect(document.body.style.overflow).toBe('hidden')
    fireEvent.keyDown(window, { key: 'Escape' })
    expect(onClose).toHaveBeenCalledTimes(1)

    rerender(<Sidebar open={false} onClose={onClose} bookCounts={COUNTS} />)
    expect(document.body.style.overflow).toBe('')
  })

  it('<900px laci tertutup tidak bisa difokus (inert); klik latar menutup', () => {
    mockMedia(true)
    const onClose = vi.fn()
    const { container, rerender } = render(<Sidebar open={false} onClose={onClose} bookCounts={COUNTS} />)
    expect(container.querySelector('aside')!.hasAttribute('inert')).toBe(true)
    rerender(<Sidebar open onClose={onClose} bookCounts={COUNTS} />)
    expect(container.querySelector('aside')!.hasAttribute('inert')).toBe(false)
    fireEvent.click(container.querySelector('.rg-backdrop')!)
    expect(onClose).toHaveBeenCalled()
  })

  it('≥900px: sidebar permanen — tidak inert, scroll body tidak dikunci walau open=true', () => {
    mockMedia(false)
    const { container } = render(<Sidebar open onClose={() => {}} bookCounts={COUNTS} />)
    expect(container.querySelector('aside')!.hasAttribute('inert')).toBe(false)
    expect(document.body.style.overflow).toBe('')
  })
})

describe('Sidebar — Beranda (Fase 6)', () => {
  it('item Beranda berada di atas kisi buku (dalam navigasi yang sama)', () => {
    render(<Sidebar open={false} onClose={() => {}} bookCounts={COUNTS} />)
    const nav = screen.getByRole('navigation', { name: /buku register/i })
    const home = within(nav).getByRole('button', { name: 'Beranda' })
    const firstBook = within(nav).getByRole('button', { name: /^A\.1 / })
    expect(home.compareDocumentPosition(firstBook) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })

  it('klik Beranda → /app/beranda dan laci menutup', () => {
    const onClose = vi.fn()
    render(<Sidebar open onClose={onClose} bookCounts={COUNTS} />)
    fireEvent.click(screen.getByRole('button', { name: 'Beranda' }))
    expect(push).toHaveBeenCalledWith('/app/beranda')
    expect(onClose).toHaveBeenCalled()
  })

  it('di /app/beranda: hanya Beranda bertanda aktif (bukan buku, bukan Pengaturan)', () => {
    pathname = '/app/beranda'
    render(<Sidebar open={false} onClose={() => {}} bookCounts={COUNTS} />)
    expect(screen.getByRole('button', { name: 'Beranda' }).getAttribute('aria-current')).toBe('page')
    expect(screen.getByRole('button', { name: /^A\.1 / }).getAttribute('aria-current')).toBeNull()
    expect(screen.getByRole('button', { name: 'Pengaturan' }).getAttribute('aria-current')).toBeNull()
  })

  it('di /app dan /app/settings: Beranda TIDAK aktif', () => {
    const { rerender } = render(<Sidebar open={false} onClose={() => {}} bookCounts={COUNTS} />)
    expect(screen.getByRole('button', { name: 'Beranda' }).getAttribute('aria-current')).toBeNull()
    pathname = '/app/settings'
    rerender(<Sidebar open={false} onClose={() => {}} bookCounts={COUNTS} />)
    expect(screen.getByRole('button', { name: 'Beranda' }).getAttribute('aria-current')).toBeNull()
  })

  it('memilih buku dari Beranda: setActiveBook lalu pindah ke /app', () => {
    pathname = '/app/beranda'
    render(<Sidebar open={false} onClose={() => {}} bookCounts={COUNTS} />)
    fireEvent.click(screen.getByRole('button', { name: /^A\.3 / }))
    expect(setActiveBook).toHaveBeenCalledWith(BOOKS[2])
    expect(push).toHaveBeenCalledWith('/app')
  })

  it('K7 dari Beranda: Cetak/Export menitip permintaan di AppContext lalu pindah ke /app', () => {
    pathname = '/app/beranda'
    const seen = vi.fn()
    window.addEventListener('buregdes:openPrint', seen)
    render(<Sidebar open={false} onClose={() => {}} bookCounts={COUNTS} />)
    fireEvent.click(screen.getByRole('button', { name: 'Cetak buku aktif' }))
    expect(requestDialog).toHaveBeenLastCalledWith('print')
    expect(push).toHaveBeenLastCalledWith('/app')
    fireEvent.click(screen.getByRole('button', { name: 'Export dan backup data' }))
    expect(requestDialog).toHaveBeenLastCalledWith('export')
    window.removeEventListener('buregdes:openPrint', seen)
    expect(seen).not.toHaveBeenCalled()
  })
})
