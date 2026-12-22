// ─────────────────────────────────────────────
// Registra Desa — lib/overview.ts (Fase 4; diperluas di Fase 6)
// Fungsi MURNI (tanpa React/Firebase) untuk ringkasan data buku:
//  · parser tanggal (K3): ISO yyyy-mm-dd, dd-mm-yyyy, dd/mm/yyyy;
//    sel berisi beberapa tanggal → diambil yang PERTAMA;
//  · kolom tanggal utama tiap buku = kolom `type:'date'` pertama;
//  · hitungan entri per bulan untuk satu tahun (grafik halaman buku).
// Tanggal yang tak terbaca TIDAK dibuang diam-diam: dihitung terpisah
// supaya UI bisa melaporkan "N entri tanpa tanggal terbaca".
//
// Fase 6 (Beranda) menambah, tetap MURNI (tanpa React/Firebase):
//  · parseBookRows / parseTableData — snapshot `data/{tahun}/tableData` →
//    baris per buku (pola yang sama dengan hooks/useBookData);
//  · aggregateMonthly — grafik "semua buku": jumlah countEntriesByMonth
//    tiap buku, plus laporan "tanpa tanggal terbaca" dan "di luar tahun" (B21);
//  · lockedCountsByBook / LOCKABLE_BOOK_IDS — hitungan "Terkunci" (definisi
//    Fase 4: kunci per-baris + semua baris A.1–A.4 bila kunci buku aktif);
//  · greetingForHour / formatLongDate — sapaan dan tanggal Beranda;
//  · pickRecentActivities — "Aktivitas terbaru" dari snapshot `history`.
// Sengaja tanpa regex lookbehind (Safari < 16.4 menolaknya saat parse).
// ─────────────────────────────────────────────

import type { BookColumn, BookRow } from '@/types'
import { isRowFilled } from '@/lib/rows'

export const MONTH_LABELS = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'] as const

export interface DateParts { y: number; m: number; d: number }

const MIN_YEAR = 1900
const MAX_YEAR = 2100

