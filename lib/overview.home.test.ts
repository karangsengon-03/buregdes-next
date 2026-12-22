// Tes tambahan lib/overview.ts untuk Beranda (Fase 6): parser snapshot, agregasi bulanan
// semua buku, hitungan "Terkunci", sapaan/tanggal, dan "Aktivitas terbaru".
// (Tes lama di lib/overview.test.ts tidak diubah.)
import { describe, it, expect } from 'vitest'
import { BOOKS } from '@/constants/books'
import { countRowsByBook } from '@/hooks/useBookCounts'
import {
  parseBookRows, parseTableData, aggregateMonthly, lockedCountsByBook, LOCKABLE_BOOK_IDS,
  greetingForHour, formatLongDate, pickRecentActivities, countEntriesByMonth, pickPrimaryDateColumn,
} from '@/lib/overview'
import type { BookRow } from '@/types'
import { isRowFilled } from '@/lib/rows'

const IDS = BOOKS.map(b => b.id)

describe('parseBookRows / parseTableData', () => {
  it('array maupun objek berindeks → baris dengan _id = kunci RTDB', () => {
    const rows = parseBookRows([{ no: 1, tentang: 'a' }, { no: 2, tentang: 'b' }])
    expect(rows.map(r => r._id)).toEqual(['0', '1'])
    expect(rows[1].tentang).toBe('b')
    const obj = parseBookRows({ '3': { no: 4 }, '7': { no: 8 } })
    expect(obj.map(r => r._id)).toEqual(['3', '7'])
  })

  it('elemen null/bukan-objek tetap jadi baris (kosong); countRowsByBook hanya menghitung baris BERISI', () => {
    const raw = { A1: [{ no: 1, tentang: 'a' }, null, { no: 3, tentang: 'c' }], A2: { '0': 'x' } }
    const parsed = parseTableData(raw, IDS)
    const counts = countRowsByBook(raw, IDS)
    expect(parsed.A1).toHaveLength(3)
    expect(parsed.A2).toHaveLength(1)
    expect(counts.A1).toBe(2)
    expect(counts.A2).toBe(0)
    for (const id of IDS) expect(parsed[id].filter(isRowFilled).length).toBe(counts[id])
  })

  it('snapshot kosong/tidak valid → setiap buku [] (bukan melempar)', () => {
    for (const raw of [null, undefined, 'x', 5]) {
      const out = parseTableData(raw, IDS)
      expect(Object.keys(out)).toEqual(IDS)
      for (const id of IDS) expect(out[id]).toEqual([])
    }
    expect(parseBookRows(null)).toEqual([])
  })

  it('kunci buku di luar daftar diabaikan', () => {
    const out = parseTableData({ A1: [{ no: 1 }], Z9: [{ no: 1 }] }, ['A1'])
    expect(Object.keys(out)).toEqual(['A1'])
  })
})

