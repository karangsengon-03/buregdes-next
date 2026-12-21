// Tes halaman Pengaturan bertab (Fase 6 — G7): 4 tab WAI-ARIA, kartu profil, Profil Desa (pratinjau,
// simpan, `tahun` tersimpan dipertahankan), tanpa "Tahun (untuk header)"/"Tahun Aktif"/placeholder
// hardcode, Keamanan (3 status + mode LockModal), Tampilan (tema + teks besar), Tentang.
// Hook data di-mock; preferensi tampilan memakai lib/theme asli (localStorage jsdom).
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { render, screen, fireEvent, cleanup, within, waitFor, act } from '@testing-library/react'

const m = vi.hoisted(() => ({
  desaInfo: { desa: 'Sukamaju', kecamatan: 'Ciawi', kabupaten: 'Bogor', provinsi: 'Jawa Barat', tahun: '2024' },
  desaStatus: 'ready' as 'loading' | 'ready' | 'error',
  complete: true,
  year: '2026',
  updateDesaInfo: undefined as unknown as (d: unknown) => Promise<void>,
  showToast: undefined as unknown as (t: unknown) => void,
  hasPin: true, hasMaster: true, locked: false,
  counts: null as Record<string, number> | null,
}))

vi.mock('@/hooks/useSettings', () => ({
  APP_VERSION: '2.0.0', APP_NAME: 'Registra Desa',
  useSettings: () => ({
    desaInfo: m.desaInfo, desaStatus: m.desaStatus, updateDesaInfo: (d: unknown) => m.updateDesaInfo(d),
    isDesaComplete: m.complete, activeYear: m.year, showToast: (t: unknown) => m.showToast(t),
  }),
}))
vi.mock('@/hooks/useLock', () => ({
  useLock: () => ({
    hasPin: m.hasPin, hasMasterHash: m.hasMaster, isGlobalLocked: m.locked,
    setPin: vi.fn(), unlock: vi.fn(), verifyMaster: vi.fn(), setMasterHash: vi.fn(),
  }),
}))
vi.mock('@/hooks/useOverview', () => ({
  useOverview: () => ({ year: m.year, status: m.counts ? 'ready' : 'loading', bookCounts: m.counts, tableData: null }),
}))
vi.mock('@/components/ui/LockModal', () => ({
  LockModal: (p: { open: boolean; mode: string }) => <div data-testid="lock" data-open={String(p.open)} data-mode={p.mode} />,
}))

const la = vi.hoisted(() => ({ lockAllRows: undefined as unknown as (y: string) => Promise<unknown> }))
vi.mock('@/lib/lockAll', () => ({ lockAllRows: (y: string) => la.lockAllRows(y) }))

import SettingsPage from '@/app/app/settings/page'
import { THEME_KEY, TEXT_SIZE_KEY } from '@/lib/theme'

const COUNTS = { A1: 4, A2: 3, A3: 0, A4: 2, A5: 5, A6: 1 }
const tab = (name: string) => screen.getByRole('tab', { name })
const panel = () => screen.getByRole('tabpanel')
const lock = () => screen.getByTestId('lock')

beforeEach(() => {
  window.localStorage.clear()
  document.documentElement.removeAttribute('data-theme')
  document.documentElement.removeAttribute('data-text-size')
  m.desaInfo = { desa: 'Sukamaju', kecamatan: 'Ciawi', kabupaten: 'Bogor', provinsi: 'Jawa Barat', tahun: '2024' }
  m.desaStatus = 'ready'; m.complete = true; m.year = '2026'
  m.updateDesaInfo = vi.fn().mockResolvedValue(undefined)
  m.showToast = vi.fn()
  m.hasPin = true; m.hasMaster = true; m.locked = false
  m.counts = { ...COUNTS }
})
afterEach(() => cleanup())

