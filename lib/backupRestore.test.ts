import { describe, it, expect } from 'vitest'
import { validateBackupPayload } from './backupRestore'

// Fase audit 2026-08: test ini memverifikasi perbaikan validasi skema
// restore di backupRestore.ts — sebelumnya restoreJSON hanya melakukan
// type-guard dasar (typeof/Array.isArray) tanpa menolak file dengan
// bookId tidak dikenal, baris berformat rusak, atau versi backup yang
// tidak kompatibel. validateBackupPayload() sekarang memeriksa semua
// itu SEBELUM restoreJSON menulis apa pun ke RTDB.

function makeFile(content: string, name = 'backup.json'): File {
  return new File([content], name, { type: 'application/json' })
}

describe('validateBackupPayload', () => {
  it('rejects a file that is not valid JSON', async () => {
    const file = makeFile('{ ini bukan json valid')
    const result = await validateBackupPayload(file)
    expect(result.valid).toBe(false)
    expect(result.issues.some(i => i.level === 'error')).toBe(true)
  })

  it('rejects a JSON file whose top level is an array, not an object', async () => {
    const file = makeFile('[1, 2, 3]')
    const result = await validateBackupPayload(file)
    expect(result.valid).toBe(false)
  })

  it('accepts a well-formed backup with one known book', async () => {
    const payload = {
      _meta: { version: 1, year: '2026', exportedAt: new Date().toISOString() },
      desaInfo: { desa: 'Contoh', kecamatan: 'Contoh', kabupaten: 'Contoh', provinsi: 'Contoh', tahun: '2026' },
      data: {
        tableData: {
          A1: [
            { no: '1', nomor: 'SK-001', tentang: 'Contoh Uraian' },
          ],
        },
      },
    }
    const file = makeFile(JSON.stringify(payload))
    const result = await validateBackupPayload(file)
    expect(result.valid).toBe(true)
    expect(result.preview).toEqual([{ bookId: 'A1', rowCount: 1 }])
    expect(result.hasDesaInfo).toBe(true)
  })

  it('flags an unrecognized bookId as a warning and excludes it from preview', async () => {
    const payload = {
      _meta: { version: 1 },
      data: { tableData: { A99: [{ no: '1' }] } },
    }
    const file = makeFile(JSON.stringify(payload))
    const result = await validateBackupPayload(file)
    expect(result.preview.find(p => p.bookId === 'A99')).toBeUndefined()
    expect(result.issues.some(i => i.message.includes('A99'))).toBe(true)
  })

  it('rejects rows that are not valid objects (e.g. a row that is a string)', async () => {
    const payload = {
      _meta: { version: 1 },
      data: { tableData: { A1: ['ini seharusnya objek baris, bukan string'] } },
    }
    const file = makeFile(JSON.stringify(payload))
    const result = await validateBackupPayload(file)
    expect(result.preview.find(p => p.bookId === 'A1')).toBeUndefined()
    expect(result.issues.some(i => i.level === 'error')).toBe(true)
  })

  it('rejects a backup version newer than what this app version supports', async () => {
    const payload = {
      _meta: { version: 999 },
      data: { tableData: { A1: [{ no: '1' }] } },
    }
    const file = makeFile(JSON.stringify(payload))
    const result = await validateBackupPayload(file)
    expect(result.valid).toBe(false)
    expect(result.issues.some(i => i.level === 'error' && i.message.includes('999'))).toBe(true)
  })

  it('warns (but does not fail) when _meta is entirely missing', async () => {
    const payload = {
      data: { tableData: { A1: [{ no: '1' }] } },
    }
    const file = makeFile(JSON.stringify(payload))
    const result = await validateBackupPayload(file)
    expect(result.valid).toBe(true)
    expect(result.issues.some(i => i.level === 'warning')).toBe(true)
  })

  it('handles RTDB-style indexed-object rows (not a true array) the same as an array', async () => {
    const payload = {
      _meta: { version: 1 },
      data: { tableData: { A1: { '0': { no: '1' }, '1': { no: '2' } } } },
    }
    const file = makeFile(JSON.stringify(payload))
    const result = await validateBackupPayload(file)
    expect(result.preview).toEqual([{ bookId: 'A1', rowCount: 2 }])
  })
})

