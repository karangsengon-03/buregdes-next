// Tes restoreJSON dengan Firebase di-MOCK (RTDB tiruan berstatus; Fase 7): memastikan restore HANYA
// menulis data/{tahun}/tableData/{buku}, data/{tahun}/lockedRows (kunci buku yang dipulihkan), dan
// desaInfo — tidak menyentuh path lain (history, sheetLocks, masterHash) — serta menolak berkas
// tak valid SEBELUM menulis apa pun. Tidak ada koneksi nyata.
import { describe, it, expect, beforeEach, vi } from 'vitest'

const db = vi.hoisted(() => ({
  /** isi RTDB tiruan: path → nilai (hanya path yang dibaca restore) */
  store: {} as Record<string, unknown>,
  writes: [] as Array<{ op: 'set' | 'update'; path: string; value: unknown }>,
  failOn: null as string | null,
}))
vi.mock('firebase/database', () => ({
  ref: (_db: unknown, path: string) => ({ path }),
  get: vi.fn(async (r: { path: string }) => ({ val: () => (r.path in db.store ? db.store[r.path] : null) })),
  set: vi.fn(async (r: { path: string }, value: unknown) => {
    if (db.failOn === `set:${r.path}`) throw new Error('permission_denied')
    db.writes.push({ op: 'set', path: r.path, value })
  }),
  update: vi.fn(async (r: { path: string }, patch: unknown) => {
    if (db.failOn === `update:${r.path}`) throw new Error('permission_denied')
    db.writes.push({ op: 'update', path: r.path, value: patch })
  }),
}))
vi.mock('@/lib/firebase', () => ({ database: {}, db: {} }))

import { restoreJSON, pickRestorableLocks } from './backupRestore'

const makeFile = (o: unknown) => new File([JSON.stringify(o)], 'backup.json', { type: 'application/json' })
const payload = () => ({
  _meta: { version: 1, year: '2026', exportedAt: '2026-11-01T12:06:09.766Z', source: 'BuRegDes Next' },
  desaInfo: { desa: 'Desa Contoh', kabupaten: 'K', kecamatan: 'C', provinsi: 'P', tahun: '2026' },
  data: {
    lockedRows: { A1__0: true, A1__4: true, A6__179: true },
    tableData: {
      A1: Array.from({ length: 10 }, (_, i) => ({ no: i + 1, tentang: `t${i}` })),
      A6: Array.from({ length: 180 }, (_, i) => ({ no: i + 1, nomor: `n${i}`, uraian: `u${i}` })),
    },
  },
})
const paths = () => db.writes.map(w => w.path)

beforeEach(() => { db.store = {}; db.writes = []; db.failOn = null })

describe('restoreJSON — penulisan', () => {
  it('menulis tableData tiap buku + kunci baris + desaInfo; jumlah baris tertulis = isi berkas', async () => {
    const res = await restoreJSON(makeFile(payload()), '2026')
    expect(res.booksRestored).toEqual(['A1', 'A6'])
    expect(res.desaInfo).toBe(true)
    expect(res.lockedRows).toBe(3)
    expect(res.lockedRowsFailed).toBeUndefined()
    expect(paths()).toEqual(['data/2026/tableData/A1', 'data/2026/tableData/A6', 'data/2026/lockedRows', 'desaInfo'])
    expect((db.writes[0].value as unknown[]).length).toBe(10)
    expect((db.writes[1].value as unknown[]).length).toBe(180)
  })

  it('TIDAK menulis history, sheetLocks, masterHash, atau path lain', async () => {
    await restoreJSON(makeFile(payload()), '2026')
    for (const p of paths()) {
      expect(p).toMatch(/^(data\/2026\/tableData\/A[1-6]|data\/2026\/lockedRows|desaInfo)$/)
      expect(p).not.toMatch(/history|sheetLocks|masterHash|globalLock/i)
    }
  })

  it('tahun target = argumen `year` (bukan _meta.year)', async () => {
    await restoreJSON(makeFile(payload()), '2027')
    expect(paths()).toContain('data/2027/tableData/A1')
    expect(paths()).toContain('data/2027/lockedRows')
  })

  it('tanpa desaInfo di berkas → desaInfo tidak ditulis', async () => {
    const p = payload() as Record<string, unknown>
    delete p.desaInfo
    const res = await restoreJSON(makeFile(p), '2026')
    expect(res.desaInfo).toBe(false)
    expect(paths()).not.toContain('desaInfo')
  })
})

