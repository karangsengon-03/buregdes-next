// ─────────────────────────────────────────────
// Registra Desa — lib/bookView.ts (Fase 4)
// Fungsi MURNI untuk halaman buku (tanpa React/Firebase):
//  · K1 — indeks ASLI baris. Kunci baris tersimpan `{bookId}__{indeksAsli}`
//    (hooks/useLock.ts) dan riwayat memakai `ri` yang sama, jadi status/
//    toggle kunci HARUS memakai posisi baris di daftar penuh — bukan posisi
//    di daftar yang sedang difilter (bug lama).
//  · filter cepat Semua/Terkunci, hitungan "Terkunci", kolom judul kartu,
//    warna buku, riwayat per baris, format waktu relatif.
// ─────────────────────────────────────────────

import type { BookColumn, BookRow } from '@/types'
import { isRowFilled } from '@/lib/rows'
import type { HistoryEntry } from '@/hooks/useHistory'

export type LockFilter = 'all' | 'locked'

/** Peta `_id` → posisi baris di daftar PENUH (sama dengan `rows.findIndex(r => r._id === id)`). */
export function buildOriginalIndexMap(rows: BookRow[]): Map<string, number> {
  const map = new Map<string, number>()
  rows.forEach((r, i) => { if (r._id !== undefined && !map.has(r._id)) map.set(r._id, i) })
  return map
}

/** Indeks asli satu baris; -1 bila baris tidak ada di daftar penuh. */
export function originalIndexOf(map: Map<string, number>, row: BookRow): number {
  return row._id === undefined ? -1 : (map.get(row._id) ?? -1)
}

/**
 * Baris terkunci = kunci buku aktif (hanya A.1–A.4, ditentukan pemanggil)
 * ATAU kunci per-baris pada indeks ASLI.
 */
export function isEffectivelyLocked(
  bookLocked: boolean, rowLockedAt: (origIdx: number) => boolean, origIdx: number,
): boolean {
  return bookLocked || (origIdx >= 0 && rowLockedAt(origIdx))
}

/** Terapkan filter cepat. 'all' mengembalikan daftar apa adanya. */
export function filterByLock(
  rows: BookRow[], filter: LockFilter, indexMap: Map<string, number>,
  bookLocked: boolean, rowLockedAt: (origIdx: number) => boolean,
): BookRow[] {
  if (filter === 'all') return rows
  return rows.filter(r => isEffectivelyLocked(bookLocked, rowLockedAt, originalIndexOf(indexMap, r)))
}

/** Jumlah baris terkunci: seluruh baris bila kunci buku aktif, selain itu yang terkunci per-baris. */
export function countLockedRows(
  allRows: BookRow[], bookLocked: boolean, rowLockedAt: (origIdx: number) => boolean,
): number {
  let n = 0
  for (let i = 0; i < allRows.length; i++) {
    if (!isRowFilled(allRows[i])) continue          // baris kosong tidak dihitung
    if (bookLocked || rowLockedAt(i)) n++
  }
  return n
}

/** Kolom judul kartu: `tentang` (A.1–A.4) / `uraian` (A.5–A.6); cadangan: kolom teks non-baca-saja pertama. */
export function pickTitleColumn(cols: BookColumn[]): BookColumn | undefined {
  for (const key of ['tentang', 'uraian']) {
    const c = cols.find(col => col.k === key && !col.ro)
    if (c) return c
  }
  return cols.find(c => !c.ro && (c.type === undefined || c.type === 'text'))
}

/** 'A1' → 'var(--book-a1)' (warna buku dari token CSS). */
export function bookColorVar(bookId: string): string {
  return `var(--book-${bookId.toLowerCase()})`
}

/**
 * Riwayat satu baris (terbaru di atas).
 * Fase 7 (B22): bila entri DAN baris sama-sama punya `rowUid` (id stabil, lihat
 * useBookData/useHistory), dicocokkan lewat rowUid — tetap benar walau baris lain
 * dihapus sehingga posisi (`ri`) bergeser. Bila salah satunya tak punya rowUid
 * (data lama), dicocokkan lewat POSISI seperti sebelumnya (perilaku warisan).
 */
export function entriesForRow(entries: HistoryEntry[], rows: BookRow[], row: BookRow): HistoryEntry[] {
  return entries
    .filter(e => (e.rowUid && row.rowUid
      ? e.rowUid === row.rowUid
      : e.ri !== null && rows[e.ri]?._id === row._id))
    .sort((a, b) => b.ts - a.ts)
}

/** "baru saja" / "N mnt lalu" / "N jam lalu" / tanggal pendek — selaras HistoryDrawer. */
export function formatRelativeTime(ts: number, now: number = Date.now()): string {
  if (!ts) return '—'
  const diff = now - ts
  if (diff < 60_000)     return 'baru saja'
  if (diff < 3_600_000)  return `${Math.floor(diff / 60_000)} mnt lalu`
  if (diff < 86_400_000) return `${Math.floor(diff / 3_600_000)} jam lalu`
  return new Date(ts).toLocaleDateString('id-ID', {
    day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit',
  })
}
