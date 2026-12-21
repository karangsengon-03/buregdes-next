// Tes lib/overview.ts — parser tanggal K3 + hitungan per bulan.
import { describe, it, expect } from 'vitest'
import { BOOKS } from '@/constants/books'
import {
  parseDateParts, pickPrimaryDateColumn, countEntriesByMonth, currentMonthIndex, MONTH_LABELS,
} from '@/lib/overview'
import type { BookRow } from '@/types'

describe('parseDateParts (K3)', () => {
  it('ISO yyyy-mm-dd', () => {
    expect(parseDateParts('2026-01-15')).toEqual({ y: 2026, m: 1, d: 15 })
  })
  it('dd-mm-yyyy dan dd/mm/yyyy', () => {
    expect(parseDateParts('15-01-2026')).toEqual({ y: 2026, m: 1, d: 15 })
    expect(parseDateParts('15/01/2026')).toEqual({ y: 2026, m: 1, d: 15 })
  })
  it('hari/bulan satu digit diterima', () => {
    expect(parseDateParts('5/3/2026')).toEqual({ y: 2026, m: 3, d: 5 })
    expect(parseDateParts('2026-3-5')).toEqual({ y: 2026, m: 3, d: 5 })
  })
  it('beberapa tanggal dalam satu sel → yang PERTAMA', () => {
    expect(parseDateParts('15/01/2026 dan 20/01/2026')).toEqual({ y: 2026, m: 1, d: 15 })
    expect(parseDateParts('2026-02-03, 2026-01-01')).toEqual({ y: 2026, m: 2, d: 3 })
    expect(parseDateParts('s/d 10-04-2026 (diubah 2026-05-01)')).toEqual({ y: 2026, m: 4, d: 10 })
  })
  it('tanggal pertama tidak valid → lanjut ke kandidat valid berikutnya', () => {
    expect(parseDateParts('31/02/2026 lalu 01/03/2026')).toEqual({ y: 2026, m: 3, d: 1 })
  })
  it('kosong / bukan tanggal / format tak dikenal → null', () => {
    for (const v of [undefined, null, '', '   ', '—', 'abc', '15 Januari 2026', '26/01/15', 20260115, 0]) {
      expect(parseDateParts(v), String(v)).toBeNull()
    }
  })
  it('tanggal mustahil → null (bulan 13, 31 Feb, 29 Feb bukan kabisat)', () => {
    expect(parseDateParts('2026-13-01')).toBeNull()
    expect(parseDateParts('31/02/2026')).toBeNull()
    expect(parseDateParts('29/02/2025')).toBeNull()
    expect(parseDateParts('00/01/2026')).toBeNull()
  })
  it('29 Feb tahun kabisat valid', () => {
    expect(parseDateParts('29/02/2024')).toEqual({ y: 2024, m: 2, d: 29 })
  })
  it('angka yang menempel (bukan tanggal berdiri sendiri) ditolak', () => {
    expect(parseDateParts('12026-01-15')).toBeNull()
    expect(parseDateParts('2026-01-155')).toBeNull()
    expect(parseDateParts('115/01/2026')).toBeNull()
  })
  it('tahun di luar 1900–2100 ditolak', () => {
    expect(parseDateParts('01/01/1899')).toBeNull()
    expect(parseDateParts('01/01/2101')).toBeNull()
  })
})

describe('pickPrimaryDateColumn', () => {
  it('kolom date pertama tiap buku', () => {
    const keys = Object.fromEntries(BOOKS.map(b => [b.id, pickPrimaryDateColumn(b.cols)?.k]))
    expect(keys).toEqual({
      A1: 'tglDitetapkan', A2: 'tglDitetapkan', A3: 'tglDitetapkan',
      A4: 'tglDitetapkan', A5: 'tanggal', A6: 'tanggal',
    })
  })
  it('tanpa kolom date → undefined', () => {
    expect(pickPrimaryDateColumn([{ k: 'no', l: 'No', ro: true }, { k: 'x', l: 'X' }])).toBeUndefined()
  })
})

const row = (no: number, tgl?: string): BookRow => ({ no, _id: String(no - 1), tgl })

describe('countEntriesByMonth', () => {
  const rows = [
    row(1, '2026-01-15'), row(2, '20/01/2026'), row(3, '2026-03-02'),
    row(4, '2025-12-30'),            // tahun lain
    row(5, ''), row(6, 'bukan tanggal'), row(7, undefined),
  ]
  it('menghitung per bulan di tahun yang diminta', () => {
    const r = countEntriesByMonth(rows, 'tgl', '2026')
    expect(r.months).toEqual([2, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0])
    expect(r.otherYear).toBe(1)
    expect(r.unreadable).toBe(3)
    expect(r.total).toBe(7)
  })
  it('invarian: bulan + tahun lain + tak terbaca = total', () => {
    for (const y of ['2024', '2025', '2026', '2099']) {
      const r = countEntriesByMonth(rows, 'tgl', y)
      expect(r.months.reduce((a, b) => a + b, 0) + r.otherYear + r.unreadable).toBe(r.total)
    }
  })
  it('tahun boleh berupa angka; tanpa baris → semua nol', () => {
    expect(countEntriesByMonth(rows, 'tgl', 2025).months[11]).toBe(1)
    expect(countEntriesByMonth([], 'tgl', '2026')).toEqual({ months: Array(12).fill(0), total: 0, unreadable: 0, otherYear: 0 })
  })
})

describe('currentMonthIndex', () => {
  it('bulan berjalan hanya bila tahun yang dilihat = tahun sekarang', () => {
    const now = new Date(2026, 9, 28) // 28 Okt 2026
    expect(currentMonthIndex('2026', now)).toBe(9)
    expect(currentMonthIndex('2025', now)).toBe(-1)
    expect(currentMonthIndex(2027, now)).toBe(-1)
  })
  it('label bulan 12 dan berurutan', () => {
    expect(MONTH_LABELS).toHaveLength(12)
    expect(MONTH_LABELS[0]).toBe('Jan')
    expect(MONTH_LABELS[11]).toBe('Des')
  })
})