describe('aggregateMonthly (semua buku)', () => {
  // A1/A2/A3 memakai kolom `tglDitetapkan`; A4 `tglDitetapkan`; A5/A6 `tanggal`
  const rowsByBook: Record<string, BookRow[]> = {
    A1: [
      { no: 1, tglDitetapkan: '2026-01-10' },
      { no: 2, tglDitetapkan: '15/01/2026' },
      { no: 3, tglDitetapkan: '2026-03-02' },
      { no: 4, tglDitetapkan: 'belum ada' },   // tak terbaca
      { no: 6, tglDitetapkan: '' },            // baris kosong: bukan entri, tidak dihitung
      { no: 5, tglDitetapkan: '2025-12-30' },  // di luar tahun
    ],
    A2: [{ no: 1, tglDitetapkan: '2026-03-20' }],
    A5: [{ no: 1, tanggal: '05-11-2026' }, { no: 2, tanggal: '31/02/2026' }], // 31/02 mustahil
    A6: [],
  }

  it('menjumlahkan per bulan lintas buku (kolom date pertama tiap buku)', () => {
    const m = aggregateMonthly(rowsByBook, BOOKS, '2026')
    expect(m.months).toEqual([2, 0, 2, 0, 0, 0, 0, 0, 0, 0, 1, 0])
  })

  it('melaporkan tanpa-tanggal dan di-luar-tahun TERPISAH; invarian jumlah terjaga', () => {
    const m = aggregateMonthly(rowsByBook, BOOKS, '2026')
    expect(m.unreadable).toBe(2)   // 'belum ada' di A1 + 31/02 di A5
    expect(m.otherYear).toBe(1)    // 2025-12-30
    expect(m.total).toBe(8)
    expect(m.months.reduce((a, b) => a + b, 0) + m.otherYear + m.unreadable).toBe(m.total)
    expect(m.booksWithoutDate).toEqual([])
  })

  it('tahun lain mengubah pembagian, bukan total', () => {
    const m = aggregateMonthly(rowsByBook, BOOKS, '2025')
    expect(m.months[11]).toBe(1)
    expect(m.otherYear).toBe(5)
    expect(m.total).toBe(8)
  })

  it('buku tanpa kolom tanggal: barisnya dihitung "tanpa tanggal terbaca" dan buku dicatat', () => {
    const books = [{ id: 'X1', cols: [{ k: 'no', l: 'No' }] }, ...BOOKS.slice(0, 1)]
    const m = aggregateMonthly({ X1: [{ no: 1, a: 'x' }, { no: 2, a: 'y' }], A1: [{ no: 1, tglDitetapkan: '2026-02-01' }] }, books, 2026)
    expect(m.booksWithoutDate).toEqual(['X1'])
    expect(m.unreadable).toBe(2)
    expect(m.months[1]).toBe(1)
    expect(m.total).toBe(3)
  })

  it('sama dengan menjumlahkan countEntriesByMonth tiap buku (definisi K3 tidak bergeser)', () => {
    const m = aggregateMonthly(rowsByBook, BOOKS, '2026')
    const manual = Array<number>(12).fill(0)
    for (const b of BOOKS) {
      const col = pickPrimaryDateColumn(b.cols)!
      const c = countEntriesByMonth(rowsByBook[b.id] ?? [], col.k, '2026')
      c.months.forEach((n, i) => { manual[i] += n })
    }
    expect(m.months).toEqual(manual)
  })

  it('data kosong → semua nol', () => {
    const m = aggregateMonthly(parseTableData(null, IDS), BOOKS, '2026')
    expect(m.months.every(n => n === 0)).toBe(true)
    expect([m.total, m.unreadable, m.otherYear]).toEqual([0, 0, 0])
  })
})

describe('lockedCountsByBook', () => {
  const mk = (n: number, prefix: string): BookRow[] =>
    Array.from({ length: n }, (_, i) => ({ _id: String(i), no: i + 1, rowUid: `${prefix}${i}`, tentang: `x${i}` }))
  const rowsByBook: Record<string, BookRow[]> = {
    A1: mk(4, 'a'), A2: mk(3, 'b'), A3: [], A4: mk(2, 'd'), A5: mk(5, 'e'), A6: mk(1, 'f'),
  }
  const none = () => false

  it('kunci buku aktif: seluruh baris A.1–A.4; A.5/A.6 tidak ikut', () => {
    expect(lockedCountsByBook(rowsByBook, IDS, true, none)).toEqual({ A1: 4, A2: 3, A3: 0, A4: 2, A5: 0, A6: 0 })
  })

  it('tanpa kunci buku: hanya kunci per-baris (berdasar rowUid)', () => {
    const locked = new Set(['A1__a0', 'A1__a3', 'A1__zzz', 'A5__e2'])   // A1__zzz tidak cocok baris mana pun
    const out = lockedCountsByBook(rowsByBook, IDS, false, (id, r) => locked.has(`${id}__${r.rowUid}`))
    expect(out).toEqual({ A1: 2, A2: 0, A3: 0, A4: 0, A5: 1, A6: 0 })
  })

  it('kunci per-baris A.5 tetap dihitung walau kunci buku aktif (A.5 tidak punya kunci buku)', () => {
    const out = lockedCountsByBook(rowsByBook, IDS, true, (id, r) => id === 'A5' && r.rowUid === 'e1')
    expect(out.A5).toBe(1)
    expect(out.A1).toBe(4)
  })

  it('baris KOSONG (belum diisi) tidak dihitung, termasuk saat kunci buku aktif', () => {
    const rb = { ...rowsByBook, A1: [...mk(2, 'a'), { _id: '2', no: 3, rowUid: 'kosong' }] }
    expect(lockedCountsByBook(rb, IDS, true, none).A1).toBe(2)
    expect(lockedCountsByBook(rb, IDS, false, () => true).A1).toBe(2)
  })

  it('LOCKABLE_BOOK_IDS = A1–A4 (selaras halaman buku)', () => {
    expect([...LOCKABLE_BOOK_IDS]).toEqual(['A1', 'A2', 'A3', 'A4'])
  })
})