// Redesain Fase 2 (rebrand BuRegDes Next → Registra Desa): `_meta.source`
// berubah ke "Registra Desa" untuk backup BARU, tetapi backup lama
// (source "BuRegDes Next") HARUS tetap bisa dipulihkan. validateBackupPayload
// hanya memeriksa `_meta.version`, tidak pernah `_meta.source`.
describe('validateBackupPayload — kompatibilitas rebrand (_meta.source)', () => {
  const tableData = { A1: [{ no: '1', nomor: 'SK-001', tentang: 'Contoh Uraian' }] }

  it('accepts an old backup whose _meta.source is "BuRegDes Next" (version 1)', async () => {
    const payload = { _meta: { version: 1, year: '2026', source: 'BuRegDes Next' }, data: { tableData } }
    const result = await validateBackupPayload(makeFile(JSON.stringify(payload)))
    expect(result.valid).toBe(true)
    expect(result.preview).toEqual([{ bookId: 'A1', rowCount: 1 }])
    expect(result.issues.filter(i => i.level === 'error')).toEqual([])
  })

  it('accepts a new backup whose _meta.source is "Registra Desa" (version 1)', async () => {
    const payload = { _meta: { version: 1, year: '2026', source: 'Registra Desa' }, data: { tableData } }
    const result = await validateBackupPayload(makeFile(JSON.stringify(payload)))
    expect(result.valid).toBe(true)
    expect(result.preview).toEqual([{ bookId: 'A1', rowCount: 1 }])
    expect(result.issues.filter(i => i.level === 'error')).toEqual([])
  })

  it('does not depend on _meta.source at all (unknown or missing source is accepted)', async () => {
    const withOther = { _meta: { version: 1, source: 'sumber-lain' }, data: { tableData } }
    const withoutSource = { _meta: { version: 1 }, data: { tableData } }
    expect((await validateBackupPayload(makeFile(JSON.stringify(withOther)))).valid).toBe(true)
    expect((await validateBackupPayload(makeFile(JSON.stringify(withoutSource)))).valid).toBe(true)
  })

  it('still rejects a wrong (newer) version, whichever _meta.source is used', async () => {
    for (const source of ['BuRegDes Next', 'Registra Desa']) {
      const payload = { _meta: { version: 2, source }, data: { tableData } }
      const result = await validateBackupPayload(makeFile(JSON.stringify(payload)))
      expect(result.valid).toBe(false)
      expect(result.issues.some(i => i.level === 'error' && i.message.includes('versi 2'))).toBe(true)
    }
  })
})

