import { describe, it, expect } from 'vitest'
import { parseAuditFeed, parseLegacyHistory, mergeAudit, normalizeAudit, describeAction } from './audit'

const fb = { bookId: 'A1', year: '2026' }

describe('audit', () => {
  it('normalizeAudit memberi default aman & menolak non-objek', () => {
    expect(normalizeAudit('k', 'x', fb)).toBeNull()
    const e = normalizeAudit('k', { action: 'delete', ts: 5, snapshot: { no: '1', a: 'b' } }, fb)!
    expect(e.action).toBe('delete')
    expect(e.user).toBe('Pengguna')
    expect(e.snapshot).toEqual({ no: '1', a: 'b' })
    expect(e.legacy).toBe(false)
    expect(normalizeAudit('k', { action: 'aneh' }, fb)!.action).toBe('edit')
  })

  it('parseAuditFeed mengurutkan terbaru dulu', () => {
    const out = parseAuditFeed({ a: { ts: 1 }, b: { ts: 3 }, c: { ts: 2 } }, fb)
    expect(out.map(e => e._pushKey)).toEqual(['b', 'c', 'a'])
    expect(parseAuditFeed(null, fb)).toEqual([])
  })

  it('parseLegacyHistory menandai legacy dan membawa indeks baris', () => {
    const out = parseLegacyHistory({ '3': { p1: { ts: 1, key: 'x', newVal: 'v' } } }, 'A1', '2026')
    expect(out).toHaveLength(1)
    expect(out[0].legacy).toBe(true)
    expect(out[0].ri).toBe(3)
    expect(out[0].action).toBe('edit')
  })

  it('mergeAudit menggabung & membatasi jumlah', () => {
    const a = parseAuditFeed({ a: { ts: 1 }, b: { ts: 4 } }, fb)
    const b = parseLegacyHistory([{ p: { ts: 2 } }, { q: { ts: 3 } }], 'A1', '2026')
    expect(mergeAudit(a, b).map(e => e.ts)).toEqual([4, 3, 2, 1])
    expect(mergeAudit(a, b, 2)).toHaveLength(2)
  })

  it('describeAction', () => {
    expect(describeAction({ action: 'add' } as never)).toBe('Baris ditambahkan')
    expect(describeAction({ action: 'edit', colLabel: 'Nama', key: 'n' } as never)).toBe('Nama')
  })
})
