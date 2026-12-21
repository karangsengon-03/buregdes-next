// ─────────────────────────────────────────────
// BuRegDes Next — lib/rows.ts
// Fungsi MURNI untuk data baris buku (tanpa Firebase) supaya bisa
// dites terisolasi. Dipakai oleh hooks/useBookData.ts dan ExportModal.
// ─────────────────────────────────────────────

import type { BookRow } from '@/types'

/** Id acak pendek untuk rowUid — unik di konteks satu buku/tahun. Selalu diawali huruf "r" (kunci kunci-baris lama murni angka). */
export function makeRowUid(): string {
  return `r${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`
}

type RawRow = Record<string, string | number | undefined>

/**
 * Ubah nilai snapshot RTDB (array ATAU object berindeks) menjadi BookRow[]
 * terurut menurut kolom `no`. `_id` = kunci array di RTDB.
 */
export function parseRows(raw: unknown): BookRow[] {
  if (!raw || typeof raw !== 'object') return []
  return Object.entries(raw as Record<string, RawRow>)
    .filter(([, val]) => val && typeof val === 'object')
    .map(([idx, val]) => ({ ...val, _id: idx } as BookRow))
    .sort((a, b) => Number(a.no) - Number(b.no))
}

/** Indeks berikutnya untuk baris baru = kunci numerik terbesar + 1 (aman terhadap lubang). */
export function nextIndexOf(current: Record<string, unknown>): number {
  let max = -1
  for (const k of Object.keys(current)) {
    const n = Number(k)
    if (Number.isInteger(n) && n > max) max = n
  }
  return max + 1
}

/** Hapus baris `rowId`, urutkan, dan nomori ulang (`no` = 1..n). rowUid & field lain dipertahankan. */
export function compactRows(
  current: Record<string, Record<string, unknown>>,
  rowId: string,
): Record<string, Record<string, unknown>> {
  const remaining = Object.entries(current)
    .filter(([idx, row]) => idx !== rowId && row && typeof row === 'object')
    .sort(([a], [b]) => Number(a) - Number(b))

  const out: Record<string, Record<string, unknown>> = {}
  remaining.forEach(([, row], i) => {
    out[i] = { ...row, no: String(i + 1) }
  })
  return out
}

/**
 * Beri rowUid pada baris yang belum punya (data lama). Mengembalikan
 * { next, changed }. `next` adalah objek BARU; input tidak dimutasi.
 */
export function backfillRowUids(
  current: Record<string, Record<string, unknown>>,
  uidFactory: () => string = makeRowUid,
): { next: Record<string, Record<string, unknown>>; changed: boolean } {
  let changed = false
  const next: Record<string, Record<string, unknown>> = {}
  for (const [idx, row] of Object.entries(current)) {
    if (row && typeof row === 'object' && !row.rowUid) {
      next[idx] = { ...row, rowUid: uidFactory() }
      changed = true
    } else {
      next[idx] = row
    }
  }
  return { next, changed }
}