// ─────────────────────────────────────────────────────────────────────────
// Fase 7 (I.1/I.2): bentuk backup SEBENARNYA yang dihasilkan BuRegDes Next v1.x
// (diamati dari file backup produksi asli; di sini memakai data SINTETIS — tes repo
// tidak boleh memuat data desa asli). Hanya PENAMBAHAN kasus.
// ─────────────────────────────────────────────────────────────────────────
describe('validateBackupPayload — bentuk backup produksi lama (I.2, sintetis)', () => {
  // jumlah baris per buku meniru berkas produksi: A1 10, A2 5, A3 1, A4 27, A5 10, A6 180
  const COUNTS: Record<string, number> = { A1: 10, A2: 5, A3: 1, A4: 27, A5: 10, A6: 180 }
  const FIELDS: Record<string, string[]> = {
    A1: ['noDitetapkan', 'noDiundangkan', 'tentang', 'tglDitetapkan', 'tglDiundangkan'],
    A2: ['noDitetapkan', 'noDiundangkan', 'tentang'],
    A3: [],
    A4: ['noDitetapkan', 'tentang', 'tglDitetapkan'],
    A5: ['nomor', 'tanggal', 'uraian'],
    A6: ['nomor', 'uraian'],
  }
  const buildTableData = () => Object.fromEntries(Object.entries(COUNTS).map(([book, n]) => [
    book,
    Array.from({ length: n }, (_, i) => ({ no: i + 1, ...Object.fromEntries(FIELDS[book].map(f => [f, `${f}-${i + 1}`])) })),
  ]))
  const legacyPayload = () => ({
    _meta: { version: 1, year: '2026', exportedAt: '2026-11-01T12:06:09.766Z', source: 'BuRegDes Next' },
    desaInfo: { desa: 'Desa Contoh', kabupaten: 'Kabupaten Contoh', kecamatan: 'Kecamatan Contoh', provinsi: 'Provinsi Contoh', tahun: '2026' },
    data: {
      lockedRows: { A1__0: true, A2__0: true, A4__0: true, A4__1: true, A4__10: true },
      tableData: buildTableData(),
    },
  })

  it('valid tanpa masalah; pratinjau = jumlah baris tiap buku; info desa terdeteksi', async () => {
    const result = await validateBackupPayload(makeFile(JSON.stringify(legacyPayload())))
    expect(result.valid).toBe(true)
    expect(result.issues).toEqual([])
    expect(result.hasDesaInfo).toBe(true)
    expect(Object.fromEntries(result.preview.map(p => [p.bookId, p.rowCount]))).toEqual(COUNTS)
    expect(result.preview.reduce((a, p) => a + p.rowCount, 0)).toBe(233)
    expect(result.meta?.source).toBe('BuRegDes Next')
    expect(result.meta?.version).toBe(1)
  })

  it('`data.lockedRows` ikut di berkas tetapi bukan buku: tidak menimbulkan masalah dan tidak masuk pratinjau', async () => {
    const result = await validateBackupPayload(makeFile(JSON.stringify(legacyPayload())))
    expect(result.preview.map(p => p.bookId)).not.toContain('lockedRows')
    expect(result.issues.some(i => /lockedRows/.test(i.message))).toBe(false)
  })

  it('nilai `desaInfo.tahun` di berkas tidak mempengaruhi kelayakan (kolom tahun sudah tidak ada di UI)', async () => {
    const p = legacyPayload()
    ;(p.desaInfo as Record<string, string>).tahun = ''
    expect((await validateBackupPayload(makeFile(JSON.stringify(p)))).valid).toBe(true)
    delete (p.desaInfo as Record<string, string>).tahun
    expect((await validateBackupPayload(makeFile(JSON.stringify(p)))).valid).toBe(true)
  })

  it('buku dengan baris hanya berisi `no` (mis. A.3 satu baris kosong) tetap valid', async () => {
    const result = await validateBackupPayload(makeFile(JSON.stringify(legacyPayload())))
    expect(result.preview.find(p => p.bookId === 'A3')?.rowCount).toBe(1)
  })
})

