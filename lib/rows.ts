// ─────────────────────────────────────────────
// BuRegDes Next — lib/rows.ts
// Fungsi MURNI untuk data baris buku (tanpa Firebase) supaya bisa
// dites terisolasi. Dipakai oleh hooks/useBookData.ts dan ExportModal.
// ─────────────────────────────────────────────

import type { BookRow } from '@/types'

/** Field yang BUKAN isian pengguna: id internal, nomor urut (otomatis), rowUid. */
const NON_CONTENT_KEYS = new Set(['_id', 'no', 'rowUid'])

/**
 * Baris "berisi" = minimal satu kolom isian (selain No/rowUid) terisi teks/angka bukan-kosong.
 * Baris yang baru ditambahkan tapi belum diisi TIDAK dihitung sebagai entri dan tidak ikut
 * "Kunci Semua Baris".
 */
export function isRowFilled(row: unknown): boolean {
  if (!row || typeof row !== 'object') return false
  for (const [k, v] of Object.entries(row as Record<string, unknown>)) {
    if (NON_CONTENT_KEYS.has(k)) continue
    if (typeof v === 'number') return true
    if (typeof v === 'string' && v.trim() !== '') return true
  }
  return false
}

/** Id acak pendek untuk rowUid — unik di konteks satu buku/tahun. Selalu diawali huruf "r" (kunci kunci-baris lama murni angka). */
export function makeRowUid(): string {
  return `r${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`
}

type RawRow = Record<string, string | number | undefined>

// ── Nomor baris & sub-nomor (200, 200a, 200b, …) ─────────────────────
// `no` disimpan sebagai teks. Baris utama = angka saja ("200"); baris
// sub-nomor = angka + huruf ("200a", "200b", … "200z", "200aa").
// Urutan tampil: angka dulu, lalu huruf (200 < 200a < 200b < 201).

export interface ParsedNo { base: number; suffix: string }

/** "200a" → {base:200, suffix:'a'}. Tidak valid → base = Infinity (diurutkan paling akhir). */
export function parseNo(no: unknown): ParsedNo {
  const m = /^\s*(\d+)\s*([A-Za-z]*)\s*$/.exec(String(no ?? ''))
  if (!m) return { base: Infinity, suffix: '' }
  return { base: Number(m[1]), suffix: m[2].toLowerCase() }
}

/** '' → 0, 'a' → 1, 'z' → 26, 'aa' → 27 (bijektif basis-26). */
export function suffixIndex(suffix: string): number {
  let n = 0
  for (const ch of suffix) n = n * 26 + (ch.charCodeAt(0) - 96)
  return n
}

/** 1 → 'a', 26 → 'z', 27 → 'aa'. */
export function suffixOf(index: number): string {
  let n = index, out = ''
  while (n > 0) { n--; out = String.fromCharCode(97 + (n % 26)) + out; n = Math.floor(n / 26) }
  return out
}

export const MAX_SUB_LETTERS = 26

export function compareNo(a: unknown, b: unknown): number {
  const pa = parseNo(a), pb = parseNo(b)
  if (pa.base !== pb.base) return pa.base < pb.base ? -1 : 1
  return suffixIndex(pa.suffix) - suffixIndex(pb.suffix)
}

/** Angka utama berikutnya untuk baris biasa = angka utama terbesar + 1 (fallback: jumlah baris + 1). */
export function nextMainNo(current: Record<string, unknown>): number {
  let max = 0
  let any = false
  for (const row of Object.values(current)) {
    if (!row || typeof row !== 'object') continue
    const { base } = parseNo((row as Record<string, unknown>).no)
    if (Number.isFinite(base)) { any = true; if (base > max) max = base }
  }
  return any ? max + 1 : Object.keys(current).length + 1
}

/**
 * Ubah nilai snapshot RTDB (array ATAU object berindeks) menjadi BookRow[]
 * terurut menurut kolom `no`. `_id` = kunci array di RTDB.
 */
