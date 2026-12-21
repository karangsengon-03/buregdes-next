import { describe, it, expect } from 'vitest'
import { compactRows, backfillRowUids, nextIndexOf, parseRows, makeRowUid } from './rows'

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
