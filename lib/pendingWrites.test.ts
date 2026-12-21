import { describe, it, expect, vi, afterEach } from 'vitest'
import { trackWrite, getPendingWrites } from './pendingWrites'

afterEach(() => { vi.useRealTimers() })

describe('trackWrite', () => {
  it('saved bila promise selesai sebelum timeout', async () => {
    const r = await trackWrite(Promise.resolve(42), { timeoutMs: 50 })
    expect(r).toEqual({ status: 'saved', value: 42 })
    expect(getPendingWrites()).toBe(0)
  })

  it('pending bila menggantung, hitungan turun saat akhirnya selesai', async () => {
    vi.useFakeTimers()
    let resolve!: (v: number) => void
    const p = new Promise<number>(r => { resolve = r })
    const out = trackWrite(p, { timeoutMs: 100 })
    await vi.advanceTimersByTimeAsync(101)
    expect(await out).toEqual({ status: 'pending' })
    expect(getPendingWrites()).toBe(1)
    resolve(1)
    await vi.advanceTimersByTimeAsync(0)
    expect(getPendingWrites()).toBe(0)
  })

  it('error sebelum timeout dilempar ulang; error setelah timeout memanggil onLateFailure', async () => {
    await expect(trackWrite(Promise.reject(new Error('x')), { timeoutMs: 50 })).rejects.toThrow('x')
    expect(getPendingWrites()).toBe(0)

    vi.useFakeTimers()
    let reject!: (e: unknown) => void
    const p = new Promise<number>((_, rej) => { reject = rej })
    const late = vi.fn()
    const out = trackWrite(p, { timeoutMs: 10, onLateFailure: late })
    await vi.advanceTimersByTimeAsync(11)
    expect((await out).status).toBe('pending')
    reject(new Error('late'))
    await vi.advanceTimersByTimeAsync(0)
    expect(late).toHaveBeenCalledTimes(1)
    expect(getPendingWrites()).toBe(0)
  })
})
