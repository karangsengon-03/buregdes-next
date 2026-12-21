// ─────────────────────────────────────────────
// Registra Desa — lib/exportExcel.ts
// Export tabel buku register ke file .xlsx
//
// v1.3.0: pustaka `xlsx` (SheetJS 0.18.5, advisory high tanpa perbaikan di
// npm) diganti `write-excel-file` — pustaka khusus MENULIS .xlsx (kita
// memang tidak pernah membaca/parse berkas). Semua sel teks ditulis
// bertipe String dengan format "@" (Text) sehingga Excel tidak menafsirkan
// "=...", "+..." atau "00123" sebagai rumus/angka.
// `worker: false` = mode single-thread, tidak butuh `worker-src blob:` di CSP.
// ─────────────────────────────────────────────

import type { BookDef, BookRow, DesaInfo } from '@/types'

// Format tanggal yyyy-mm-dd → dd/mm/yyyy untuk display Excel
export function fmtDate(val: string | number | undefined): string {
  if (!val) return ''
  const s = String(val)
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) {
    const [y, m, d] = s.split('-')
    return `${d}/${m}/${y}`
  }
  return s
}

export interface ExportOptions {
  book: BookDef
  rows: BookRow[]
  desaInfo: DesaInfo
  year: string
}

type Cell = { value: string; type: StringConstructor; format: string; [k: string]: unknown } | null

function text(value: string, extra: Record<string, unknown> = {}): Cell {
  if (value === '') return null
  return { value, type: String, format: '@', ...extra }
}

function desaLineOf(desaInfo: DesaInfo): string {
  return [
    desaInfo.desa ? `Desa ${desaInfo.desa}` : '',
    desaInfo.kecamatan ? `Kec. ${desaInfo.kecamatan}` : '',
    desaInfo.kabupaten ? `Kab. ${desaInfo.kabupaten}` : '',
    desaInfo.provinsi ? `Prov. ${desaInfo.provinsi}` : '',
  ].filter(Boolean).join(' · ')
}

function todayLabel(): string {
  const now = new Date()
  return `${now.getDate().toString().padStart(2, '0')}/${(now.getMonth() + 1)
    .toString().padStart(2, '0')}/${now.getFullYear()}`
}

function desaFileName(desaInfo: DesaInfo): string {
  return desaInfo.desa
    ? desaInfo.desa.replace(/[^\p{L}\p{N}]+/gu, '_').toLowerCase()
    : 'desa'
}

/** Baris judul (1 sel membentang seluruh kolom) + padding null untuk sel yang digabung. */
function spanRow(value: string, colCount: number, extra: Record<string, unknown> = {}): Cell[] {
  const first = text(value, { columnSpan: colCount, ...extra })
  const row: Cell[] = [first ?? { value: ' ', type: String, format: '@', columnSpan: colCount }]
  for (let i = 1; i < colCount; i++) row.push(null)
  return row
}

/** Susun satu sheet (judul, desa, tahun, header kolom, data, footer). */
export function buildSheet({ book, rows, desaInfo, year }: ExportOptions) {
  const colCount = book.cols.length
  const data: Cell[][] = []

  data.push(spanRow(`${book.kode} — ${book.judul}`, colCount, { fontWeight: 'bold', fontSize: 13 }))
  data.push(spanRow(desaLineOf(desaInfo) || 'Desa (belum diisi)', colCount))
  data.push(spanRow(`Tahun Anggaran ${year}`, colCount))
  data.push(book.cols.map(() => null))

  data.push(book.cols.map(c => text(c.l, { fontWeight: 'bold', align: 'center', wrap: true, backgroundColor: '#E2E8F0' })))

  if (rows.length === 0) {
    data.push(book.cols.map(() => null))
  } else {
    for (const row of rows) {
      data.push(book.cols.map(col => {
        const val = row[col.k]
        const s = col.type === 'date'
          ? fmtDate(val)
          : val !== undefined && val !== null ? String(val) : ''
        return text(s, { wrap: !!col.wrap, alignVertical: 'top' })
      }))
    }
  }

  data.push(book.cols.map(() => null))
  data.push(spanRow(`Dicetak: ${todayLabel()}`, colCount, { fontStyle: 'italic' }))

  const columns = book.cols.map(col => ({
    width: col.w ? Math.round(col.w / 7) : col.type === 'text' ? 30 : 16,
  }))

  return { sheet: book.kode.replace(/\./g, '-'), data, columns }
}

export async function exportExcel(opts: ExportOptions): Promise<void> {
  const { default: writeXlsxFile } = await import('write-excel-file/browser')
  const { book, desaInfo, year } = opts
  const sheet = buildSheet(opts)
  const fileName = `Registra_${desaFileName(desaInfo)}_${book.kode.replace(/\./g, '')}_TA${year}.xlsx`
  await writeXlsxFile([sheet] as never, { worker: false } as never).toFile(fileName)
}

// ─────────────────────────────────────────────
// Export SEMUA buku (A1–A6) dalam 1 file — 6 sheet
// ─────────────────────────────────────────────

export interface ExportAllOptions {
  allRows:  Record<string, BookRow[]>   // key: bookId ('A1'–'A6')
  books:    BookDef[]                   // array of all BookDef (BOOKS constant)
  desaInfo: DesaInfo
  year:     string
}

export async function exportAllBooks({ allRows, books, desaInfo, year }: ExportAllOptions): Promise<void> {
  const { default: writeXlsxFile } = await import('write-excel-file/browser')
  const sheets = books.map(book =>
    buildSheet({ book, rows: allRows[book.id] ?? [], desaInfo, year }),
  )
  const fileName = `Registra_${desaFileName(desaInfo)}_SemuaBuku_TA${year}.xlsx`
  await writeXlsxFile(sheets as never, { worker: false } as never).toFile(fileName)
}
