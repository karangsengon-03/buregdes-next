// Tes restoreJSON dengan Firebase di-MOCK (RTDB tiruan berstatus): restore menulis SATU update()
// multi-path (atomik) hanya ke data/{tahun}/tableData/{buku}, data/{tahun}/lockedRows/{kunci} dan
// desaInfo/{k}; kunci baris berbasis rowUid; menolak berkas tak valid SEBELUM menulis apa pun.
import { describe, it, expect, beforeEach, vi } from 'vitest'

const db = vi.hoisted(() => ({
  store: {} as Record<string, unknown>,
  writes: [] as Array<{ op: 'update'; path: string; value: Record<string, unknown> }>,
  failUpdate: false,
}))
vi.mock('firebase/database', () => ({
  ref: (_db: unknown, path?: string) => ({ path: path ?? '' }),
  get: vi.fn(async (r: { path: string }) => {
    const v = r.path in db.store ? db.store[r.path] : null
    return { val: () => v, exists: () => v !== null }
  }),
  update: vi.fn(async (r: { path: string }, patch: Record<string, unknown>) => {
    if (db.failUpdate) throw new Error('permission_denied')
    db.writes.push({ op: 'update', path: r.path, value: patch })
  }),
}))
vi.mock('@/lib/firebase', () => ({ database: {}, db: {} }))

import { restoreJSON, pickRestorableLocks } from './backupRestore'

const makeFile = (o: unknown) => new File([JSON.stringify(o)], 'backup.json', { type: 'application/json' })
const payload = () => ({
  _meta: { version: 1, year: '2026', exportedAt: '2026-11-01T12:06:09.766Z', source: 'Registra Desa' },
  desaInfo: { desa: 'Desa Contoh', kabupaten: 'K', kecamatan: 'C', provinsi: 'P', tahun: '2026' },
  data: {
    lockedRows: { A1__rA: true, A1__rB: true, A6__5: true },
    tableData: {
      A1: Array.from({ length: 10 }, (_, i) => ({ no: i + 1, tentang: `t${i}`, rowUid: i === 0 ? 'rA' : i === 4 ? 'rB' : `u${i}` })),
      A6: Array.from({ length: 180 }, (_, i) => ({ no: i + 1, nomor: `n${i}`, uraian: `u${i}` })),
    },
  },
})
const patch = () => db.writes[0].value
const keys = () => Object.keys(patch())

beforeEach(() => {
  db.store = {}; db.writes = []; db.failUpdate = false
  vi.stubGlobal('URL', Object.assign(URL, { createObjectURL: () => 'blob:x', revokeObjectURL: () => {} }))
})

