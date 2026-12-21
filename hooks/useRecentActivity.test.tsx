// Tes useRecentActivity (Fase 6 — K13; v2.1): get() ke `history` (+ `audit/{tahun}/{buku}` bila tahun diberikan; bukan listener), 5 butir terbaru,
// gagal/kosong → keadaan kosong tanpa melempar, tidak memperbarui state setelah unmount.
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { renderHook, waitFor } from '@testing-library/react'

const h = vi.hoisted(() => ({
  get: vi.fn(),
  paths: [] as string[],
}))

vi.mock('@/lib/firebase', () => ({ db: {} }))
vi.mock('firebase/database', () => ({
  ref: (_db: unknown, path: string) => { h.paths.push(path); return { path } },
  get: h.get,
  query: (r: { path: string }) => r,
  limitToLast: () => ({}),
}))
vi.mock('@/lib/logger', () => ({ createLogger: () => ({ error: vi.fn(), warn: vi.fn(), info: vi.fn(), debug: vi.fn() }) }))

import { useRecentActivity } from '@/hooks/useRecentActivity'

const entry = (ts: number, user = 'Siti') => ({ ts, user, bookId: 'A1', colLabel: 'TENTANG', ri: 0 })
const snap = (val: unknown, exists = true) => ({ exists: () => exists, val: () => val })

beforeEach(() => { h.get.mockReset(); h.paths.length = 0 })

describe('useRecentActivity', () => {
  it('membaca `history` SEKALI dengan get() lalu mengurutkan dan mengambil 5 terbaru', async () => {
    const group: Record<string, unknown> = {}
    for (let i = 1; i <= 8; i++) group[`p${i}`] = entry(i * 100)
    h.get.mockResolvedValue(snap({ A1: { '0': group } }))

    const { result } = renderHook(() => useRecentActivity())
    expect(result.current).toEqual({ status: 'loading', items: [] })
    await waitFor(() => expect(result.current.status).toBe('ready'))

    expect(h.get).toHaveBeenCalledTimes(1)
    expect(h.paths).toEqual(['history'])
    expect(result.current.items.map(i => i.ts)).toEqual([800, 700, 600, 500, 400])
  })

  it('tidak ada riwayat → ready dengan items kosong', async () => {
    h.get.mockResolvedValue(snap(null, false))
    const { result } = renderHook(() => useRecentActivity())
    await waitFor(() => expect(result.current.status).toBe('ready'))
    expect(result.current.items).toEqual([])
  })

  it('get() gagal → status error, items kosong, tidak melempar', async () => {
    h.get.mockRejectedValue(new Error('permission_denied'))
    const { result } = renderHook(() => useRecentActivity())
    await waitFor(() => expect(result.current.status).toBe('error'))
    expect(result.current.items).toEqual([])
  })

  it('batas butir bisa diatur', async () => {
    h.get.mockResolvedValue(snap({ A1: { '0': { a: entry(1), b: entry(2), c: entry(3) } } }))
    const { result } = renderHook(() => useRecentActivity(2))
    await waitFor(() => expect(result.current.status).toBe('ready'))
    expect(result.current.items.map(i => i.ts)).toEqual([3, 2])
  })

  it('unmount sebelum get() selesai: tidak ada pembaruan state (tanpa galat)', async () => {
    let resolve: (v: unknown) => void = () => {}
    h.get.mockReturnValue(new Promise(r => { resolve = r }))
    const { result, unmount } = renderHook(() => useRecentActivity())
    unmount()
    resolve(snap({ A1: { '0': { a: entry(1) } } }))
    await Promise.resolve()
    expect(result.current.status).toBe('loading')
  })

  it('dengan tahun: juga membaca audit/{tahun}/{buku} (6 buku) dan menggabungkan dengan riwayat lama, terbaru dulu', async () => {
    h.get.mockImplementation(async (r: { path: string }) => {
      if (r.path === 'history') return snap({ A1: { '0': { a: entry(100) } } })
      if (r.path === 'audit/2026/A2') return snap({ k1: { ts: 500, user: 'Budi', bookId: 'A2', action: 'delete', key: '', colLabel: '' } })
      return snap(null, false)
    })
    const { result } = renderHook(() => useRecentActivity(5, '2026'))
    await waitFor(() => expect(result.current.status).toBe('ready'))
    expect(h.paths.filter(p => p.startsWith('audit/2026/'))).toHaveLength(6)
    expect(result.current.items.map(i => [i.ts, i.action])).toEqual([[500, 'delete'], [100, 'edit']])
  })

  it('dengan tahun: audit gagal tapi riwayat lama berhasil → tetap ready (data sebagian)', async () => {
    h.get.mockImplementation(async (r: { path: string }) => {
      if (r.path === 'history') return snap({ A1: { '0': { a: entry(100) } } })
      throw new Error('permission_denied')
    })
    const { result } = renderHook(() => useRecentActivity(5, '2026'))
    await waitFor(() => expect(result.current.status).toBe('ready'))
    expect(result.current.items).toHaveLength(1)
  })
})
