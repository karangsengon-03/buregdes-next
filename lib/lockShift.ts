// ─────────────────────────────────────────────
// Registra Desa — lib/lockShift.ts (Fase 8, WP-A1 / D1)
//
// Kunci baris tersimpan di `data/{tahun}/lockedRows` sebagai `{buku}__{indeks}`
// (hooks/useLock.ts). Saat sebuah baris dihapus, `deleteRow` (hooks/useBookData.ts)
// memadatkan array `data/{tahun}/tableData/{buku}`: baris di bawahnya naik satu
// posisi, tetapi peta kunci TIDAK ikut berubah — kunci `A1__4` lalu menempel pada
// baris tetangganya. Ini bug WARISAN v1.x, bukan regresi redesain.
//
// Modul ini memperbaikinya TANPA menyentuh hook (berkas E1 dilarang diubah):
// setelah `deleteRow` sukses, halaman buku memanggil `applyLockShiftAfterDelete`,
// yang menggeser kunci milik buku itu dalam SATU transaksi pada `lockedRows`.
//
// · `shiftLocksAfterDelete` / `needsLockShift` — MURNI (tanpa Firebase), diuji langsung.
// · `applyLockShiftAfterDelete` — satu `runTransaction` pada `data/{tahun}/lockedRows`
//   (path & format kunci TIDAK berubah). Baca-ubah-tulis atomik untuk peta kunci;
//   pergeseran + penghapusan baris dua langkah terpisah (jendela milidetik) —
//   dicatat di CHANGELOG. Alternatif (transaksi pada `data/{tahun}`) ditolak
//   karena mengunduh seluruh tahun.
// ─────────────────────────────────────────────

import { ref, runTransaction } from 'firebase/database'
import { db } from '@/lib/firebase'

/** Peta kunci baris: `{buku}__{indeks}` → nilai (di RTDB: `true`). */
export type LockMap = Record<string, unknown>

// Hanya indeks desimal KANONIK (0, 1, 2, … tanpa nol di depan) yang dikenali —
// `isRowLocked` mencari kunci persis `${buku}__${indeks}`, jadi bentuk lain
// (mis. `A1__03`) memang tak pernah cocok dan dibiarkan apa adanya.
const LOCK_KEY_RE = /^([A-Za-z0-9]+)__(0|[1-9][0-9]*)$/

function isPlainObject(v: unknown): v is LockMap {
  return typeof v === 'object' && v !== null && !Array.isArray(v)
}

/**
 * Apakah ada kunci buku `bookId` pada indeks ≥ `deletedIndex`? (Hanya kunci
 * seperti itu yang berubah akibat penghapusan.) Murni.
 */
export function needsLockShift(locks: unknown, bookId: string, deletedIndex: number): boolean {
  if (!isPlainObject(locks)) return false
  for (const key of Object.keys(locks)) {
    const m = LOCK_KEY_RE.exec(key)
    if (m && m[1] === bookId && Number(m[2]) >= deletedIndex) return true
  }
  return false
}

/**
 * Peta kunci SETELAH baris berindeks `deletedIndex` pada buku `bookId` dihapus. Murni.
 *  · kunci `{bookId}__{deletedIndex}` dibuang (barisnya sudah tidak ada);
 *  · kunci `{bookId}__{i}` dengan i > deletedIndex → `{bookId}__{i-1}` (nilai dibawa apa adanya);
 *  · kunci i < deletedIndex tetap;
 *  · kunci buku lain dan bentuk kunci asing TIDAK disentuh;
 *  · hasil kosong → `null` (sama dengan `toggleRowLock`: node dihapus, bukan `{}`).
 * Objek masukan tidak diubah.
 */
export function shiftLocksAfterDelete(
  locks: LockMap | null | undefined, bookId: string, deletedIndex: number,
): LockMap | null {
  if (!isPlainObject(locks)) return null
  const next: LockMap = {}
  for (const [key, value] of Object.entries(locks)) {
    const m = LOCK_KEY_RE.exec(key)
    if (!m || m[1] !== bookId) { next[key] = value; continue }
    const i = Number(m[2])
    if (i === deletedIndex) continue
    next[i > deletedIndex ? `${bookId}__${i - 1}` : key] = value
  }
  return Object.keys(next).length > 0 ? next : null
}

/**
 * Terapkan pergeseran pada RTDB: satu transaksi pada `data/{tahun}/lockedRows`.
 * Tanpa kunci yang perlu digeser, nilai dikembalikan apa adanya (tidak ada
 * perubahan yang ditulis). Melempar bila transaksi gagal/tidak committed —
 * pemanggil (halaman buku) menangkapnya dan menampilkan peringatan; penghapusan
 * baris TIDAK dibatalkan.
 */
export async function applyLockShiftAfterDelete(
  bookId: string, year: string, deletedIndex: number,
): Promise<void> {
  const locksRef = ref(db, `data/${year}/lockedRows`)
  const result = await runTransaction(locksRef, (current) => {
    if (!needsLockShift(current, bookId, deletedIndex)) return current
    return shiftLocksAfterDelete(current as LockMap, bookId, deletedIndex)
  })
  if (!result.committed) {
    throw new Error('Transaksi pergeseran kunci baris tidak committed')
  }
}