describe('restoreJSON — penulisan atomik', () => {
  it('SATU update(): tableData tiap buku + kunci + desaInfo', async () => {
    const res = await restoreJSON(makeFile(payload()), '2026')
    expect(db.writes).toHaveLength(1)
    expect(res.booksRestored).toEqual(['A1', 'A6'])
    expect(res.desaInfo).toBe(true)
    expect(res.lockedRows).toBe(3)
    expect((patch()['data/2026/tableData/A1'] as unknown[]).length).toBe(10)
    expect((patch()['data/2026/tableData/A6'] as unknown[]).length).toBe(180)
    expect(patch()['desaInfo/desa']).toBe('Desa Contoh')
  })

  it('hanya menulis path yang diizinkan (tidak menyentuh audit, sheetLocks, masterHash)', async () => {
    await restoreJSON(makeFile(payload()), '2026')
    for (const k of keys()) {
      expect(k).toMatch(/^(data\/2026\/tableData\/A[1-6]|data\/2026\/lockedRows\/[^/]+|desaInfo\/[a-z]+)$/)
    }
  })

  it('setiap baris hasil restore punya rowUid (baris lama diberi uid baru)', async () => {
    await restoreJSON(makeFile(payload()), '2026')
    const a6 = patch()['data/2026/tableData/A6'] as Array<{ rowUid?: string }>
    expect(a6.every(r => typeof r.rowUid === 'string' && r.rowUid.length > 0)).toBe(true)
    expect(new Set(a6.map(r => r.rowUid)).size).toBe(180)
  })

  it('tahun target = argumen `year`', async () => {
    const p = payload(); p._meta.year = '2027'
    await restoreJSON(makeFile(p), '2027')
    expect(keys()).toContain('data/2027/tableData/A1')
  })

  it('tanpa desaInfo di berkas → desaInfo tidak ditulis', async () => {
    const p = payload() as Record<string, unknown>
    delete p.desaInfo
    const res = await restoreJSON(makeFile(p), '2026')
    expect(res.desaInfo).toBe(false)
    expect(keys().some(k => k.startsWith('desaInfo'))).toBe(false)
  })

  it('desaInfo disaring: kunci tak dikenal/bersarang tidak ditulis; buku tetap dipulihkan', async () => {
    const p = payload() as Record<string, unknown>
    p.desaInfo = { desa: 'X', sisip: { a: 1 }, lain: 'y' }
    const res = await restoreJSON(makeFile(p), '2026')
    expect(res.desaInfo).toBe(true)
    expect(patch()['desaInfo/desa']).toBe('X')
    expect(keys().filter(k => k.startsWith('desaInfo/'))).toEqual(['desaInfo/desa'])
    expect(res.booksRestored).toEqual(['A1', 'A6'])
  })

  it('gagal update → melempar pesan "tidak ada data yang berubah"', async () => {
    db.failUpdate = true
    await expect(restoreJSON(makeFile(payload()), '2026')).rejects.toThrow(/tidak ada data yang berubah/)
  })
})

describe('restoreJSON — kunci baris (rowUid)', () => {
  it('kunci LAMA buku yang dipulihkan dihapus (null), kunci backup dipasang, buku lain tidak disentuh', async () => {
    db.store['data/2026/lockedRows'] = { A1__rOld: true, A3__rX: true, A5__rY: true }
    await restoreJSON(makeFile(payload()), '2026')
    const p = patch()
    expect(p['data/2026/lockedRows/A1__rOld']).toBeNull()
    expect(p['data/2026/lockedRows/A1__rA']).toBe(true)
    expect(p['data/2026/lockedRows/A1__rB']).toBe(true)
    expect(keys()).not.toContain('data/2026/lockedRows/A3__rX')
    expect(keys()).not.toContain('data/2026/lockedRows/A5__rY')
  })

  it('kunci lama berbasis posisi (A6__5) diterjemahkan ke rowUid baris ke-6', async () => {
    const res = await restoreJSON(makeFile(payload()), '2026')
    const a6 = patch()['data/2026/tableData/A6'] as Array<{ rowUid: string }>
    expect(patch()[`data/2026/lockedRows/A6__${a6[5].rowUid}`]).toBe(true)
    expect(res.lockedRows).toBe(3)
  })

  it('backup tanpa kunci + ada kunci lama → kunci lama dihapus', async () => {
    db.store['data/2026/lockedRows'] = { A1__rOld: true }
    const p = payload(); delete (p.data as Record<string, unknown>).lockedRows
    const res = await restoreJSON(makeFile(p), '2026')
    expect(patch()['data/2026/lockedRows/A1__rOld']).toBeNull()
    expect(res.lockedRows).toBe(0)
  })

  it('kunci menunjuk buku tak ada / baris tak ada / bentuk salah dilewati', async () => {
    const p = payload()
    ;(p.data as Record<string, unknown>).lockedRows = { A1__rA: true, A1__rZ: true, A2__rA: true, A9__x: true, bukan_kunci: true, A1__rB: false, A1__u1: 'ya' }
    const res = await restoreJSON(makeFile(p), '2026')
    expect(res.lockedRows).toBe(1)
    expect(patch()['data/2026/lockedRows/A1__rA']).toBe(true)
  })

  it('lockedRows berbentuk array/string → diabaikan tanpa menggagalkan restore buku', async () => {
    for (const bad of [[true], 'x', 7]) {
      db.writes = []
      const p = payload(); (p.data as Record<string, unknown>).lockedRows = bad
      const res = await restoreJSON(makeFile(p), '2026')
      expect(res.booksRestored).toEqual(['A1', 'A6'])
      expect(res.lockedRows).toBe(0)
    }
  })
})