describe('restoreJSON — kunci baris (Fase 7)', () => {
  it('kunci LAMA buku yang dipulihkan dihapus (null), kunci backup dipasang (true), kunci buku lain TIDAK disentuh', async () => {
    db.store['data/2026/lockedRows'] = { A1__2: true, A1__7: true, A3__0: true, A5__1: true }
    await restoreJSON(makeFile(payload()), '2026')
    const lock = db.writes.find(w => w.path === 'data/2026/lockedRows')!
    expect(lock.op).toBe('update')
    expect(lock.value).toEqual({ A1__2: null, A1__7: null, A1__0: true, A1__4: true, A6__179: true })
    expect(Object.keys(lock.value as object)).not.toContain('A3__0')   // buku tidak ikut dipulihkan
    expect(Object.keys(lock.value as object)).not.toContain('A5__1')
  })

  it('backup tanpa kunci + ada kunci lama pada buku yang dipulihkan → kunci lama dihapus', async () => {
    db.store['data/2026/lockedRows'] = { A1__2: true }
    const p = payload(); delete (p.data as Record<string, unknown>).lockedRows
    const res = await restoreJSON(makeFile(p), '2026')
    expect(db.writes.find(w => w.path === 'data/2026/lockedRows')!.value).toEqual({ A1__2: null })
    expect(res.lockedRows).toBe(0)
  })

  it('backup tanpa kunci dan tidak ada kunci lama → tidak ada penulisan lockedRows sama sekali', async () => {
    const p = payload(); delete (p.data as Record<string, unknown>).lockedRows
    await restoreJSON(makeFile(p), '2026')
    expect(paths()).not.toContain('data/2026/lockedRows')
  })

  it('kunci yang menunjuk buku tak dipulihkan / baris tak ada / bentuk salah dilewati', async () => {
    const p = payload()
    ;(p.data as Record<string, unknown>).lockedRows = { A1__0: true, A1__10: true, A1__99: true, A2__0: true, A9__0: true, bukan_kunci: true, A1__1: false, A1__2: 'ya' }
    const res = await restoreJSON(makeFile(p), '2026')
    expect(res.lockedRows).toBe(1)
    expect(db.writes.find(w => w.path === 'data/2026/lockedRows')!.value).toEqual({ A1__0: true })
  })

  it('kunci hanya untuk buku yang benar-benar dipulihkan (buku invalid tidak membawa kuncinya)', async () => {
    const p = payload()
    ;(p.data as Record<string, unknown>).lockedRows = { A1__0: true, A2__0: true }   // A2 tidak ada di tableData
    const res = await restoreJSON(makeFile(p), '2026')
    expect(res.lockedRows).toBe(1)
  })

  it('lockedRows berbentuk array/string → diabaikan tanpa menggagalkan restore buku', async () => {
    for (const bad of [[true], 'x', 7]) {
      db.writes = []
      const p = payload(); (p.data as Record<string, unknown>).lockedRows = bad
      const res = await restoreJSON(makeFile(p), '2026')
      expect(res.booksRestored).toEqual(['A1', 'A6'])
      expect(res.lockedRows).toBe(0)
      expect(paths()).not.toContain('data/2026/lockedRows')
    }
  })

  it('gagal menulis kunci → data buku tetap tertulis, lockedRowsFailed=true, desaInfo tetap ditulis', async () => {
    db.failOn = 'update:data/2026/lockedRows'
    const res = await restoreJSON(makeFile(payload()), '2026')
    expect(res.booksRestored).toEqual(['A1', 'A6'])
    expect(res.lockedRowsFailed).toBe(true)
    expect(res.lockedRows).toBe(0)
    expect(res.desaInfo).toBe(true)
  })
})

