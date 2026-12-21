// Tes tujuan setelah login (Fase 6 — J3): setelah terautentikasi → Beranda (ROUTES.BERANDA),
// BUKAN /app. Rute buku /app tetap bisa dibuka langsung (tidak dialihkan dari sini).
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { render, cleanup } from '@testing-library/react'

const m = vi.hoisted(() => ({
  status: 'form' as 'loading' | 'session' | 'form' | 'authenticated',
  replace: undefined as unknown as (p: string) => void,
}))

vi.mock('next/navigation', () => ({ useRouter: () => ({ replace: (p: string) => m.replace(p) }) }))
vi.mock('@/hooks/useAuth', () => ({
  useAuth: () => ({
    status: m.status, error: '', isLoading: false,
    login: vi.fn(), lanjut: vi.fn(), gantiAkun: vi.fn(),
  }),
}))
vi.mock('@/lib/session', () => ({ loadSession: () => null, getSavedPassword: async () => null }))
vi.mock('@/hooks/useSettings', () => ({ APP_VERSION: '2.0.0' }))

import LoginPage from '@/app/login/page'
import { ROUTES } from '@/constants/routes'

beforeEach(() => { m.status = 'form'; m.replace = vi.fn() })
afterEach(() => cleanup())

describe('Login — tujuan setelah masuk (J3)', () => {
  it('terautentikasi → router.replace(Beranda), bukan /app', () => {
    m.status = 'authenticated'
    render(<LoginPage />)
    expect(m.replace).toHaveBeenCalledTimes(1)
    expect(m.replace).toHaveBeenCalledWith('/app/beranda')
    expect(m.replace).toHaveBeenCalledWith(ROUTES.BERANDA)
    expect(m.replace).not.toHaveBeenCalledWith('/app')
  })

  it.each(['loading', 'session', 'form'] as const)('status %s → tidak ada pengalihan', (status) => {
    m.status = status
    render(<LoginPage />)
    expect(m.replace).not.toHaveBeenCalled()
  })

  it('ROUTES: Beranda di bawah /app; /app (buku) dan /app/settings tetap', () => {
    expect(ROUTES.BERANDA).toBe('/app/beranda')
    expect(ROUTES.APP).toBe('/app')
    expect(ROUTES.SETTINGS).toBe('/app/settings')
    expect(ROUTES.HOME).toBe('/')
    expect(ROUTES.LOGIN).toBe('/login')
  })
})