function daysInMonth(y: number, m: number): number {
  if (m === 2) return (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0 ? 29 : 28
  return [4, 6, 9, 11].includes(m) ? 30 : 31
}

function validParts(y: number, m: number, d: number): DateParts | null {
  if (y < MIN_YEAR || y > MAX_YEAR) return null
  if (m < 1 || m > 12) return null
  if (d < 1 || d > daysInMonth(y, m)) return null
  return { y, m, d }
}

/**
 * Ambil tanggal PERTAMA yang valid dari teks bebas. Format yang dikenali:
 * yyyy-mm-dd, dd-mm-yyyy, dd/mm/yyyy (hari/bulan boleh 1–2 digit).
 * Tidak terbaca / tanggal mustahil (31/02) → null.
 */
export function parseDateParts(raw: unknown): DateParts | null {
  if (raw === undefined || raw === null) return null
  const s = String(raw)
  if (!s.trim()) return null
  const re = /(\d{4})-(\d{1,2})-(\d{1,2})|(\d{1,2})[/-](\d{1,2})[/-](\d{4})/g
  let hit: RegExpExecArray | null
  while ((hit = re.exec(s)) !== null) {
    // batas angka: "12026-01-15" / "2026-01-155" bukan tanggal
    const before = hit.index > 0 ? s[hit.index - 1] : ''
    const after  = s[hit.index + hit[0].length] ?? ''
    if (/\d/.test(before) || /\d/.test(after)) continue
    const parts = hit[1]
      ? validParts(+hit[1], +hit[2], +hit[3])
      : validParts(+hit[6], +hit[5], +hit[4])
    if (parts) return parts
  }
  return null
}

/** Kolom tanggal utama = kolom bertipe date pertama; tanpa kolom date → undefined. */
export function pickPrimaryDateColumn(cols: BookColumn[]): BookColumn | undefined {
  return cols.find(c => c.type === 'date')
}

export interface MonthlyCounts {
  /** 12 angka (Jan–Des) — entri yang tanggalnya terbaca dan jatuh di tahun yang diminta. */
  months: number[]
  /** Semua baris yang diperiksa. */
  total: number
  /** Baris tanpa tanggal terbaca (kosong / format tak dikenal / tanggal mustahil). */
  unreadable: number
  /** Baris bertanggal terbaca tetapi di luar tahun yang diminta. */
  otherYear: number
}

/** Hitung entri per bulan untuk `year`. Invarian: sum(months)+otherYear+unreadable = total. */
export function countEntriesByMonth(rows: BookRow[], dateKey: string, year: string | number): MonthlyCounts {
  const wanted = Number(year)
  const months = Array<number>(12).fill(0)
  let unreadable = 0
  let otherYear = 0
  for (const row of rows) {
    const p = parseDateParts(row[dateKey])
    if (!p) unreadable++
    else if (p.y === wanted) months[p.m - 1]++
    else otherYear++
  }
  return { months, total: rows.length, unreadable, otherYear }
}

/** Indeks bulan berjalan (0–11) bila `year` = tahun sekarang; selain itu -1. */
export function currentMonthIndex(year: string | number, now: Date = new Date()): number {
  return now.getFullYear() === Number(year) ? now.getMonth() : -1
}

// ─────────────────────────────────────────────
// Fase 6 — Beranda
// ─────────────────────────────────────────────

/**
 * Buku yang punya kunci buku (A.1–A.4). A.5/A.6 tidak memakainya —
 * selaras `isBookLocked` di app/app/page.tsx (berkas halaman buku tidak diubah).
 */
export const LOCKABLE_BOOK_IDS: readonly string[] = ['A1', 'A2', 'A3', 'A4']

/**
 * Snapshot SATU buku (`data/{tahun}/tableData/{bookId}`; array atau objek
 * berindeks) → baris. Pola sama dengan useBookData: `_id` = kunci RTDB.
 * Elemen bukan-objek (mis. lubang array) tetap dihitung sebagai baris kosong,
 * supaya jumlahnya sama dengan countRowsByBook (Object.keys). Urutan TIDAK
 * dipakai oleh agregasi, jadi tidak diurutkan di sini.
 */
export function parseBookRows(rawBook: unknown): BookRow[] {
  if (!rawBook || typeof rawBook !== 'object') return []
  return Object.entries(rawBook as Record<string, unknown>).map(([idx, val]) => {
    const fields = val && typeof val === 'object' ? (val as Record<string, string | number | undefined>) : {}
    return { ...fields, _id: idx } as BookRow
  })
}

/** Snapshot `tableData` penuh → baris per buku (setiap id di `bookIds` selalu ada, minimal []). */
export function parseTableData(raw: unknown, bookIds: readonly string[]): Record<string, BookRow[]> {
  const data = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {}
  const out: Record<string, BookRow[]> = {}
  for (const id of bookIds) out[id] = parseBookRows(data[id])
  return out
}

/** Bagian buku yang dibutuhkan agregasi tanggal (BookDef memenuhinya). */
export interface BookDateSource { id: string; cols: BookColumn[] }

export interface OverviewMonthly extends MonthlyCounts {
  /** Buku yang tidak punya kolom tanggal; barisnya dihitung ke `unreadable`. */
  booksWithoutDate: string[]
}

/**
 * Grafik semua buku: jumlahkan countEntriesByMonth tiap buku (kolom tanggal
 * utama = kolom date pertama, K3). Invarian tetap:
 * sum(months) + otherYear + unreadable = total.
 */
export function aggregateMonthly(
  rowsByBook: Record<string, BookRow[]>, books: readonly BookDateSource[], year: string | number,
): OverviewMonthly {
  const months = Array<number>(12).fill(0)
  let total = 0
  let unreadable = 0
  let otherYear = 0
  const booksWithoutDate: string[] = []
  for (const book of books) {
    const rows = (rowsByBook[book.id] ?? []).filter(isRowFilled)   // baris kosong bukan entri
    const dateCol = pickPrimaryDateColumn(book.cols)
    if (!dateCol) {
      if (rows.length > 0) booksWithoutDate.push(book.id)
      total += rows.length
      unreadable += rows.length
      continue
    }
    const c = countEntriesByMonth(rows, dateCol.k, year)
    for (let i = 0; i < 12; i++) months[i] += c.months[i]
    total += c.total
    unreadable += c.unreadable
    otherYear += c.otherYear
  }
  return { months, total, unreadable, otherYear, booksWithoutDate }
}

/**
 * Jumlah baris BERISI yang terkunci per buku. Kunci buku aktif (hanya A.1–A.4) = seluruh
 * baris berisi buku itu; selain itu hitung kunci per-baris (definisi yang sama dengan
 * bookView.countLockedRows di halaman buku).
 */
export function lockedCountsByBook(
  rowsByBook: Record<string, BookRow[]>, bookIds: readonly string[], globalLocked: boolean,
  isRowLocked: (bookId: string, row: BookRow) => boolean,
): Record<string, number> {
  const out: Record<string, number> = {}
  for (const id of bookIds) {
    const filled = (rowsByBook[id] ?? []).filter(isRowFilled)   // baris kosong tidak dihitung
    out[id] = globalLocked && LOCKABLE_BOOK_IDS.includes(id)
      ? filled.length
      : filled.filter(r => isRowLocked(id, r)).length
  }
  return out
}

/** Sapaan menurut jam: pagi <11, siang <15, sore <18, selain itu malam (acuan prototype). */
export function greetingForHour(hour: number): string {
  if (hour < 11) return 'Selamat pagi'
  if (hour < 15) return 'Selamat siang'
  if (hour < 18) return 'Selamat sore'
  return 'Selamat malam'
}

/** "Sabtu, 31 Oktober 2026" (id-ID). */
export function formatLongDate(date: Date): string {
  return date.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
}

/** Satu butir "Aktivitas terbaru" (turunan satu entri riwayat). */
export interface RecentActivity {
  /** Kunci unik `{bookId}/{pushKey}` (untuk key React). */
  id:       string
  ts:       number
  user:     string
  bookId:   string
  /** Label kolom yang diubah (kosong → UI memakai teks umum). */
  colLabel: string
  /** Jenis aksi (feed audit baru). Entri riwayat lama selalu 'edit'. */
  action:   'edit' | 'add' | 'delete' | 'restore'
}

/**
 * Snapshot akar `history` (`history/{bookId}/{ri}/{pushKey}` → entri) →
 * `limit` entri TERBARU lintas buku (urut `ts` menurun). Entri tanpa `ts`
 * valid dilewati (tak bisa diurutkan). Kunci grup `ri` tidak dipakai —
 * entri membawa `ri`-nya sendiri; pola membaca sama dengan hooks/useHistory.
 */
export function pickRecentActivities(raw: unknown, limit = 5): RecentActivity[] {
  if (!raw || typeof raw !== 'object') return []
  const out: RecentActivity[] = []
  for (const [bookKey, bookVal] of Object.entries(raw as Record<string, unknown>)) {
    if (!bookVal || typeof bookVal !== 'object') continue
    const groups: unknown[] = Array.isArray(bookVal) ? bookVal : Object.values(bookVal as Record<string, unknown>)
    for (const group of groups) {
      if (!group || typeof group !== 'object') continue
      for (const [pushKey, entry] of Object.entries(group as Record<string, unknown>)) {
        if (!entry || typeof entry !== 'object') continue
        const e = entry as Record<string, unknown>
        const ts = typeof e.ts === 'number' && Number.isFinite(e.ts) ? e.ts : 0
        if (ts <= 0) continue
        out.push({
          id:       `${bookKey}/${pushKey}`,
          ts,
          user:     typeof e.user === 'string' && e.user.trim() ? e.user : 'Pengguna',
          bookId:   typeof e.bookId === 'string' && e.bookId ? e.bookId : bookKey,
          colLabel: typeof e.colLabel === 'string' && e.colLabel.trim()
            ? e.colLabel
            : typeof e.key === 'string' ? e.key : '',
          action:   'edit',
        })
      }
    }
  }
  out.sort((a, b) => b.ts - a.ts || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0))
  return out.slice(0, Math.max(0, limit))
}

