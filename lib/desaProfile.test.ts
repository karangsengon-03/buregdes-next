// Tes lib/desaProfile.ts — profil desa untuk tampilan (K9, Fase 3).
import { describe, it, expect, beforeEach, vi } from 'vitest'
import {
  DESA_PROFILE_KEY,
  EMPTY_DESA_PROFILE,
  formatNamaDesa,
  formatWilayah,
  parseDesaProfile,
  readDesaProfile,
  subscribeDesaProfile,
  writeDesaProfile,
} from '@/lib/desaProfile'

beforeEach(() => {
  window.localStorage.clear()
})

describe('parseDesaProfile', () => {
  it('mengambil tiga kolom dan memangkas spasi', () => {
    expect(parseDesaProfile({ desa: ' Sukamaju ', kecamatan: 'Ciawi', kabupaten: 'Bogor', provinsi: 'Jabar', tahun: '2026' }))
      .toEqual({ desa: 'Sukamaju', kecamatan: 'Ciawi', kabupaten: 'Bogor' })
  })

  it('nilai bukan-string menjadi kosong; semua kosong → objek kosong yang sama', () => {
    expect(parseDesaProfile({ desa: 5, kecamatan: null })).toBe(EMPTY_DESA_PROFILE)
    expect(parseDesaProfile(null)).toBe(EMPTY_DESA_PROFILE)
    expect(parseDesaProfile('bukan objek')).toBe(EMPTY_DESA_PROFILE)
  })
})

describe('formatNamaDesa / formatWilayah', () => {
  it('menambah awalan "Desa " hanya bila belum ada', () => {
    expect(formatNamaDesa('Sukamaju')).toBe('Desa Sukamaju')
    expect(formatNamaDesa('Desa Sukamaju')).toBe('Desa Sukamaju')
    expect(formatNamaDesa('desa sukamaju')).toBe('desa sukamaju')
    expect(formatNamaDesa('   ')).toBe('')
  })

  it('wilayah melewati bagian kosong', () => {
    expect(formatWilayah({ desa: 'X', kecamatan: 'A', kabupaten: 'B' })).toBe('Kec. A · Kab. B')
    expect(formatWilayah({ desa: 'X', kecamatan: '', kabupaten: 'B' })).toBe('Kab. B')
    expect(formatWilayah(EMPTY_DESA_PROFILE)).toBe('')
  })
})

describe('readDesaProfile / writeDesaProfile', () => {
  it('perangkat tanpa data → profil kosong (tampil netral, tanpa nama desa bawaan)', () => {
    expect(readDesaProfile()).toBe(EMPTY_DESA_PROFILE)
  })

  it('tulis lalu baca kembali memakai kunci brDesaProfile', () => {
    writeDesaProfile({ desa: 'Sukamaju', kecamatan: 'Ciawi', kabupaten: 'Bogor' })
    expect(JSON.parse(window.localStorage.getItem(DESA_PROFILE_KEY) as string))
      .toEqual({ desa: 'Sukamaju', kecamatan: 'Ciawi', kabupaten: 'Bogor' })
    expect(readDesaProfile()).toEqual({ desa: 'Sukamaju', kecamatan: 'Ciawi', kabupaten: 'Bogor' })
  })

  it('referensi hasil baca STABIL selama isi tidak berubah (syarat useSyncExternalStore)', () => {
    writeDesaProfile({ desa: 'Sukamaju', kecamatan: '', kabupaten: '' })
    expect(readDesaProfile()).toBe(readDesaProfile())
  })

  it('isi sama tidak menulis ulang dan tidak memicu langganan', () => {
    const listener = vi.fn()
    const unsub = subscribeDesaProfile(listener)
    writeDesaProfile({ desa: 'Sukamaju', kecamatan: 'A', kabupaten: 'B' })
    writeDesaProfile({ desa: 'Sukamaju', kecamatan: 'A', kabupaten: 'B' })
    expect(listener).toHaveBeenCalledTimes(1)
    writeDesaProfile({ desa: 'Sukamaju', kecamatan: 'A2', kabupaten: 'B' })
    expect(listener).toHaveBeenCalledTimes(2)
    unsub()
    writeDesaProfile({ desa: 'Lain', kecamatan: '', kabupaten: '' })
    expect(listener).toHaveBeenCalledTimes(2)
  })

  it('profil kosong menghapus kunci (desaInfo memang dikosongkan)', () => {
    writeDesaProfile({ desa: 'Sukamaju', kecamatan: '', kabupaten: '' })
    writeDesaProfile({ desa: '', kecamatan: '', kabupaten: '' })
    expect(window.localStorage.getItem(DESA_PROFILE_KEY)).toBeNull()
    expect(readDesaProfile()).toBe(EMPTY_DESA_PROFILE)
  })

  it('data rusak di localStorage tidak melempar → kosong', () => {
    window.localStorage.setItem(DESA_PROFILE_KEY, '{bukan json')
    expect(readDesaProfile()).toBe(EMPTY_DESA_PROFILE)
    window.localStorage.setItem(DESA_PROFILE_KEY, '123')
    expect(readDesaProfile()).toBe(EMPTY_DESA_PROFILE)
  })
})