describe('Pengaturan — kerangka & tab (WAI-ARIA)', () => {
  it('4 tab dalam tablist; tab awal Profil Desa; hanya panelnya yang tampil', () => {
    render(<SettingsPage />)
    expect(screen.getByRole('tablist', { name: 'Bagian pengaturan' })).toBeTruthy()
    expect(screen.getAllByRole('tab').map(t => t.textContent)).toEqual(['Profil Desa', 'Keamanan', 'Tampilan', 'Tentang'])
    expect(tab('Profil Desa').getAttribute('aria-selected')).toBe('true')
    expect(screen.getAllByRole('tabpanel')).toHaveLength(1)
    expect(panel().getAttribute('aria-labelledby')).toBe(tab('Profil Desa').id)
    expect(screen.getAllByRole('tabpanel', { hidden: true })).toHaveLength(4)
  })

  it('aria-controls tiap tab menunjuk panel yang ada; roving tabindex (hanya tab aktif yang bisa di-Tab)', () => {
    const { container } = render(<SettingsPage />)
    for (const t of screen.getAllByRole('tab')) {
      expect(container.querySelector(`#${t.getAttribute('aria-controls')}`)).toBeTruthy()
    }
    expect(screen.getAllByRole('tab').map(t => t.tabIndex)).toEqual([0, -1, -1, -1])
  })

  it('klik tab memindahkan panel aktif', () => {
    render(<SettingsPage />)
    fireEvent.click(tab('Keamanan'))
    expect(tab('Keamanan').getAttribute('aria-selected')).toBe('true')
    expect(tab('Profil Desa').getAttribute('aria-selected')).toBe('false')
    expect(panel().getAttribute('aria-labelledby')).toBe(tab('Keamanan').id)
    expect(within(panel()).getByText('PIN Kunci Buku')).toBeTruthy()
  })

  it('panah kanan/kiri: pindah + fokus mengikuti, memutar di ujung; Home/End', () => {
    render(<SettingsPage />)
    tab('Profil Desa').focus()
    fireEvent.keyDown(tab('Profil Desa'), { key: 'ArrowRight' })
    expect(tab('Keamanan').getAttribute('aria-selected')).toBe('true')
    expect(document.activeElement).toBe(tab('Keamanan'))
    fireEvent.keyDown(tab('Keamanan'), { key: 'ArrowRight' })
    fireEvent.keyDown(tab('Tampilan'), { key: 'ArrowRight' })
    expect(document.activeElement).toBe(tab('Tentang'))
    fireEvent.keyDown(tab('Tentang'), { key: 'ArrowRight' })          // memutar ke awal
    expect(tab('Profil Desa').getAttribute('aria-selected')).toBe('true')
    fireEvent.keyDown(tab('Profil Desa'), { key: 'ArrowLeft' })       // memutar ke akhir
    expect(tab('Tentang').getAttribute('aria-selected')).toBe('true')
    fireEvent.keyDown(tab('Tentang'), { key: 'Home' })
    expect(tab('Profil Desa').getAttribute('aria-selected')).toBe('true')
    fireEvent.keyDown(tab('Profil Desa'), { key: 'End' })
    expect(tab('Tentang').getAttribute('aria-selected')).toBe('true')
    expect(screen.getAllByRole('tab').map(t => t.tabIndex)).toEqual([-1, -1, -1, 0])
  })

  it('panah atas/bawah ikut bekerja (tab vertikal ≥900px)', () => {
    render(<SettingsPage />)
    fireEvent.keyDown(tab('Profil Desa'), { key: 'ArrowDown' })
    expect(tab('Keamanan').getAttribute('aria-selected')).toBe('true')
    fireEvent.keyDown(tab('Keamanan'), { key: 'ArrowUp' })
    expect(tab('Profil Desa').getAttribute('aria-selected')).toBe('true')
  })

  it('tab aktif TIDAK disimpan: pasang ulang → mulai lagi di Profil Desa', () => {
    const { unmount } = render(<SettingsPage />)
    fireEvent.click(tab('Tentang'))
    unmount()
    render(<SettingsPage />)
    expect(tab('Profil Desa').getAttribute('aria-selected')).toBe('true')
  })
})

