// ─────────────────────────────────────────────
// BuRegDes Next — app/app/_components/format.ts
// Util & konstanta bersama untuk komponen tabel/kartu data.
// Diekstrak dari app/app/page.tsx (refactoring 2026-08) — perilaku
// TIDAK berubah, murni dipindah supaya bisa dipakai bareng oleh
// DataTable, EntryCard, EditableCell tanpa duplikasi.
// ─────────────────────────────────────────────

// Warna teks data utama (amber seperti versi lama)
export const DATA_COLOR = 'var(--data-text)'
export const DATA_MONO  = 'var(--data-mono)'

// ── Format tanggal → DD/MM/YYYY (untuk display saja) ──
export function formatDateDisplay(val: string | number | undefined): string {
  if (val === undefined || val === null || val === '') return '—'
  const s = String(val).trim()
  // Format ISO: YYYY-MM-DD → DD/MM/YYYY
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) {
    const [y, m, d] = s.split('-')
    return `${d}/${m}/${y}`
  }
  // Format DD-MM-YYYY → DD/MM/YYYY
  if (/^\d{2}-\d{2}-\d{4}$/.test(s)) {
    const [d, m, y] = s.split('-')
    return `${d}/${m}/${y}`
  }
  // Sudah DD/MM/YYYY atau format lain → tampilkan apa adanya
  return s
}
