// Tes lib/bookView.ts — termasuk K1 (indeks asli saat daftar difilter).
import { describe, it, expect } from 'vitest'
import { BOOKS } from '@/constants/books'
import {
  buildOriginalIndexMap, originalIndexOf, isEffectivelyLocked, filterByLock, countLockedRows,
  pickTitleColumn, bookColorVar, entriesForRow, formatRelativeTime,
} from '@/lib/bookView'
import type { BookRow } from '@/types'
import type { HistoryEntry } from '@/hooks/useHistory'

const rows: BookRow[] = [0, 1, 2, 3, 4].map(i => ({ _id: String(i), no: i + 1, tentang: `t${i}` }))
const map = buildOriginalIndexMap(rows)

describe('K1 — indeks asli', () => {
  it('peta _id → posisi di daftar penuh', () => {
    expect(rows.map(r => originalIndexOf(map, r))).toEqual([0, 1, 2, 3, 4])
  })
  it('baris dari daftar TERFILTER tetap menunjuk indeks asli (bukan posisi di hasil filter)', () => {
    const filtered = [rows[3], rows[1]]               // urutan & posisi berbeda dari aslinya
    expect(filtered.map(r => originalIndexOf(map, r))).toEqual([3, 1])
  })
  it('sama dengan rows.findIndex pola lama', () => {
    for (const r of rows) expect(originalIndexOf(map, r)).toBe(rows.findIndex(x => x._id === r._id))
  })
  it('baris asing / tanpa _id → -1', () => {
    expect(originalIndexOf(map, { _id: '99', no: 9 })).toBe(-1)
    expect(originalIndexOf(map, { no: 1 })).toBe(-1)
  })
  it('kunci per-baris dibaca pada indeks ASLI: kunci baris asli #3 tidak "bocor" ke posisi #0 hasil filter', () => {
    const lockedAt = (i: number) => i === 3                // yang tersimpan: `A1__3`
    const filtered = [rows[3], rows[0]]
    const states = filtered.map(r => isEffectivelyLocked(false, lockedAt, originalIndexOf(map, r)))
    expect(states).toEqual([true, false])                  // bug lama: posisi 0 → baris #3 tampak tak terkunci
  })
  it('kunci buku mengunci semua baris; indeks -1 tidak pernah terkunci per-baris', () => {
    expect(isEffectivelyLocked(true, () => false, 2)).toBe(true)
    expect(isEffectivelyLocked(false, () => true, -1)).toBe(false)
  })
})

describe('filter cepat & hitungan Terkunci', () => {
  const lockedAt = (i: number) => i === 1 || i === 4
  it('Semua → daftar apa adanya', () => {
    expect(filterByLock(rows, 'all', map, false, lockedAt)).toBe(rows)
  })
  it('Terkunci → hanya baris terkunci per-baris', () => {
    expect(filterByLock(rows, 'locked', map, false, lockedAt).map(r => r.no)).toEqual([2, 5])
  })
  it('Terkunci + kunci buku aktif → semua baris', () => {
    expect(filterByLock(rows, 'locked', map, true, () => false)).toHaveLength(5)
  })
  it('Terkunci pada daftar yang sudah dicari tetap memakai indeks asli', () => {
    const searched = [rows[4], rows[2]]
    expect(filterByLock(searched, 'locked', map, false, lockedAt).map(r => r.no)).toEqual([5])
  })
  it('countLockedRows: per-baris vs kunci buku', () => {
    expect(countLockedRows(rows, false, lockedAt)).toBe(2)
    expect(countLockedRows(rows, true, () => false)).toBe(5)
    expect(countLockedRows([], true, () => false)).toBe(0)
  })
  it('countLockedRows: baris kosong tidak dihitung (kunci buku maupun per-baris)', () => {
    const withEmpty: BookRow[] = [...rows, { _id: '5', no: 6 }, { _id: '6', no: 7, tentang: '  ' }]
    expect(countLockedRows(withEmpty, true, () => false)).toBe(5)
    expect(countLockedRows(withEmpty, false, () => true)).toBe(5)
  })
})

describe('pickTitleColumn / bookColorVar', () => {
  it('judul kartu per buku', () => {
    expect(Object.fromEntries(BOOKS.map(b => [b.id, pickTitleColumn(b.cols)?.k]))).toEqual({
      A1: 'tentang', A2: 'tentang', A3: 'tentang', A4: 'tentang', A5: 'uraian', A6: 'uraian',
    })
  })
  it('cadangan: kolom teks non-baca-saja pertama', () => {
    expect(pickTitleColumn([{ k: 'no', l: 'No', ro: true }, { k: 'tgl', l: 'T', type: 'date' }, { k: 'x', l: 'X' }])?.k).toBe('x')
    expect(pickTitleColumn([{ k: 'no', l: 'No', ro: true }])).toBeUndefined()
  })
  it('warna buku dari token', () => {
    expect(bookColorVar('A1')).toBe('var(--book-a1)')
    expect(bookColorVar('A6')).toBe('var(--book-a6)')
  })
})