describe('restoreJSON — lapisan pertahanan (Fase 7)', () => {
  it('berkas versi lebih baru DITOLAK walau berisi buku valid, tanpa menulis apa pun', async () => {
    const bad = payload(); bad._meta.version = 99
    await expect(restoreJSON(makeFile(bad), '2026')).rejects.toThrow(/versi 99/)
    expect(db.writes).toEqual([])
  })

  it.each([0, -1, 1.5])('versi backup %s ditolak', async (v) => {
    const bad = payload(); bad._meta.version = v as number
    await expect(restoreJSON(makeFile(bad), '2026')).rejects.toThrow(/tidak valid/)
    expect(db.writes).toEqual([])
  })

  it('SATU buku bermasalah → seluruh restore ditolak (tidak lagi menulis buku lain)', async () => {
    const bad = payload() as { data: { tableData: Record<string, unknown> } }
    bad.data.tableData.A1 = [{ no: 1 }, null]
    await expect(restoreJSON(makeFile(bad), '2026')).rejects.toThrow(/A1/)
    expect(db.writes).toEqual([])
  })

  it('berkas tanpa data.tableData ditolak SEBELUM menulis apa pun', async () => {
    await expect(restoreJSON(makeFile({ _meta: { version: 1 }, data: {} }), '2026')).rejects.toThrow(/data tabel/)
    expect(db.writes).toEqual([])
  })

  it('hanya kode buku tak dikenal → ditolak ("tidak ada buku yang bisa dipulihkan"), tanpa menulis', async () => {
    await expect(restoreJSON(makeFile({ _meta: { version: 1 }, data: { tableData: { A9: [{ no: 1 }] } } }), '2026'))
      .rejects.toThrow(/Tidak ada buku yang bisa dipulihkan/)
    expect(db.writes).toEqual([])
  })

  it('buku kosong ({} tableData) ditolak', async () => {
    await expect(restoreJSON(makeFile({ _meta: { version: 1 }, data: { tableData: {} } }), '2026')).rejects.toThrow()
    expect(db.writes).toEqual([])
  })

  it.each(['', '26', '20266', '2026/../x', 'abcd', ' 2026'])('tahun target "%s" tidak valid → ditolak', async (y) => {
    await expect(restoreJSON(makeFile(payload()), y)).rejects.toThrow(/Tahun anggaran/)
    expect(db.writes).toEqual([])
  })

  it('desaInfo dengan nilai bersarang diabaikan (tidak ditulis); buku tetap dipulihkan', async () => {
    const p = payload() as Record<string, unknown>
    p.desaInfo = { desa: 'X', sisip: { a: 1 } }
    const res = await restoreJSON(makeFile(p), '2026')
    expect(res.desaInfo).toBe(false)
    expect(paths()).not.toContain('desaInfo')
    expect(res.booksRestored).toEqual(['A1', 'A6'])
  })

  it('gagal menulis satu buku → berhenti dengan pesan jelas; buku sesudahnya dan kunci tidak ditulis', async () => {
    db.failOn = 'set:data/2026/tableData/A1'
    await expect(restoreJSON(makeFile(payload()), '2026')).rejects.toThrow(/A1/)
    expect(db.writes).toEqual([])
  })
})

describe('pickRestorableLocks (murni)', () => {
  const preview = [{ bookId: 'A1', rowCount: 3 }, { bookId: 'A5', rowCount: 1 }]
  it('menerima hanya {buku}__{indeks}=true dengan buku di preview dan indeks < jumlah baris', () => {
    expect(pickRestorableLocks({ A1__0: true, A1__2: true, A1__3: true, A5__0: true, A5__1: true, A2__0: true, 'A1__-1': true, A1__x: true, A1__1: false }, preview))
      .toEqual({ keys: ['A1__0', 'A1__2', 'A5__0'], dropped: 6, malformed: false })
  })
  it('undefined/null → kosong tanpa peringatan; bukan objek → malformed', () => {
    expect(pickRestorableLocks(undefined, preview)).toEqual({ keys: [], dropped: 0, malformed: false })
    expect(pickRestorableLocks(null, preview)).toEqual({ keys: [], dropped: 0, malformed: false })
    expect(pickRestorableLocks(['A1__0'], preview).malformed).toBe(true)
    expect(pickRestorableLocks('A1__0', preview).malformed).toBe(true)
  })
})
