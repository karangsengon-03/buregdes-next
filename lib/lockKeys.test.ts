import { describe, it, expect } from 'vitest'
import { lockKey, isLegacyLockKey, planLockMigration } from './lockKeys'
import { compactRows } from './rows'
import type { BookRow } from '@/types'

const rows = (uids: (string | undefined)[]): BookRow[] =>
  uids.map((u, i) => ({ no: String(i + 1), _id: String(i), rowUid: u }))

describe('lockKeys', () => {
  it('lockKey & isLegacyLockKey', () => {
    expect(lockKey('A1', 'rabc')).toBe('A1__rabc')
    expect(isLegacyLockKey('A1__3')).toBe(true)
    expect(isLegacyLockKey('A1__rabc')).toBe(false)
    expect(isLegacyLockKey('A2__3', 'A1')).toBe(false)
  })

  it('planLockMigration menerjemahkan posisi → rowUid dan menghapus kunci lama', () => {
    const plan = planLockMigration({ A1__1: true, A2__0: true }, 'A1', rows(['ra', 'rb', 'rc']))
    expect(plan).toEqual({ A1__1: null, A1__rb: true })
  })

  it('planLockMigration null bila tidak ada kunci lama atau ada baris tanpa rowUid', () => {
    expect(planLockMigration({ A1__rb: true }, 'A1', rows(['ra', 'rb']))).toBeNull()
    expect(planLockMigration({ A1__0: true }, 'A1', rows(['ra', undefined]))).toBeNull()
  })

  it('BUG-01: kunci baris tetap menempel pada barisnya setelah baris di atasnya dihapus', () => {
    const cur = {
      '0': { no: '1', rowUid: 'ra' },
      '1': { no: '2', rowUid: 'rb' },
      '2': { no: '3', rowUid: 'rc' },
    }
    const locked = { [lockKey('A1', 'rc')]: true }
    const after = compactRows(cur, '0')
    const uids = Object.values(after).map(r => r.rowUid as string)
    expect(uids.map(u => !!locked[lockKey('A1', u)])).toEqual([false, true])
  })
})

import { planLockAll } from './lockAll'

describe('planLockAll', () => {
  it('mengunci semua baris berisi & ber-rowUid di semua buku & membuang kunci lama berbasis posisi', () => {
    const { updates, result } = planLockAll(
      { A1: [{ rowUid: 'ra', x: 'a' }, { rowUid: 'rb', x: 'b' }], A2: [{ rowUid: 'rc', x: 'c' }, {}] } as never,
      { A1__0: true, A1__rz: true, A3__5: true },
    )
    expect(updates).toEqual({ A1__ra: true, A1__rb: true, A2__rc: true, A1__0: null, A3__5: null })
    expect(result).toEqual({ locked: 3, perBook: { A1: 2, A2: 1 }, legacyRemoved: 2 })
  })
})

describe('planLockAll — baris kosong', () => {
  it('hanya baris BERISI yang dikunci; baris kosong (tanpa isian) dilewati; kunci posisi lama dibuang', () => {
    const { updates, result } = planLockAll({
      A6: [
        { rowUid: 'r1', no: 1, uraian: 'Undangan' } as never,
        { rowUid: 'r2', no: 2 } as never,
        { rowUid: 'r3', no: 3, uraian: ' ' } as never,
        { rowUid: 'r4', no: 4, nomor: '004' } as never,
      ],
    }, { A6__7: true })
    expect(updates).toEqual({ A6__r1: true, A6__r4: true, A6__7: null })
    expect(result.locked).toBe(2)
    expect(result.perBook.A6).toBe(2)
  })
})