describe('Pengaturan — kartu profil desa', () => {
  it('inisial, nama, alamat, provinsi, dan chip TA / jumlah entri / 6 buku', () => {
    render(<SettingsPage />)
    const card = screen.getByRole('region', { name: 'Profil desa' })
    expect(within(card).getByText('S')).toBeTruthy()
    expect(within(card).getByText('Desa Sukamaju')).toBeTruthy()
    expect(card.textContent).toContain('Kec. Ciawi · Kab. Bogor')
    expect(card.textContent).toContain('Jawa Barat')
    expect(within(card).getByText('TA 2026')).toBeTruthy()
    expect(within(card).getByText('15 entri')).toBeTruthy()
    expect(within(card).getByText('6 buku')).toBeTruthy()
  })

  it('jumlah entri belum dimuat → "–"; Info Desa kosong → ajakan netral', () => {
    m.counts = null
    m.desaInfo = { desa: '', kecamatan: '', kabupaten: '', provinsi: '', tahun: '2026' }
    render(<SettingsPage />)
    const card = screen.getByRole('region', { name: 'Profil desa' })
    expect(within(card).getByText('– entri')).toBeTruthy()
    expect(within(card).getByText('Info desa belum diisi')).toBeTruthy()
    expect(within(card).getByText('D')).toBeTruthy()
  })

  it('kartu memakai data TERSIMPAN, bukan draft yang sedang diketik', () => {
    render(<SettingsPage />)
    fireEvent.change(screen.getByLabelText('Nama Desa'), { target: { value: 'Baru' } })
    expect(within(screen.getByRole('region', { name: 'Profil desa' })).getByText('Desa Sukamaju')).toBeTruthy()
  })
})

