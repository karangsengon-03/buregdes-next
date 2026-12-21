// Tes lib/lockShift.ts (Fase 8, WP-A1 / D1) — kunci baris ikut bergeser saat baris dihapus.
// Bagian murni diuji langsung; `applyLockShiftAfterDelete` diuji dengan firebase/database di-mock
// (tanpa jaringan): yang dibuktikan adalah PATH, isi pembaruan transaksi, dan penanganan kegagalan.
import { describe, it, expect, beforeEach, vi } from 'vitest'

const rt = vi.hoisted(() => ({
  ref: vi.fn((_db: unknown, path: string) => ({ path })),
  runTransaction: vi.fn(),
}))
vi.mock('firebase/database', () => ({ ref: rt.ref, runTransaction: rt.runTransaction }))
vi.mock('@/lib/firebase', () => ({ db: { fake: true } }))

import {
  shiftLocksAfterDelete, needsLockShift, applyLockShiftAfterDelete,
} from '@/lib/lockShift'

describe('shiftLocksAfterDelete — murni', () => {
  it('kunci di ATAS baris yang dihapus bergeser satu ke atas (indeks − 1)', () => {
    expect(shiftLocksAfterDelete({ A1__1: true, A1__4: true }, 'A1', 2))
      .toEqual({ A1__1: true, A1__3: true })
  })

  it('kunci milik baris yang dihapus dibuang', () => {
    expect(shiftLocksAfterDelete({ A1__2: true, A1__5: true }, 'A1', 2)).toEqual({ A1__4: true })
  })

  it('kunci DI BAWAH baris yang dihapus (indeks lebih kecil) tidak berubah', () => {
    expect(shiftLocksAfterDelete({ A1__0: true, A1__1: true }, 'A1', 3)).toEqual({ A1__0: true, A1__1: true })
  })

  it('kunci buku lain tidak disentuh, berapa pun indeksnya', () => {
    expect(shiftLocksAfterDelete({ A1__4: true, A2__4: true, A5__2: true, A6__9: true }, 'A1', 2))
      .toEqual({ A1__3: true, A2__4: true, A5__2: true, A6__9: true })
  })

  it('awalan buku yang mirip tidak ikut bergeser (A1 ≠ A10 / A11)', () => {
    expect(shiftLocksAfterDelete({ A10__5: true, A11__5: true, A1__5: true }, 'A1', 2))
      .toEqual({ A10__5: true, A11__5: true, A1__4: true })
  })

  it('menghapus indeks 0: semua kunci buku itu turun satu, kunci 0 dibuang', () => {
    expect(shiftLocksAfterDelete({ A3__0: true, A3__1: true, A3__2: true }, 'A3', 0))
      .toEqual({ A3__0: true, A3__1: true })
  })

  it('menghapus baris terakhir: hanya kunci baris itu yang dibuang', () => {
    expect(shiftLocksAfterDelete({ A1__2: true, A1__5: true }, 'A1', 5)).toEqual({ A1__2: true })
  })

  it('hasil kosong → null (sama dengan useLock: node lockedRows dihapus, bukan {})', () => {
    expect(shiftLocksAfterDelete({ A1__2: true }, 'A1', 2)).toBeNull()
    expect(shiftLocksAfterDelete({}, 'A1', 2)).toBeNull()
    expect(shiftLocksAfterDelete(null, 'A1', 2)).toBeNull()
    expect(shiftLocksAfterDelete(undefined, 'A1', 2)).toBeNull()
  })

  it('bentuk kunci asing tidak disentuh (tanpa indeks, indeks bukan angka kanonik, huruf kecil, bersarang)', () => {
    const foreign = {
      foo: true, A1__x: true, A1__: true, A1__03: true, A1__2__3: true, __4: true, a1__4: true, 'A1__-1': true,
    }
    expect(shiftLocksAfterDelete({ ...foreign, A1__4: true }, 'A1', 2)).toEqual({ ...foreign, A1__3: true })
  })

  it('nilai dibawa apa adanya ke kunci baru (bukan dipaksa true)', () => {
    const v = { by: 'siti' }
    expect(shiftLocksAfterDelete({ A1__4: v, A1__6: 'x', A1__9: 1 }, 'A1', 2))
      .toEqual({ A1__3: v, A1__5: 'x', A1__8: 1 })
  })

  it('tidak memutasi objek masukan', () => {
    const input = { A1__1: true, A1__4: true, A2__4: true }
    const snapshot = JSON.stringify(input)
    shiftLocksAfterDelete(input, 'A1', 2)
    expect(JSON.stringify(input)).toBe(snapshot)
  })

  it('beberapa kunci berurutan tidak saling bertabrakan (rantai 3,4,5 setelah hapus 2)', () => {
    expect(shiftLocksAfterDelete({ A1__3: true, A1__4: true, A1__5: true }, 'A1', 2))
      .toEqual({ A1__2: true, A1__3: true, A1__4: true })
  })

  it('indeks besar (≥ 100) digeser dengan benar', () => {
    expect(shiftLocksAfterDelete({ A1__100: true, A1__231: true }, 'A1', 7)).toEqual({ A1__99: true, A1__230: true })
  })
})

