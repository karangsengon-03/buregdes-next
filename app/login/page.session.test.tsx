// Tes sesi tersimpan di halaman login (Fase 7, I.5): pengguna lama dengan sesi di perangkat
// ("Lanjutkan"/"Ganti Akun") dan prefill email + sandi tersimpan tetap berfungsi setelah redesain.
// Tes lama (page.test.tsx) memock loadSession → null sehingga cabang ini belum teruji. Hanya PENAMBAHAN berkas.
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { render, screen, cleanup, fireEvent, waitFor } from '@testing-library/react'

const m = vi.hoisted(() => ({
  status: 'session' as 'loading' | 'session' | 'form' | 'authenticated',
  session: null as null | { username: string; email: string },
  lanjut: undefined as unknown as () => void,
  gantiAkun: undefined as unknown as () => void,
  login: undefined as unknown as (e: string, p: string) => Promise<void>,
}))

vi.mock('next/navigation', () => ({ useRouter: () => ({ replace: vi.fn() }) }))
vi.mock('@/hooks/useAuth', () => ({
  useAuth: () => ({
    status: m.status, error: '', isLoading: false,
    login: (e: string, p: string) => m.login(e, p), lanjut: () => m.lanjut(), gantiAkun: () => m.gantiAkun(),
  }),
}))
vi.mock('@/lib/session', () => ({
  loadSession: () => m.session,
  getSavedPassword: async () => 'sandi-tersimpan',
}))
vi.mock('@/hooks/useSettings', () => ({ APP_VERSION: '2.0.0' }))

import LoginPage from '@/app/login/page'

beforeEach(() => {
  m.status = 'session'
  m.session = { username: 'siti', email: 'siti@desa.id' }
  m.lanjut = vi.fn(); m.gantiAkun = vi.fn(); m.login = vi.fn().mockResolvedValue(undefined)
})
afterEach(() => cleanup())

describe('Login — sesi tersimpan di perangkat (I.5)', () => {
  it('status "session": kartu "Selamat datang kembali" dengan nama + email sesi', () => {
    render(<LoginPage />)
    expect(screen.getByText('Selamat datang kembali')).toBeInTheDocument()
    expect(screen.getByText('siti')).toBeInTheDocument()
    expect(screen.getByText('siti@desa.id')).toBeInTheDocument()
  })

  it('"Lanjutkan" memanggil lanjut() sekali; "Ganti Akun" memanggil gantiAkun()', () => {
    render(<LoginPage />)
    fireEvent.click(screen.getByRole('button', { name: /Lanjutkan/ }))
    expect(m.lanjut).toHaveBeenCalledTimes(1)
    fireEvent.click(screen.getByRole('button', { name: /Ganti Akun/ }))
    expect(m.gantiAkun).toHaveBeenCalledTimes(1)
    expect(m.login).not.toHaveBeenCalled()
  })

  it('tanpa sesi tersimpan: tidak ada kartu "Selamat datang kembali"', () => {
    m.session = null
    render(<LoginPage />)
    expect(screen.queryByText('Selamat datang kembali')).toBeNull()
  })

  it('status "form" dengan sesi lama: email dan sandi tersimpan diisikan otomatis (alur disengaja tetap)', async () => {
    m.status = 'form'
    render(<LoginPage />)
    expect((screen.getByPlaceholderText('email@desa.id') as HTMLInputElement).value).toBe('siti@desa.id')
    await waitFor(() => expect((document.getElementById('inp-password') as HTMLInputElement).value).toBe('sandi-tersimpan'))
    fireEvent.click(screen.getByRole('button', { name: /Masuk/ }))
    await waitFor(() => expect(m.login).toHaveBeenCalledWith('siti@desa.id', 'sandi-tersimpan'))
  })
})