describe('restoreJSON — lapisan pertahanan', () => {
  it('berkas versi lebih baru DITOLAK tanpa menulis', async () => {
    const bad = payload(); bad._meta.version = 99
    await expect(restoreJSON(makeFile(bad), '2026')).rejects.toThrow(/versi 99/)
    expect(db.writes).toEqual([])
  })

  it.each([0, -1, 1.5])('versi backup %s ditolak', async (v) => {
    const bad = payload(); bad._meta.version = v as number
    await expect(restoreJSON(makeFile(bad), '2026')).rejects.toThrow(/tidak valid/)
    expect(db.writes).toEqual([])
  })

  it('tahun berkas ≠ tahun aktif → ditolak', async () => {
    await expect(restoreJSON(makeFile(payload()), '2027')).rejects.toThrow(/TA 2026/)
    expect(db.writes).toEqual([])
  })

  it('SATU buku bermasalah → seluruh restore ditolak', async () => {
    const bad = payload() as { data: { tableData: Record<string, unknown> } }
    bad.data.tableData.A1 = [{ no: 1 }, null]
    await expect(restoreJSON(makeFile(bad), '2026')).rejects.toThrow(/A1/)
    expect(db.writes).toEqual([])
  })

  it('berkas tanpa data.tableData ditolak', async () => {
    await expect(restoreJSON(makeFile({ _meta: { version: 1, year: '2026' }, data: {} }), '2026')).rejects.toThrow(/data tabel/)
    expect(db.writes).toEqual([])
  })

  it('hanya kode buku tak dikenal → ditolak', async () => {
    await expect(restoreJSON(makeFile({ _meta: { version: 1, year: '2026' }, data: { tableData: { A9: [{ no: 1 }] } } }), '2026')).rejects.toThrow()
    expect(db.writes).toEqual([])
  })

  it.each(['', '26', '20266', '2026/../x', 'abcd', ' 2026'])('tahun target "%s" tidak valid → ditolak', async (y) => {
    await expect(restoreJSON(makeFile(payload()), y)).rejects.toThrow(/Tahun anggaran/)
    expect(db.writes).toEqual([])
  })
})

describe('pickRestorableLocks (murni)', () => {
  const books = {
    A1: [{ no: 1, rowUid: 'a' }, { no: 2, rowUid: 'b' }, { no: 3, rowUid: 'c' }],
    A5: [{ no: 1, rowUid: 'z' }],
  }
  it('menerima kunci rowUid yang ada & menerjemahkan kunci posisi; sisanya dibuang', () => {
    const r = pickRestorableLocks({ A1__a: true, A1__1: true, A1__9: true, A5__z: true, A2__a: true, A1__c: false, A1__q: true }, books)
    expect(r.keys.sort()).toEqual(['A1__a', 'A1__b', 'A5__z'])
    expect(r.dropped).toBe(4)
    expect(r.malformed).toBe(false)
  })
  it('undefined/null → kosong; bukan objek → malformed', () => {
    expect(pickRestorableLocks(undefined, books)).toEqual({ keys: [], dropped: 0, malformed: false })
    expect(pickRestorableLocks(null, books)).toEqual({ keys: [], dropped: 0, malformed: false })
    expect(pickRestorableLocks(['A1__a'], books).malformed).toBe(true)
    expect(pickRestorableLocks('A1__a', books).malformed).toBe(true)
  })
})
