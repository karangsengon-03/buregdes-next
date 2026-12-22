// Tes OverviewProvider/useOverview (Fase 6 — K13, B11): SATU onValue ke data/{tahun}/tableData,
// dilepas saat unmount/ganti tahun, melayani banyak konsumen, tanpa data tahun lain, baca-saja.
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { render, cleanup, act } from '@testing-library/react'

type Listener = (snap: { exists: () => boolean; val: () => unknown }) => void
type ErrListener = (err: Error) => void

const h = vi.hoisted(() => ({
  calls: [] as { path: string; onData: unknown; onErr: unknown; unsub: () => void }[],
}))

vi.mock('@/lib/firebase', () => ({ db: { __db: true } }))
vi.mock('firebase/database', () => ({
  ref: (_db: unknown, path: string) => ({ path }),
  onValue: (r: { path: string }, onData: unknown, onErr: unknown) => {
    const unsub = vi.fn()
    h.calls.push({ path: r.path, onData, onErr, unsub })
    return unsub
  },
}))
vi.mock('@/lib/logger', () => ({ createLogger: () => ({ error: vi.fn(), warn: vi.fn(), info: vi.fn(), debug: vi.fn() }) }))

import { OverviewProvider, useOverview, type OverviewValue } from '@/hooks/useOverview'

const IDS = ['A1', 'A2', 'A3', 'A4', 'A5', 'A6']
let seen: OverviewValue[] = []
function Probe({ tag = '' }: { tag?: string }) {
  const v = useOverview()
  seen.push(v)
  return <span data-testid={`probe${tag}`}>{v.status}</span>
}
const last = () => seen[seen.length - 1]
const emit = (i: number, val: unknown, exists = true) =>
  act(() => (h.calls[i].onData as Listener)({ exists: () => exists, val: () => val }))

beforeEach(() => { h.calls.length = 0; seen = [] })
afterEach(() => cleanup())

describe('OverviewProvider', () => {
  it('memasang SATU onValue ke data/{tahun}/tableData (bukan akar RTDB)', () => {
    render(<OverviewProvider year="2026" bookIds={IDS}><Probe /></OverviewProvider>)
    expect(h.calls).toHaveLength(1)
    expect(h.calls[0].path).toBe('data/2026/tableData')
    expect(last()).toMatchObject({ year: '2026', status: 'loading', bookCounts: null, tableData: null })
  })

  it('snapshot masuk → status ready, jumlah per buku (= countRowsByBook), snapshot mentah tersedia', () => {
    render(<OverviewProvider year="2026" bookIds={IDS}><Probe /></OverviewProvider>)
    const raw = { A1: [{ no: 1, tentang: 'x' }, { no: 2, tentang: 'x' }, { no: 3, tentang: 'x' }], A2: { '0': { no: 1, tentang: 'x' } }, A5: [{ no: 1, tentang: 'x' }] }
    emit(0, raw)
    expect(last().status).toBe('ready')
    expect(last().bookCounts).toEqual({ A1: 3, A2: 1, A3: 0, A4: 0, A5: 1, A6: 0 })
    expect(last().tableData).toBe(raw)
  })

  it('tahun belum punya data (snapshot tidak ada) → ready dengan semua 0', () => {
    render(<OverviewProvider year="2026" bookIds={IDS}><Probe /></OverviewProvider>)
    emit(0, null, false)
    expect(last().status).toBe('ready')
    expect(Object.values(last().bookCounts!).every(n => n === 0)).toBe(true)
    expect(last().tableData).toBeNull()
  })

  it('galat listener → status error, tanpa angka bohong', () => {
    render(<OverviewProvider year="2026" bookIds={IDS}><Probe /></OverviewProvider>)
    act(() => (h.calls[0].onErr as ErrListener)(new Error('permission_denied')))
    expect(last()).toMatchObject({ status: 'error', bookCounts: null, tableData: null })
  })

  it('banyak konsumen berbagi listener yang sama (tetap 1 onValue)', () => {
    const { getAllByText } = render(
      <OverviewProvider year="2026" bookIds={IDS}><Probe tag="1" /><Probe tag="2" /></OverviewProvider>,
    )
    expect(h.calls).toHaveLength(1)
    emit(0, { A1: [{ no: 1, tentang: 'x' }] })
    expect(getAllByText('ready')).toHaveLength(2)
  })

  it('ganti tahun: melepas listener lama, memasang yang baru, dan data tahun lama TIDAK tampil', () => {
    const { rerender } = render(<OverviewProvider year="2026" bookIds={IDS}><Probe /></OverviewProvider>)
    emit(0, { A1: [{ no: 1, tentang: 'x' }, { no: 2, tentang: 'x' }] })
    expect(last().bookCounts!.A1).toBe(2)

    rerender(<OverviewProvider year="2027" bookIds={IDS}><Probe /></OverviewProvider>)
    expect(h.calls[0].unsub).toHaveBeenCalledTimes(1)
    expect(h.calls).toHaveLength(2)
    expect(h.calls[1].path).toBe('data/2027/tableData')
    expect(last()).toMatchObject({ year: '2027', status: 'loading', bookCounts: null })

    emit(1, { A1: [{ no: 1, tentang: 'x' }] })
    expect(last()).toMatchObject({ year: '2027', status: 'ready' })
    expect(last().bookCounts!.A1).toBe(1)
  })

  it('balasan telat dari tahun lama tidak menimpa tahun aktif', () => {
    const { rerender } = render(<OverviewProvider year="2026" bookIds={IDS}><Probe /></OverviewProvider>)
    rerender(<OverviewProvider year="2027" bookIds={IDS}><Probe /></OverviewProvider>)
    emit(0, { A1: [{ no: 1, tentang: 'x' }, { no: 2, tentang: 'x' }, { no: 3, tentang: 'x' }] })   // listener 2026 yang sudah dilepas masih memanggil
    expect(last()).toMatchObject({ year: '2027', status: 'loading', bookCounts: null })
  })

  it('unmount melepas listener (tepat sekali)', () => {
    const { unmount } = render(<OverviewProvider year="2026" bookIds={IDS}><Probe /></OverviewProvider>)
    unmount()
    expect(h.calls[0].unsub).toHaveBeenCalledTimes(1)
  })

  it('re-render dengan tahun sama tidak memasang listener baru', () => {
    const { rerender } = render(<OverviewProvider year="2026" bookIds={IDS}><Probe /></OverviewProvider>)
    rerender(<OverviewProvider year="2026" bookIds={[...IDS]}><Probe /></OverviewProvider>)
    expect(h.calls).toHaveLength(1)
  })

  it('useOverview di luar penyedia melempar galat yang jelas', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {})
    expect(() => render(<Probe />)).toThrow(/OverviewProvider/)
    spy.mockRestore()
  })
})