describe('Pengaturan — tab Profil Desa', () => {
  it('4 kolom (desa, kecamatan, kabupaten, provinsi) berisi nilai tersimpan', () => {
    render(<SettingsPage />)
    expect((screen.getByLabelText('Nama Desa') as HTMLInputElement).value).toBe('Sukamaju')
    expect((screen.getByLabelText('Kecamatan') as HTMLInputElement).value).toBe('Ciawi')
    expect((screen.getByLabelText('Kabupaten') as HTMLInputElement).value).toBe('Bogor')
    expect((screen.getByLabelText('Provinsi') as HTMLInputElement).value).toBe('Jawa Barat')
  })

  it('TANPA kolom "Tahun (untuk header)" dan TANPA kartu "Tahun Aktif" di seluruh halaman', () => {
    const { container } = render(<SettingsPage />)
    expect(container.textContent).not.toMatch(/Tahun \(untuk header\)|Tahun Aktif/i)
    expect(screen.queryByLabelText(/Tahun/)).toBeNull()
    for (const t of ['Keamanan', 'Tampilan', 'Tentang']) {
      fireEvent.click(tab(t))
      expect(container.textContent).not.toMatch(/Tahun \(untuk header\)|Tahun Aktif/i)
    }
  })

  it('catatan: tahun anggaran mengikuti pilihan TA di sidebar (tahun aktif)', () => {
    render(<SettingsPage />)
    const note = panel().querySelector('.rg-note')!
    expect(note.textContent).toContain('mengikuti pilihan TA di sidebar')
    expect(note.textContent).toContain('2026')
  })

  it('placeholder netral — tanpa nama desa/wilayah contoh (B9)', () => {
    m.desaInfo = { desa: '', kecamatan: '', kabupaten: '', provinsi: '', tahun: '2026' }
    const { container } = render(<SettingsPage />)
    const ph = Array.from(panel().querySelectorAll('input')).map(i => i.placeholder)
    expect(ph).toEqual(['Nama desa', 'Nama kecamatan', 'Nama kabupaten', 'Nama provinsi'])
    expect(container.innerHTML).not.toMatch(/Karang\s?Sengon|Klabang|Bondowoso|cth\./i)
  })

  it('pratinjau header mengikuti isian secara langsung', () => {
    render(<SettingsPage />)
    const pv = screen.getByLabelText('Pratinjau header')
    expect(pv.textContent).toContain('Desa Sukamaju')
    expect(pv.textContent).toContain('Kec. Ciawi · Kab. Bogor · Jawa Barat')
    fireEvent.change(screen.getByLabelText('Nama Desa'), { target: { value: 'Mekarsari' } })
    fireEvent.change(screen.getByLabelText('Kabupaten'), { target: { value: '' } })
    expect(pv.textContent).toContain('Desa Mekarsari')
    expect(pv.textContent).toContain('Kec. Ciawi · Jawa Barat')
    expect(pv.textContent).not.toContain('Kab.')
  })

  it('"Simpan Perubahan" nonaktif ("Tersimpan") sampai ada perubahan', () => {
    render(<SettingsPage />)
    const btn = screen.getByRole('button', { name: 'Tersimpan' }) as HTMLButtonElement
    expect(btn.disabled).toBe(true)
    fireEvent.change(screen.getByLabelText('Kecamatan'), { target: { value: 'Cibinong' } })
    const active = screen.getByRole('button', { name: 'Simpan Perubahan' }) as HTMLButtonElement
    expect(active.disabled).toBe(false)
  })

  it('simpan: updateDesaInfo menerima draft DENGAN `tahun` tersimpan (tidak tertimpa kosong/tahun aktif)', async () => {
    render(<SettingsPage />)
    fireEvent.change(screen.getByLabelText('Kecamatan'), { target: { value: 'Cibinong' } })
    fireEvent.click(screen.getByRole('button', { name: 'Simpan Perubahan' }))
    await waitFor(() => expect(m.updateDesaInfo).toHaveBeenCalledTimes(1))
    expect(m.updateDesaInfo).toHaveBeenCalledWith({
      desa: 'Sukamaju', kecamatan: 'Cibinong', kabupaten: 'Bogor', provinsi: 'Jawa Barat', tahun: '2024',
    })
    await waitFor(() => expect(m.showToast).toHaveBeenCalledWith({ message: 'Info desa berhasil disimpan', variant: 'success' }))
    await waitFor(() => expect((screen.getByRole('button', { name: 'Tersimpan' }) as HTMLButtonElement).disabled).toBe(true))
  })

  it('`tahun` kosong di RTDB tetap dikirim apa adanya (tidak diubah di sini)', async () => {
    m.desaInfo = { ...m.desaInfo, tahun: '' }
    render(<SettingsPage />)
    fireEvent.change(screen.getByLabelText('Provinsi'), { target: { value: 'Jawa Tengah' } })
    fireEvent.click(screen.getByRole('button', { name: 'Simpan Perubahan' }))
    await waitFor(() => expect(m.updateDesaInfo).toHaveBeenCalled())
    expect((m.updateDesaInfo as ReturnType<typeof vi.fn>).mock.calls[0][0]).toMatchObject({ tahun: '' })
  })

  it('validasi lama: nama desa kosong → toast galat, TIDAK menyimpan', () => {
    render(<SettingsPage />)
    fireEvent.change(screen.getByLabelText('Nama Desa'), { target: { value: '   ' } })
    fireEvent.click(screen.getByRole('button', { name: 'Simpan Perubahan' }))
    expect(m.showToast).toHaveBeenCalledWith({ message: 'Nama desa tidak boleh kosong', variant: 'error' })
    expect(m.updateDesaInfo).not.toHaveBeenCalled()
  })

  it('gagal menyimpan → toast galat lama; tombol tetap bisa dicoba lagi', async () => {
    m.updateDesaInfo = vi.fn().mockRejectedValue(new Error('offline'))
    render(<SettingsPage />)
    fireEvent.change(screen.getByLabelText('Kecamatan'), { target: { value: 'X' } })
    fireEvent.click(screen.getByRole('button', { name: 'Simpan Perubahan' }))
    await waitFor(() => expect(m.showToast).toHaveBeenCalledWith({ message: 'Gagal menyimpan info desa', variant: 'error' }))
    expect((screen.getByRole('button', { name: 'Simpan Perubahan' }) as HTMLButtonElement).disabled).toBe(false)
  })

  it('lencana kelengkapan mengikuti isDesaComplete', () => {
    const { unmount } = render(<SettingsPage />)
    expect(panel().textContent).toContain('Lengkap')
    expect(panel().textContent).not.toContain('Belum lengkap')
    unmount()
    m.complete = false
    render(<SettingsPage />)
    expect(panel().textContent).toContain('Belum lengkap')
  })

  it('memuat: kerangka, tanpa isian', () => {
    m.desaStatus = 'loading'
    render(<SettingsPage />)
    expect(screen.getByRole('status', { name: 'Memuat info desa' })).toBeTruthy()
    expect(screen.queryByLabelText('Nama Desa')).toBeNull()
  })

  it('draft ikut sinkron bila desaInfo berubah dan belum diketik; TIDAK menimpa ketikan', () => {
    const { rerender } = render(<SettingsPage />)
    m.desaInfo = { ...m.desaInfo, desa: 'Dari Perangkat Lain' }
    rerender(<SettingsPage />)
    expect((screen.getByLabelText('Nama Desa') as HTMLInputElement).value).toBe('Dari Perangkat Lain')

    fireEvent.change(screen.getByLabelText('Kecamatan'), { target: { value: 'Ketikan Saya' } })
    m.desaInfo = { ...m.desaInfo, desa: 'Perubahan Lagi' }
    rerender(<SettingsPage />)
    expect((screen.getByLabelText('Nama Desa') as HTMLInputElement).value).toBe('Dari Perangkat Lain')
    expect((screen.getByLabelText('Kecamatan') as HTMLInputElement).value).toBe('Ketikan Saya')
  })

  it('pindah tab tidak menghilangkan draft yang belum disimpan', () => {
    render(<SettingsPage />)
    fireEvent.change(screen.getByLabelText('Kabupaten'), { target: { value: 'Sukabumi' } })
    fireEvent.click(tab('Tentang'))
    fireEvent.click(tab('Profil Desa'))
    expect((screen.getByLabelText('Kabupaten') as HTMLInputElement).value).toBe('Sukabumi')
    expect(screen.getByRole('button', { name: 'Simpan Perubahan' })).toBeTruthy()
  })
})