// ─────────────────────────────────────────────────────────────────────────
// Fase 7: versi backup harus bilangan bulat ≥ 1, info desa primitif saja, dan KUNCI BARIS
// (data.lockedRows) divalidasi + dihitung untuk pratinjau. Hanya PENAMBAHAN kasus.
// ─────────────────────────────────────────────────────────────────────────
describe('validateBackupPayload — versi, info desa, kunci baris (Fase 7)', () => {
  const base = () => ({
    _meta: { version: 1, year: '2026', source: 'Registra Desa' },
    desaInfo: { desa: 'Contoh' },
    data: {
      lockedRows: { A1__0: true, A1__2: true },
      tableData: { A1: [{ no: 1 }, { no: 2 }, { no: 3 }], A2: [{ no: 1 }] },
    },
  })
  const run = (o: unknown) => validateBackupPayload(makeFile(JSON.stringify(o)))

  it.each([0, -1, 1.5])('versi %s → error "tidak valid" dan tidak valid', async (v) => {
    const p = base(); p._meta.version = v
    const r = await run(p)
    expect(r.valid).toBe(false)
    expect(r.issues.some(i => i.level === 'error' && /tidak valid/.test(i.message))).toBe(true)
  })

  it('versi 1 tetap valid; versi bukan angka tetap hanya peringatan (perilaku lama)', async () => {
    expect((await run(base())).valid).toBe(true)
    const p = base(); (p._meta as Record<string, unknown>).version = '1'
    const r = await run(p)
    expect(r.valid).toBe(true)
    expect(r.issues.some(i => i.level === 'warning')).toBe(true)
  })

  it('desaInfo dengan nilai bersarang → peringatan + hasDesaInfo=false (buku tetap valid)', async () => {
    const p = base() as Record<string, unknown>
    p.desaInfo = { desa: 'X', sisip: { a: 1 } }
    const r = await run(p)
    expect(r.valid).toBe(true)
    expect(r.hasDesaInfo).toBe(false)
    expect(r.issues.some(i => /Info desa/.test(i.message))).toBe(true)
  })

  it('desaInfo bernilai string/angka/boolean/null tetap diterima', async () => {
    const p = base() as Record<string, unknown>
    p.desaInfo = { desa: 'X', tahun: 2026, aktif: true, kosong: null }
    expect((await run(p)).hasDesaInfo).toBe(true)
  })

  it('kunci baris sah dihitung di lockedCount tanpa peringatan', async () => {
    const r = await run(base())
    expect(r.lockedCount).toBe(2)
    expect(r.issues).toEqual([])
  })

  it('kunci menunjuk baris/buku yang tidak ada atau bentuk salah → dilewati dengan SATU peringatan berhitung', async () => {
    const p = base(); (p.data as Record<string, unknown>).lockedRows = { A1__0: true, A1__3: true, A9__0: true, A2__1: true, salah: true, A1__1: false }
    const r = await run(p)
    expect(r.valid).toBe(true)
    expect(r.lockedCount).toBe(1)
    const w = r.issues.filter(i => /kunci baris/.test(i.message))
    expect(w).toHaveLength(1)
    expect(w[0].level).toBe('warning')
    expect(w[0].message).toMatch(/^5 kunci baris/)
  })

  it('lockedRows bukan objek → peringatan "tidak berformat benar", lockedCount 0, buku tetap valid', async () => {
    const p = base(); (p.data as Record<string, unknown>).lockedRows = ['A1__0']
    const r = await run(p)
    expect(r.valid).toBe(true)
    expect(r.lockedCount).toBe(0)
    expect(r.issues.some(i => /kunci baris di file tidak berformat benar/.test(i.message))).toBe(true)
  })

  it('tanpa lockedRows → lockedCount 0 tanpa peringatan (backup lama tanpa kunci)', async () => {
    const p = base(); delete (p.data as Record<string, unknown>).lockedRows
    const r = await run(p)
    expect(r.lockedCount).toBe(0)
    expect(r.issues).toEqual([])
  })

  it('bentuk backup produksi (sintetis): 5 kunci sah dihitung', async () => {
    const COUNTS: Record<string, number> = { A1: 10, A2: 5, A3: 1, A4: 27, A5: 10, A6: 180 }
    const tableData = Object.fromEntries(Object.entries(COUNTS).map(([b, n]) => [b, Array.from({ length: n }, (_, i) => ({ no: i + 1 }))]))
    const r = await run({ _meta: { version: 1, source: 'BuRegDes Next' }, data: { lockedRows: { A1__0: true, A2__0: true, A4__0: true, A4__1: true, A4__10: true }, tableData } })
    expect(r.valid).toBe(true)
    expect(r.lockedCount).toBe(5)
  })
})