/**
 * Snapshot `audit/{tahun}` (`{bookId}/{pushKey}` → entri) → `limit` entri TERBARU lintas buku.
 * Feed baru (v1.3+): memuat aksi tambah/hapus/restore selain ubah-sel.
 */
export function pickRecentAudit(raw: unknown, limit = 5): RecentActivity[] {
  if (!raw || typeof raw !== 'object') return []
  const out: RecentActivity[] = []
  for (const [bookKey, bookVal] of Object.entries(raw as Record<string, unknown>)) {
    if (!bookVal || typeof bookVal !== 'object') continue
    for (const [pushKey, entry] of Object.entries(bookVal as Record<string, unknown>)) {
      if (!entry || typeof entry !== 'object') continue
      const e = entry as Record<string, unknown>
      const ts = typeof e.ts === 'number' && Number.isFinite(e.ts) ? e.ts : 0
      if (ts <= 0) continue
      const action = e.action === 'add' || e.action === 'delete' || e.action === 'restore' ? e.action : 'edit'
      out.push({
        id:       `${bookKey}/${pushKey}`,
        ts,
        user:     typeof e.user === 'string' && e.user.trim() ? e.user : 'Pengguna',
        bookId:   typeof e.bookId === 'string' && e.bookId ? e.bookId : bookKey,
        colLabel: typeof e.colLabel === 'string' && e.colLabel.trim()
          ? e.colLabel
          : typeof e.key === 'string' ? e.key : '',
        action,
      })
    }
  }
  out.sort((a, b) => b.ts - a.ts || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0))
  return out.slice(0, Math.max(0, limit))
}

/** Gabungkan beberapa daftar aktivitas → `limit` terbaru. */
export function mergeRecent(lists: RecentActivity[][], limit = 5): RecentActivity[] {
  return lists.flat()
    .sort((a, b) => b.ts - a.ts || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0))
    .slice(0, Math.max(0, limit))
}
