import { describe, it, expect } from 'vitest'
import { compactRows, backfillRowUids, nextIndexOf, parseRows, makeRowUid, isRowFilled } from './rows'

describe('rows', () => {
  it('makeRowUid selalu diawali "r" dan unik', () => {
    const a = makeRowUid(), b = makeRowUid()
    expect(a).toMatch(/^r/)
    expect(a).not.toBe(b)
  })

  it('compactRows menghapus baris, menomori ulang, dan mempertahankan rowUid', () => {
    const cur = {
      '0': { no: '1', rowUid: 'ra', x: 'a' },
      '1': { no: '2', rowUid: 'rb', x: 'b' },
      '2': { no: '3', rowUid: 'rc', x: 'c' },
    }
    const out = compactRows(cur, '1')
    expect(Object.keys(out)).toEqual(['0', '1'])
    expect(out['0']).toMatchObject({ no: '1', rowUid: 'ra' })
    expect(out['1']).toMatchObject({ no: '2', rowUid: 'rc' })
    expect(cur['1']).toBeDefined() // input tidak dimutasi
  })

  it('nextIndexOf aman terhadap lubang', () => {
    expect(nextIndexOf({})).toBe(0)
    expect(nextIndexOf({ '0': {}, '5': {} })).toBe(6)
  })

  it('backfillRowUids hanya mengisi baris tanpa rowUid', () => {
    let n = 0
    const { next, changed } = backfillRowUids(
      { '0': { no: '1' }, '1': { no: '2', rowUid: 'rkeep' } },
      () => `rnew${++n}`,
    )
    expect(changed).toBe(true)
    expect(next['0'].rowUid).toBe('rnew1')
    expect(next['1'].rowUid).toBe('rkeep')
    expect(backfillRowUids(next).changed).toBe(false)
  })

  it('parseRows mengurutkan menurut no dan memberi _id', () => {
    const rows = parseRows({ '0': { no: '2' }, '1': { no: '1' } })
    expect(rows.map(r => r.no)).toEqual(['1', '2'])
    expect(rows[0]._id).toBe('1')
    expect(parseRows(null)).toEqual([])
  })
})

import { parseNo, compareNo, suffixOf, suffixIndex, nextSubLabel, insertSubRow, nextMainNo } from './rows'

describe('sub-nomor (200a, 200b, …)', () => {
  it('parseNo / suffixOf / suffixIndex', () => {
    expect(parseNo('200a')).toEqual({ base: 200, suffix: 'a' })
    expect(parseNo(7)).toEqual({ base: 7, suffix: '' })
    expect(parseNo('x').base).toBe(Infinity)
    expect(suffixOf(1)).toBe('a'); expect(suffixOf(26)).toBe('z'); expect(suffixOf(27)).toBe('aa')
    expect(suffixIndex('aa')).toBe(27)
  })

  it('urutan: 200 < 200a < 200b < 201', () => {
    const rows = parseRows({ '0': { no: '201' }, '1': { no: '200b' }, '2': { no: '200' }, '3': { no: '200a' } })
    expect(rows.map(r => r.no)).toEqual(['200', '200a', '200b', '201'])
    expect(compareNo('9', '10')).toBeLessThan(0)
  })

  it('nextSubLabel: a pertama, lalu b; error bila nomor tidak ada', () => {
    expect(nextSubLabel([{ no: '200' }], 200)).toEqual({ label: '200a' })
    expect(nextSubLabel([{ no: '200' }, { no: '200a' }], 200)).toEqual({ label: '200b' })
    expect(nextSubLabel([{ no: '1' }], 200)).toEqual({ error: 'not-found' })
    expect(nextSubLabel([{ no: '5a' }], 5)).toEqual({ error: 'not-found' }) // tanpa baris utama
  })

  it('insertSubRow menyisipkan setelah kelompok & tidak mengubah label lain', () => {
    const cur = {
      '0': { no: '199', rowUid: 'r1' },
      '1': { no: '200', rowUid: 'r2' },
      '2': { no: '201', rowUid: 'r3' },
    }
    const res = insertSubRow(cur, 200, { rowUid: 'rnew' })
    if ('error' in res) throw new Error('unexpected')
    expect(res.label).toBe('200a')
    expect(Object.values(res.next).map(r => r.no)).toEqual(['199', '200', '200a', '201'])
    const res2 = insertSubRow(res.next, 200, { rowUid: 'rnew2' })
    if ('error' in res2) throw new Error('unexpected')
    expect(Object.values(res2.next).map(r => r.no)).toEqual(['199', '200', '200a', '200b', '201'])
    expect(Object.keys(res2.next)).toEqual(['0', '1', '2', '3', '4'])
    expect('error' in insertSubRow(cur, 999, {})).toBe(true)
  })

  it('compactRows: sub-nomor ikut nomor utama yang baru', () => {
    const cur = {
      '0': { no: '1', rowUid: 'a' },
      '1': { no: '2', rowUid: 'b' },
      '2': { no: '2a', rowUid: 'c' },
      '3': { no: '3', rowUid: 'd' },
    }
    const out = compactRows(cur, '0')
    expect(Object.values(out).map(r => r.no)).toEqual(['1', '1a', '2'])
    expect(Object.values(out).map(r => r.rowUid)).toEqual(['b', 'c', 'd'])
  })

  it('compactRows: hapus baris utama → sub-nomor pertama naik jadi baris utama', () => {
    const cur = {
      '0': { no: '1', rowUid: 'a' },
      '1': { no: '2', rowUid: 'b' },
      '2': { no: '2a', rowUid: 'c' },
      '3': { no: '2b', rowUid: 'd' },
      '4': { no: '3', rowUid: 'e' },
    }
    const out = compactRows(cur, '1')
    expect(Object.values(out).map(r => r.no)).toEqual(['1', '2', '2a', '3'])
    expect(Object.values(out).map(r => r.rowUid)).toEqual(['a', 'c', 'd', 'e'])
  })

  it('nextMainNo memakai angka utama terbesar (bukan jumlah baris)', () => {
    expect(nextMainNo({ '0': { no: '1' }, '1': { no: '1a' }, '2': { no: '2' } })).toBe(3)
    expect(nextMainNo({})).toBe(1)
  })
})

describe('isRowFilled', () => {
  it('baris hanya No/rowUid/_id → kosong', () => {
    expect(isRowFilled({ _id: '0', no: 1, rowUid: 'r1' })).toBe(false)
    expect(isRowFilled({ no: '200a', rowUid: 'r1', uraian: '', ket: '   ' })).toBe(false)
  })
  it('satu kolom isian terisi → berisi (teks atau angka, termasuk 0)', () => {
    expect(isRowFilled({ no: 1, uraian: 'Undangan' })).toBe(true)
    expect(isRowFilled({ no: 1, jumlah: 0 })).toBe(true)
  })
  it('bukan objek → kosong', () => {
    for (const v of [null, undefined, 'x', 5, []]) expect(isRowFilled(v)).toBe(false)
  })
})
