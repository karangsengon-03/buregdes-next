// ─────────────────────────────────────────────
// Registra Desa — hooks/useBookCounts.ts (Fase 3; dilebur di Fase 6)
// Tinggal bagian MURNI: tipe `BookCounts` dan `countRowsByBook`.
//
// Hook `useBookCounts` (Fase 3, satu listener `onValue` ke
// `data/{tahun}/tableData`) DILEBUR ke hooks/useOverview.tsx (K13/B11):
// satu penyedia konteks di app/app/layout.tsx memegang SATU listener di
// path itu dan melayani Sidebar (jumlah per buku) sekaligus Beranda
// (grafik + ubin). Jangan memasang listener kedua di path yang sama.
//
// Penghitungan sama dengan useBookData: Object.keys(snapshot[bookId]).
// ─────────────────────────────────────────────

import { isRowFilled } from '@/lib/rows'

export type BookCounts = Record<string, number>

/** Murni (diuji): snapshot tableData → jumlah entri per bookId. */
export function countRowsByBook(raw: unknown, bookIds: readonly string[]): BookCounts {
  const out: BookCounts = {}
  const data = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {}
  for (const id of bookIds) {
    const book = data[id]
    // Hanya baris BERISI yang dihitung (baris kosong yang baru ditambahkan bukan entri).
    out[id] = book && typeof book === 'object'
      ? Object.values(book as Record<string, unknown>).filter(isRowFilled).length
      : 0
  }
  return out
}
