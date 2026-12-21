// Tes Header/Topbar (Fase 3; disesuaikan Fase 4): breadcrumb tanpa nama desa hardcode,
// Offline, presence. Fase 4: pencarian dan chip "TA" pindah ke halaman buku → Topbar
// TIDAK lagi memuat tombol/baris cari maupun chip TA (kasus pencarian lama diganti).
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { render, screen, fireEvent, cleanup } from '@testing-library/react'
import { BOOKS } from '@/constants/books'

let pathname = '/app'
vi.mock('next/navigation', () => ({ usePathname: () => pathname }))

const setSearchQuery = vi.fn()
let ctx = {
  isOnline: true, searchQuery: '', filteredCount: 0, totalCount: 0,
}
vi.mock('@/contexts/AppContext', () => ({
  useApp: () => ({
    activeBook: BOOKS[0], activeYear: '2026', setSearchQuery, ...ctx,
  }),
}))

let online: { uid: string; name: string; online: boolean; lastSeen: number | null }[] = []
vi.mock('@/hooks/usePresence', () => ({
  usePresence: () => ({ onlineUsers: online, myUid: 'u1', count: online.length }),
}))

import { Header } from '@/components/layout/Header'
import { writeDesaProfile } from '@/lib/desaProfile'

beforeEach(() => {
  window.localStorage.clear()
  writeDesaProfile({ desa: '', kecamatan: '', kabupaten: '' })
  pathname = '/app'
  ctx = { isOnline: true, searchQuery: '', filteredCount: 0, totalCount: 0 }
  online = []
  vi.clearAllMocks()
})
afterEach(() => cleanup())

describe('Header — breadcrumb & indikator', () => {
  it('tanpa profil tersimpan: tidak ada segmen desa dan tidak ada nama hardcode', () => {
    const { container } = render(<Header onMenuClick={() => {}} />)
    expect(container.textContent).not.toMatch(/Karang Sengon|Klabang|Bondowoso/)
    expect(container.querySelector('.rg-crumb-desa')).toBeNull()
    expect(screen.getByText('A.1 · Perdes')).toBeTruthy()
    // Fase 4: TA tampil di header halaman buku, bukan lagi di Topbar
    expect(screen.queryByText(/^TA /)).toBeNull()
  })

  it('dengan profil tersimpan: "Desa X" muncul di breadcrumb', () => {
    writeDesaProfile({ desa: 'Sukamaju', kecamatan: '', kabupaten: '' })
    render(<Header onMenuClick={() => {}} />)
    expect(screen.getByText('Desa Sukamaju')).toBeTruthy()
  })

  it('Pengaturan: judul halaman, tanpa chip TA dan tanpa tombol cari', () => {
    pathname = '/app/settings'
    render(<Header onMenuClick={() => {}} />)
    expect(screen.getByText('Pengaturan')).toBeTruthy()
    expect(screen.queryByText(/^TA /)).toBeNull()
    expect(screen.queryByRole('button', { name: 'Cari data' })).toBeNull()
  })

  it('hamburger memanggil onMenuClick', () => {
    const onMenu = vi.fn()
    render(<Header onMenuClick={onMenu} />)
    fireEvent.click(screen.getByRole('button', { name: 'Buka menu' }))
    expect(onMenu).toHaveBeenCalled()
  })

  it('indikator Offline hanya saat isOnline=false', () => {
    const { rerender } = render(<Header onMenuClick={() => {}} />)
    expect(screen.queryByRole('status')).toBeNull()
    ctx.isOnline = false
    rerender(<Header onMenuClick={() => {}} />)
    expect(screen.getByRole('status').getAttribute('aria-label')).toBe('Offline')
  })
})

describe('Header — presence', () => {
  it('tanpa pengguna online: tombol presence tidak tampil', () => {
    render(<Header onMenuClick={() => {}} />)
    expect(screen.queryByRole('button', { name: /pengguna online/ })).toBeNull()
  })

  it('menampilkan "N online" dan daftar nama saat diklik; Escape menutup', () => {
    online = [
      { uid: 'u1', name: 'Siti Aminah', online: true, lastSeen: null },
      { uid: 'u2', name: 'Budi Santoso', online: true, lastSeen: null },
    ]
    render(<Header onMenuClick={() => {}} />)
    const btn = screen.getByRole('button', { name: '2 pengguna online — lihat daftar' })
    expect(btn.textContent).toContain('2 online')
    fireEvent.click(btn)
    expect(screen.getByRole('dialog', { name: 'Sedang online' })).toBeTruthy()
    expect(screen.getByText('Budi Santoso')).toBeTruthy()
    expect(screen.getByText('(saya)')).toBeTruthy()
    fireEvent.keyDown(window, { key: 'Escape' })
    expect(screen.queryByRole('dialog', { name: 'Sedang online' })).toBeNull()
  })
})

describe('Header — pencarian sudah pindah ke halaman buku (Fase 4)', () => {
  it('halaman buku: tidak ada tombol cari, kotak cari, maupun chip TA di Topbar', () => {
    const { container } = render(<Header onMenuClick={() => {}} />)
    expect(screen.queryByRole('button', { name: 'Cari data' })).toBeNull()
    expect(screen.queryByRole('textbox')).toBeNull()
    expect(container.querySelector('.rg-searchrow, .rg-ta')).toBeNull()
  })

  it('Topbar tidak menyentuh pencarian: setSearchQuery tidak pernah dipanggil', () => {
    ctx = { ...ctx, searchQuery: 'apbdes', filteredCount: 2, totalCount: 6 }
    render(<Header onMenuClick={() => {}} />)
    expect(screen.queryByText('2/6')).toBeNull()
    expect(setSearchQuery).not.toHaveBeenCalled()
  })
})

describe('Header — Beranda (Fase 6)', () => {
  it('di /app/beranda breadcrumb berjudul "Beranda" (bukan buku aktif) tanpa tooltip judul buku', () => {
    pathname = '/app/beranda'
    const { container } = render(<Header onMenuClick={() => {}} />)
    const title = container.querySelector('.rg-crumb b') as HTMLElement
    expect(title.textContent).toBe('Beranda')
    expect(title.getAttribute('title')).toBeNull()
    expect(screen.queryByText('A.1 · Perdes')).toBeNull()
  })

  it('di halaman buku judul tetap kode · nama singkat dengan tooltip judul lengkap', () => {
    const { container } = render(<Header onMenuClick={() => {}} />)
    const title = container.querySelector('.rg-crumb b') as HTMLElement
    expect(title.textContent).toBe('A.1 · Perdes')
    expect(title.getAttribute('title')).toBe(BOOKS[0].judul)
  })
})