const entry = (ri: number, ts: number, extra: Partial<HistoryEntry> = {}): HistoryEntry => ({
  _pushKey: `k${ri}-${ts}`, bookId: 'A1', colLabel: 'Tentang', key: 'tentang', newVal: 'x', ri, ts, user: 'Siti', ...extra,
} as HistoryEntry)

describe('entriesForRow', () => {
  it('hanya entri baris itu, terbaru di atas', () => {
    const es = [entry(1, 100), entry(2, 150), entry(1, 300), entry(1, 200)]
    expect(entriesForRow(es, rows, rows[1]).map(e => e.ts)).toEqual([300, 200, 100])
    expect(entriesForRow(es, rows, rows[2]).map(e => e.ts)).toEqual([150])
  })
  it('tidak mengubah array sumber', () => {
    const es = [entry(1, 100), entry(1, 300)]
    entriesForRow(es, rows, rows[1])
    expect(es.map(e => e.ts)).toEqual([100, 300])
  })
})

describe('formatRelativeTime', () => {
  const now = 1_700_000_000_000
  it('baru saja / menit / jam', () => {
    expect(formatRelativeTime(now - 5_000, now)).toBe('baru saja')
    expect(formatRelativeTime(now - 5 * 60_000, now)).toBe('5 mnt lalu')
    expect(formatRelativeTime(now - 3 * 3_600_000, now)).toBe('3 jam lalu')
  })
  it('> 1 hari → tanggal; ts 0 → strip', () => {
    expect(formatRelativeTime(now - 3 * 86_400_000, now)).toMatch(/\d/)
    expect(formatRelativeTime(0, now)).toBe('—')
  })
})

// Fase 7 (B22): pencocokan lewat rowUid bila ada (tahan penghapusan baris lain), selain itu posisi.
describe('entriesForRow — rowUid (B22)', () => {
  const mk = (n: number): BookRow[] => Array.from({ length: n }, (_, i) => ({ _id: String(i), no: i + 1, rowUid: `u${i}` })) as BookRow[]

  it('entri ber-rowUid mengikuti barisnya walau posisi (ri) sudah bergeser', () => {
    // baris u1 dulu di posisi 1, kini (setelah baris di atasnya dihapus) di posisi 0
    const current = [{ _id: '0', no: 1, rowUid: 'u1' }, { _id: '1', no: 2, rowUid: 'u2' }] as BookRow[]
    const es = [entry(1, 100, { rowUid: 'u1' }), entry(2, 200, { rowUid: 'u2' })]
    expect(entriesForRow(es, current, current[0]).map(e => e.ts)).toEqual([100])
    expect(entriesForRow(es, current, current[1]).map(e => e.ts)).toEqual([200])
  })

  it('entri ber-rowUid milik baris yang sudah dihapus TIDAK menempel ke baris yang kini menempati posisinya', () => {
    const current = mk(3)
    const es = [entry(1, 100, { rowUid: 'baris-sudah-dihapus' }), entry(1, 300, { rowUid: 'u1' })]
    expect(entriesForRow(es, current, current[1]).map(e => e.ts)).toEqual([300])
  })

  it('entri lama tanpa rowUid dicocokkan lewat posisi (perilaku warisan)', () => {
    const current = mk(3)
    const es = [entry(1, 100), entry(2, 150)]
    expect(entriesForRow(es, current, current[1]).map(e => e.ts)).toEqual([100])
  })

  it('baris tanpa rowUid (data lama) tetap dicocokkan lewat posisi walau entri punya rowUid', () => {
    const legacy = [{ _id: '0', no: 1 }, { _id: '1', no: 2 }] as BookRow[]
    const es = [entry(1, 100, { rowUid: 'x' })]
    expect(entriesForRow(es, legacy, legacy[1]).map(e => e.ts)).toEqual([100])
    expect(entriesForRow(es, legacy, legacy[0])).toEqual([])
  })

  it('terbaru di atas dan tidak mengubah array sumber', () => {
    const current = mk(2)
    const es = [entry(0, 100, { rowUid: 'u0' }), entry(0, 300, { rowUid: 'u0' }), entry(0, 200, { rowUid: 'u0' })]
    expect(entriesForRow(es, current, current[0]).map(e => e.ts)).toEqual([300, 200, 100])
    expect(es.map(e => e.ts)).toEqual([100, 300, 200])
  })
})
