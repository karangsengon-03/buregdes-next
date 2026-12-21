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
