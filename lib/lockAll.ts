// ─────────────────────────────────────────────
// BuRegDes Next — lib/lockAll.ts
// Kunci SEMUA baris (semua buku) pada satu tahun dalam satu operasi.
// Dipakai tombol di Pengaturan, supaya tidak perlu mengunci baris satu per satu.
//
// Langkah:
//  1. Baris lama yang belum punya rowUid diberi rowUid (transaksi atomik per buku).
//  2. Semua baris yang BERISI (minimal satu kolom isian terisi) dikunci; baris kosong dilewati, dengan kunci `${bookId}__${rowUid}`.
//  3. Kunci lama berbasis posisi (`A1__3`) dibuang — sudah tidak dipakai & tidak lagi dapat
//     dipercaya (pernah bergeser saat baris dihapus).
// Ditulis lewat SATU update multi-path (atomik di sisi server).
// ─────────────────────────────────────────────

import { ref, get, update, runTransaction } from 'firebase/database'
import { db } from '@/lib/firebase'
import { BOOKS } from '@/constants/books'
import { parseRows, backfillRowUids, isRowFilled } from '@/lib/rows'
import { lockKey, isLegacyLockKey } from '@/lib/lockKeys'

export interface LockAllResult {
  locked: number
  perBook: Record<string, number>
  legacyRemoved: number
}

/** Murni: rencana penulisan lockedRows dari data semua buku + peta lockedRows saat ini. */
export function planLockAll(
  rowsByBook: Record<string, Array<{ rowUid?: string }>>,
  currentLocks: Record<string, unknown>,
): { updates: Record<string, true | null>; result: LockAllResult } {
  const updates: Record<string, true | null> = {}
  const perBook: Record<string, number> = {}
  let locked = 0
  for (const [bookId, rows] of Object.entries(rowsByBook)) {
    perBook[bookId] = 0
    for (const r of rows) {
      if (!r.rowUid || !isRowFilled(r)) continue   // baris kosong (belum diisi) tidak ikut dikunci
      updates[lockKey(bookId, r.rowUid)] = true
      perBook[bookId]++
      locked++
    }
  }
  let legacyRemoved = 0
  for (const k of Object.keys(currentLocks)) {
    if (isLegacyLockKey(k)) { updates[k] = null; legacyRemoved++ }
  }
  return { updates, result: { locked, perBook, legacyRemoved } }
}

export async function lockAllRows(year: string): Promise<LockAllResult> {
  const rowsByBook: Record<string, Array<{ rowUid?: string }>> = {}
  for (const book of BOOKS) {
    const path = ref(db, `data/${year}/tableData/${book.id}`)
    await runTransaction(path, (current) => {
      if (!current || typeof current !== 'object') return undefined
      const { next, changed } = backfillRowUids(current as Record<string, Record<string, unknown>>)
      return changed ? next : undefined
    })
    rowsByBook[book.id] = parseRows((await get(path)).val())
  }
  const lockedRef = ref(db, `data/${year}/lockedRows`)
  const current = ((await get(lockedRef)).val() ?? {}) as Record<string, unknown>
  const { updates, result } = planLockAll(rowsByBook, current)
  if (Object.keys(updates).length > 0) await update(lockedRef, updates)
  return result
}