export function parseRows(raw: unknown): BookRow[] {
  if (!raw || typeof raw !== 'object') return []
  return Object.entries(raw as Record<string, RawRow>)
    .filter(([, val]) => val && typeof val === 'object')
    .map(([idx, val]) => ({ ...val, _id: idx } as BookRow))
    .sort((a, b) => compareNo(a.no, b.no))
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

/**
 * Hapus baris `rowId`, urutkan menurut posisi, dan nomori ulang.
 * Baris utama → 1..n berurutan. Sub-nomor (200a, 200b) ikut nomor utamanya
 * yang baru (mis. 200 jadi 199 → 199a, 199b). Bila baris utama terhapus
 * tetapi sub-nomornya masih ada, sub-nomor PERTAMA naik jadi baris utama
 * (hurufnya dilepas) dan sisanya mengikutinya. rowUid & field lain dipertahankan.
 */
export function compactRows(
  current: Record<string, Record<string, unknown>>,
  rowId: string,
): Record<string, Record<string, unknown>> {
  const remaining = Object.entries(current)
    .filter(([idx, row]) => idx !== rowId && row && typeof row === 'object')
    .sort(([a], [b]) => Number(a) - Number(b))
  return relabel(remaining.map(([, row]) => row))
}

/** Beri label `no` ulang pada daftar baris yang SUDAH terurut posisi (lihat compactRows). */
function relabel(ordered: Record<string, unknown>[]): Record<string, Record<string, unknown>> {
  const out: Record<string, Record<string, unknown>> = {}
  let counter = 0
  let groupBase: number | null = null
  let letters = 0
  ordered.forEach((row, i) => {
    const { base, suffix } = parseNo(row.no)
    let label: string
    if (suffix && groupBase === base && counter > 0) {
      letters++
      label = `${counter}${suffixOf(letters)}`
    } else {
      counter++
      groupBase = Number.isFinite(base) ? base : null
      letters = 0
      label = String(counter)
    }
    out[i] = { ...row, no: label }
  })
  return out
}

/** Label sub-nomor berikutnya untuk angka utama `base`, atau null bila baris utamanya tidak ada / sudah penuh (a–z). */
export function nextSubLabel(
  rows: Array<{ no: unknown }>, base: number,
): { label: string } | { error: 'not-found' | 'full' } {
  let hasMain = false
  let maxIdx = 0
  for (const r of rows) {
    const p = parseNo(r.no)
    if (p.base !== base) continue
    if (!p.suffix) hasMain = true
    else maxIdx = Math.max(maxIdx, suffixIndex(p.suffix))
  }
  if (!hasMain) return { error: 'not-found' }
  if (maxIdx >= MAX_SUB_LETTERS) return { error: 'full' }
  return { label: `${base}${suffixOf(maxIdx + 1)}` }
}

/**
 * Sisipkan baris sub-nomor tepat SETELAH baris terakhir dari kelompok nomor `base`.
 * Kunci array dinomori ulang 0..n-1; label `no` baris lain TIDAK berubah.
 */
export function insertSubRow(
  current: Record<string, Record<string, unknown>>,
  base: number,
  data: Record<string, unknown>,
): { next: Record<string, Record<string, unknown>>; label: string } | { error: 'not-found' | 'full' } {
  const ordered = Object.entries(current)
    .filter(([, row]) => row && typeof row === 'object')
    .sort(([a], [b]) => Number(a) - Number(b))
    .map(([, row]) => row)
  const res = nextSubLabel(ordered as Array<{ no: unknown }>, base)
  if ('error' in res) return res
  let lastPos = -1
  ordered.forEach((row, i) => { if (parseNo(row.no).base === base) lastPos = i })
  ordered.splice(lastPos + 1, 0, { ...data, no: res.label })
  const next: Record<string, Record<string, unknown>> = {}
  ordered.forEach((row, i) => { next[i] = row })
  return { next, label: res.label }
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