describe('Pengaturan — tab Keamanan', () => {
  const go = () => fireEvent.click(tab('Keamanan'))

  it.each([
    [false, false, 'Belum ada PIN'],
    [true, false, 'PIN aktif — buku tidak terkunci'],
    [true, true, 'Buku sedang terkunci'],
  ])('status PIN: hasPin=%s terkunci=%s → "%s"', (hasPin, locked, text) => {
    m.hasPin = hasPin; m.locked = locked
    render(<SettingsPage />)
    go()
    expect(within(panel()).getByText(text)).toBeTruthy()
  })

  it('status & label Master Password (logika lama)', () => {
    m.hasMaster = false
    const { unmount } = render(<SettingsPage />)
    go()
    expect(within(panel()).getByText('Belum diset — direkomendasikan')).toBeTruthy()
    expect(within(panel()).getByRole('button', { name: 'Set' })).toBeTruthy()
    unmount()
    m.hasMaster = true
    render(<SettingsPage />)
    go()
    expect(within(panel()).getByText('Sudah diset — dipakai jika lupa PIN')).toBeTruthy()
    expect(within(panel()).getByRole('button', { name: 'Ganti' })).toBeTruthy()
  })

  it('tombol PIN memicu LockModal mode yang tepat: belum ada PIN → set; ada PIN → change', () => {
    m.hasPin = false
    const { unmount } = render(<SettingsPage />)
    expect(lock().getAttribute('data-open')).toBe('false')   // selalu terpasang (B30)
    go()
    fireEvent.click(within(panel()).getByRole('button', { name: 'Set PIN' }))
    expect(lock().getAttribute('data-open')).toBe('true')
    expect(lock().getAttribute('data-mode')).toBe('set')
    unmount()
    m.hasPin = true
    render(<SettingsPage />)
    go()
    fireEvent.click(within(panel()).getByRole('button', { name: 'Ganti PIN' }))
    expect(lock().getAttribute('data-mode')).toBe('change')
  })

  it('tombol Master: belum diset → master; sudah → change-master', () => {
    m.hasMaster = false
    const { unmount } = render(<SettingsPage />)
    go()
    fireEvent.click(within(panel()).getByRole('button', { name: 'Set' }))
    expect(lock().getAttribute('data-mode')).toBe('master')
    expect(lock().getAttribute('data-open')).toBe('true')
    unmount()
    m.hasMaster = true
    render(<SettingsPage />)
    go()
    fireEvent.click(within(panel()).getByRole('button', { name: 'Ganti' }))
    expect(lock().getAttribute('data-mode')).toBe('change-master')
  })

  it('catatan: kunci buku hanya berlaku untuk A.1–A.4', () => {
    render(<SettingsPage />)
    go()
    expect(panel().textContent).toMatch(/A\.1–A\.4/)
    expect(panel().textContent).toMatch(/A\.5–A\.6\) tidak memakai kunci buku/)
  })
})

