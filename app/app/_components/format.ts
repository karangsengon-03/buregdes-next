// ─────────────────────────────────────────────
// Registra Desa — app/app/_components/format.ts
// Util bersama komponen tabel/kartu/panel detail. Warna teks data kini
// dari CSS (`--data-text`, `--data-mono`), bukan konstanta di sini.
// ─────────────────────────────────────────────

// ── Format tanggal → DD/MM/YYYY (untuk display saja; K10) ──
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

/** Teks tampil satu sel (tanggal → DD/MM/YYYY) + penanda kosong ('—'). */
export function cellDisplay(
  type: string | undefined, value: string | number | undefined,
): { text: string; empty: boolean } {
  const has = value !== undefined && value !== null && value !== ''
  if (!has) return { text: '—', empty: true }
  return { text: type === 'date' ? formatDateDisplay(value) : String(value), empty: false }
}