describe('needsLockShift — murni', () => {
  it('true hanya bila ada kunci buku itu pada indeks ≥ yang dihapus', () => {
    expect(needsLockShift({ A1__2: true }, 'A1', 2)).toBe(true)     // kunci baris yang dihapus
    expect(needsLockShift({ A1__4: true }, 'A1', 2)).toBe(true)     // di atas
    expect(needsLockShift({ A1__1: true }, 'A1', 2)).toBe(false)    // di bawah
    expect(needsLockShift({ A2__9: true }, 'A1', 2)).toBe(false)    // buku lain
    expect(needsLockShift({ foo: true, A1__x: true }, 'A1', 0)).toBe(false)
    expect(needsLockShift(null, 'A1', 0)).toBe(false)
    expect(needsLockShift('bukan objek', 'A1', 0)).toBe(false)
  })
})

describe('applyLockShiftAfterDelete — transaksi pada data/{tahun}/lockedRows', () => {
  let seen: unknown
  beforeEach(() => {
    rt.ref.mockClear(); rt.runTransaction.mockReset(); seen = undefined
  })
  /** runTransaction tiruan: menjalankan pembaruan terhadap `initial`, merekam hasilnya. */
  const fakeTx = (initial: unknown, committed = true) =>
    rt.runTransaction.mockImplementation(async (_r: unknown, fn: (cur: unknown) => unknown) => {
      seen = fn(initial)
      return { committed }
    })

  it('memakai PATH data/{tahun}/lockedRows dan satu transaksi', async () => {
    fakeTx({ A1__4: true })
    await applyLockShiftAfterDelete('A1', '2026', 2)
    expect(rt.ref).toHaveBeenCalledWith({ fake: true }, 'data/2026/lockedRows')
    expect(rt.runTransaction).toHaveBeenCalledTimes(1)
  })

  it('isi pembaruan: kunci buku itu bergeser, kunci buku lain utuh', async () => {
    fakeTx({ A1__1: true, A1__4: true, A2__4: true })
    await applyLockShiftAfterDelete('A1', '2026', 2)
    expect(seen).toEqual({ A1__1: true, A1__3: true, A2__4: true })
  })

  it('tanpa kunci yang perlu digeser: nilai dikembalikan apa adanya (tidak menulis perubahan)', async () => {
    const cur = { A1__0: true, A2__7: true }
    fakeTx(cur)
    await applyLockShiftAfterDelete('A1', '2026', 3)
    expect(seen).toBe(cur)                                           // referensi sama = tanpa perubahan
  })

  it('node lockedRows belum ada (null): dikembalikan null, tidak melempar', async () => {
    fakeTx(null)
    await expect(applyLockShiftAfterDelete('A1', '2026', 3)).resolves.toBeUndefined()
    expect(seen).toBeNull()
  })

  it('semua kunci tersisa habis → null (node dihapus, konsisten dengan toggleRowLock)', async () => {
    fakeTx({ A1__2: true })
    await applyLockShiftAfterDelete('A1', '2026', 2)
    expect(seen).toBeNull()
  })

  it('transaksi tidak committed → melempar (pemanggil menampilkan peringatan)', async () => {
    fakeTx({ A1__4: true }, false)
    await expect(applyLockShiftAfterDelete('A1', '2026', 2)).rejects.toThrow()
  })

  it('kegagalan runTransaction (mis. izin/jaringan) diteruskan ke pemanggil', async () => {
    rt.runTransaction.mockRejectedValue(new Error('PERMISSION_DENIED'))
    await expect(applyLockShiftAfterDelete('A1', '2026', 2)).rejects.toThrow('PERMISSION_DENIED')
  })
})