describe('greetingForHour / formatLongDate', () => {
  it('batas jam: pagi <11, siang <15, sore <18, selain itu malam', () => {
    expect(greetingForHour(0)).toBe('Selamat pagi')
    expect(greetingForHour(10)).toBe('Selamat pagi')
    expect(greetingForHour(11)).toBe('Selamat siang')
    expect(greetingForHour(14)).toBe('Selamat siang')
    expect(greetingForHour(15)).toBe('Selamat sore')
    expect(greetingForHour(17)).toBe('Selamat sore')
    expect(greetingForHour(18)).toBe('Selamat malam')
    expect(greetingForHour(23)).toBe('Selamat malam')
  })

  it('tanggal panjang bahasa Indonesia', () => {
    expect(formatLongDate(new Date(2026, 9, 31))).toMatch(/Sabtu.*31 Oktober 2026/)
  })
})

describe('pickRecentActivities', () => {
  const e = (ts: number, over: Record<string, unknown> = {}) =>
    ({ ts, user: 'Siti', bookId: 'A1', colLabel: 'TENTANG', key: 'tentang', ri: 0, newVal: 'x', ...over })

  const raw = {
    A1: { '0': { p1: e(100), p2: e(500, { user: 'Budi' }) }, '2': { p3: e(300) } },
    A2: [{ p4: e(400, { colLabel: '', key: 'noDitetapkan' }) }, { p5: e(200) }],
    A5: { '1': { p6: e(600, { bookId: undefined }) } },
  }

  it('urut ts menurun lintas buku dan memotong sesuai batas (default 5)', () => {
    const out = pickRecentActivities(raw)
    expect(out.map(a => a.ts)).toEqual([600, 500, 400, 300, 200])
    expect(pickRecentActivities(raw, 2).map(a => a.ts)).toEqual([600, 500])
    expect(pickRecentActivities(raw, 0)).toEqual([])
  })

  it('bookId dari entri, cadangan kunci buku; user dan label punya cadangan', () => {
    const out = pickRecentActivities(raw, 10)
    expect(out.find(a => a.ts === 600)!.bookId).toBe('A5')
    expect(out.find(a => a.ts === 500)!.user).toBe('Budi')
    expect(out.find(a => a.ts === 400)!.colLabel).toBe('noDitetapkan')
    expect(pickRecentActivities({ A1: { '0': { p: { ts: 5 } } } })[0]).toMatchObject({ user: 'Pengguna', colLabel: '', bookId: 'A1' })
  })

  it('entri tanpa ts valid dilewati; data rusak tidak melempar; id unik', () => {
    const messy = {
      A1: { '0': { a: { user: 'x' }, b: { ts: 'abc' }, c: null, d: e(50) }, '1': 'bukan-objek' },
      A2: null, A3: 7,
    }
    expect(pickRecentActivities(messy).map(a => a.ts)).toEqual([50])
    for (const bad of [null, undefined, 'x', 3, []]) expect(pickRecentActivities(bad)).toEqual([])
    const ids = pickRecentActivities(raw, 10).map(a => a.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('ts sama → urutan stabil (berdasarkan id)', () => {
    const tie = { A1: { '0': { b: e(10), a: e(10) } } }
    expect(pickRecentActivities(tie).map(a => a.id)).toEqual(['A1/a', 'A1/b'])
  })
})
