// Tes useSettings (Fase 6): `isDesaComplete` tidak lagi mensyaratkan `tahun` (kolomnya dihapus
// dari UI Pengaturan; nilai tersimpan tetap dipertahankan di RTDB).
import { describe, it, expect, vi } from 'vitest'
import { renderHook } from '@testing-library/react'
import fs from 'node:fs'
import path from 'node:path'

const m = vi.hoisted(() => ({
  desaInfo: { desa: 'Sukamaju', kecamatan: 'Ciawi', kabupaten: 'Bogor', provinsi: 'Jawa Barat', tahun: '2026' },
}))

vi.mock('@/contexts/AppContext', () => ({
  useApp: () => ({ activeYear: '2026', setActiveYear: vi.fn(), isOnline: true, showToast: vi.fn() }),
}))
vi.mock('@/hooks/useDesaInfo', () => ({
  useDesaInfo: () => ({ desaInfo: m.desaInfo, status: 'ready', updateDesaInfo: vi.fn() }),
}))

import { useSettings, APP_NAME, APP_VERSION } from '@/hooks/useSettings'

const complete = (over: Partial<typeof m.desaInfo>) => {
  m.desaInfo = { desa: 'Sukamaju', kecamatan: 'Ciawi', kabupaten: 'Bogor', provinsi: 'Jawa Barat', tahun: '2026', ...over }
  return renderHook(() => useSettings()).result.current.isDesaComplete
}

describe('useSettings.isDesaComplete (Fase 6)', () => {
  it('lengkap bila desa, kecamatan, kabupaten, provinsi terisi', () => {
    expect(complete({})).toBe(true)
  })

  it('`tahun` kosong TIDAK membuat status "belum lengkap" (kolom tahun sudah tidak ada di UI)', () => {
    expect(complete({ tahun: '' })).toBe(true)
  })

  it.each(['desa', 'kecamatan', 'kabupaten', 'provinsi'] as const)('%s kosong → belum lengkap', (field) => {
    expect(complete({ [field]: '' })).toBe(false)
  })

  it('nama aplikasi tetap "Registra Desa"', () => {
    expect(APP_NAME).toBe('Registra Desa')
  })
})

// Fase 7 (B3): versi final SemVer. package.json = satu-satunya sumber; fallback
// APP_VERSION (dipakai bila env NEXT_PUBLIC_APP_VERSION kosong, seperti di vitest)
// harus sama dengan package.json supaya tidak menampilkan versi basi di Tentang.
describe('APP_VERSION (Fase 7, B3)', () => {
  const pkg = JSON.parse(fs.readFileSync(path.resolve(__dirname, '../package.json'), 'utf8')) as { version: string }

  it('fallback sama dengan package.json#version (2.0.1)', () => {
    expect(process.env.NEXT_PUBLIC_APP_VERSION).toBeUndefined()
    expect(pkg.version).toBe('2.0.1')
    expect(APP_VERSION).toBe(pkg.version)
  })

  it('berformat SemVer MAJOR.MINOR.PATCH', () => {
    expect(APP_VERSION).toMatch(/^\d+\.\d+\.\d+$/)
  })
})
