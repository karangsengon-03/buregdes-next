// ─────────────────────────────────────────────
// BuRegDes Next — lib/lockKeys.ts
// Kunci baris disimpan di data/{tahun}/lockedRows dengan kunci
//   `${bookId}__${rowUid}`
// (v1.3.0). Sebelumnya `${bookId}__${indeksPosisi}` — kunci bergeser
// kalau ada baris lain dihapus. rowUid selalu diawali "r" sehingga
// kunci lama (hanya angka) mudah dikenali dan dimigrasikan.
// ─────────────────────────────────────────────

import type { BookRow } from '@/types'

export function lockKey(bookId: string, rowUid: string): string {
  return `${bookId}__${rowUid}`
}

export function isLegacyLockKey(key: string, bookId?: string): boolean {
  const m = /^([A-Za-z]\d+)__(\d+)$/.exec(key)
  if (!m) return false
  return bookId === undefined || m[1] === bookId
}

/**
 * Rencana migrasi kunci lama (posisi) → baru (rowUid) untuk satu buku.
 * Mengembalikan objek siap pakai untuk `update(ref(db, '.../lockedRows'), plan)`,
 * atau null kalau tidak ada yang perlu dimigrasikan / data belum siap
 * (ada baris tanpa rowUid).
 *
 * `rows` HARUS terurut seperti saat kunci lama dibuat (terurut `no`; indeks
 * = posisi di daftar penuh).
 */
export function planLockMigration(
  lockedRows: Record<string, unknown>,
  bookId: string,
  rows: BookRow[],
): Record<string, true | null> | null {
  const legacy = Object.keys(lockedRows).filter(k => isLegacyLockKey(k, bookId))
  if (legacy.length === 0) return null
  if (rows.some(r => !r.rowUid)) return null

  const plan: Record<string, true | null> = {}
  for (const key of legacy) {
    const idx = Number(key.split('__')[1])
    plan[key] = null
    const row = rows[idx]
    if (row?.rowUid) plan[lockKey(bookId, row.rowUid)] = true
  }
  return plan
}