describe('Pengaturan — tab Tampilan', () => {
  const go = () => fireEvent.click(tab('Tampilan'))
  const card = (name: string) => within(panel()).getByRole('button', { name })

  it('tema: 3 kartu bergambar; bawaan Gelap (K6) bertanda aktif', () => {
    render(<SettingsPage />)
    go()
    expect(['Terang', 'Gelap', 'Otomatis'].map(n => card(n).getAttribute('aria-pressed'))).toEqual(['false', 'true', 'false'])
    expect(panel().querySelectorAll('.rg-thp')).toHaveLength(3)
  })

  it('memilih Terang / Otomatis menulis `brTheme` (light|auto) dan menandai kartu', () => {
    render(<SettingsPage />)
    go()
    fireEvent.click(card('Terang'))
    expect(window.localStorage.getItem(THEME_KEY)).toBe('light')
    expect(card('Terang').getAttribute('aria-pressed')).toBe('true')
    expect(card('Gelap').getAttribute('aria-pressed')).toBe('false')
    fireEvent.click(card('Otomatis'))
    expect(window.localStorage.getItem(THEME_KEY)).toBe('auto')
    expect(card('Otomatis').getAttribute('aria-pressed')).toBe('true')
    fireEvent.click(card('Gelap'))
    expect(window.localStorage.getItem(THEME_KEY)).toBe('dark')
  })

  it('ukuran teks Normal/Besar: menulis `brTextSize` dan atribut root (data-text-size)', () => {
    render(<SettingsPage />)
    go()
    expect(card('Normal Ukuran standar').getAttribute('aria-pressed')).toBe('true')
    act(() => { fireEvent.click(card('Besar Lebih mudah dibaca')) })
    expect(window.localStorage.getItem(TEXT_SIZE_KEY)).toBe('large')
    expect(document.documentElement.getAttribute('data-text-size')).toBe('large')
    expect(card('Besar Lebih mudah dibaca').getAttribute('aria-pressed')).toBe('true')
    fireEvent.click(card('Normal Ukuran standar'))
    expect(window.localStorage.getItem(TEXT_SIZE_KEY)).toBe('normal')
    expect(document.documentElement.getAttribute('data-text-size')).not.toBe('large')
  })
})

describe('Pengaturan — tab Tentang', () => {
  it('nama, tagline, versi (APP_VERSION), stack, deploy; logo dekoratif', () => {
    const { container } = render(<SettingsPage />)
    fireEvent.click(tab('Tentang'))
    const p = panel()
    expect(within(p).getByText('Registra Desa')).toBeTruthy()
    expect(within(p).getByText('Buku Register Administrasi Desa')).toBeTruthy()
    expect(within(p).getByText('v2.0.0')).toBeTruthy()
    expect(within(p).getByText('Next.js · Firebase · TypeScript')).toBeTruthy()
    expect(within(p).getByText('Vercel · Auto')).toBeTruthy()
    expect(container.textContent).not.toMatch(/BuRegDes/)
  })
})

describe('Pengaturan — Kunci Semua Baris (v2.1)', () => {
  const goKeamanan = () => fireEvent.click(tab('Keamanan'))

  it('tombol di tab Keamanan → konfirmasi → lockAllRows(tahun aktif) → toast jumlah baris', async () => {
    la.lockAllRows = vi.fn().mockResolvedValue({ locked: 42, perBook: {}, legacyRemoved: 0 })
    render(<SettingsPage />)
    goKeamanan()
    fireEvent.click(within(panel()).getByRole('button', { name: /Kunci semua/ }))
    const dlg = screen.getByRole('alertdialog')
    expect(dlg.textContent).toContain('TA 2026')
    await act(async () => { fireEvent.click(within(dlg).getByRole('button', { name: 'Kunci semua' })) })
    expect(la.lockAllRows).toHaveBeenCalledWith('2026')
    expect(m.showToast).toHaveBeenCalledWith({ message: '42 baris di semua buku TA 2026 dikunci', variant: 'success' })
    expect(screen.queryByRole('alertdialog')).toBeNull()
  })

  it('gagal → toast galat, dialog tetap terbuka (bisa coba lagi)', async () => {
    la.lockAllRows = vi.fn().mockRejectedValue(new Error('permission_denied'))
    render(<SettingsPage />)
    goKeamanan()
    fireEvent.click(within(panel()).getByRole('button', { name: /Kunci semua/ }))
    await act(async () => { fireEvent.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Kunci semua' })) })
    expect(m.showToast).toHaveBeenCalledWith({ message: 'Gagal mengunci semua baris — coba lagi', variant: 'error' })
    expect(screen.getByRole('alertdialog')).toBeTruthy()
  })

  it('Batal menutup dialog tanpa memanggil lockAllRows', () => {
    la.lockAllRows = vi.fn()
    render(<SettingsPage />)
    goKeamanan()
    fireEvent.click(within(panel()).getByRole('button', { name: /Kunci semua/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Batal' }))
    expect(la.lockAllRows).not.toHaveBeenCalled()
    expect(screen.queryByRole('alertdialog')).toBeNull()
  })
})
