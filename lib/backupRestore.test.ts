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

describe('validateBackupPayload — tahun & desaInfo (v1.3.0)', () => {
  const base = (year?: string) => ({
    _meta: { version: 1, ...(year ? { year } : {}) },
    data: { tableData: { A1: [{ no: '1' }] } },
  })

  it('menolak backup dari tahun berbeda dengan tahun aktif', async () => {
    const r = await validateBackupPayload(makeFile(JSON.stringify(base('2025'))), '2026')
    expect(r.valid).toBe(false)
    expect(r.issues.some(i => i.level === 'error' && i.message.includes('2025'))).toBe(true)
  })

  it('menerima backup bila tahun sama', async () => {
    const r = await validateBackupPayload(makeFile(JSON.stringify(base('2026'))), '2026')
    expect(r.valid).toBe(true)
  })

  it('backup tanpa tahun hanya memberi peringatan', async () => {
    const r = await validateBackupPayload(makeFile(JSON.stringify(base())), '2026')
    expect(r.valid).toBe(true)
    expect(r.issues.some(i => i.level === 'warning')).toBe(true)
  })
})

describe('sanitizeDesaInfo', () => {
  it('hanya mengambil 5 kunci string ≤100 karakter', async () => {
    const { sanitizeDesaInfo } = await import('./backupRestore')
    const out = sanitizeDesaInfo({ desa: 'A', kecamatan: 'B', evil: 'x', provinsi: 5, kabupaten: 'k'.repeat(101) })
    expect(out).toEqual({ desa: 'A', kecamatan: 'B' })
    expect(sanitizeDesaInfo(null)).toBeNull()
  })
})
