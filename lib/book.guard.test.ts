// Penjaga regresi Fase 4 (membaca berkas sumber): K1, satu bar tambah, sel opak, lantai font K11,
// z-index terpusat, tanpa "Belum lengkap" (K2), pencarian sudah pindah dari Topbar.
import { describe, it, expect } from 'vitest'
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'

const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8')
/** Hapus komentar supaya penjaga hanya menilai kode yang berjalan. */
const code = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '')

const COMP_DIR = 'app/app/_components'
const BOOK_FILES = [
  'app/app/page.tsx',
  ...['AddRowBar', 'BookHeader', 'BookStats', 'BookToolbar', 'DataTable', 'EditableCell', 'EnterFx',
      'EntryCard', 'HighlightedText', 'RowDetailPanel', 'SkeletonCard', 'SkeletonRow', 'StateBlock']
    .map(n => `${COMP_DIR}/${n}.tsx`),
]

/** Blok CSS "Halaman buku (Fase 4)" di globals.css. */
const bookCss = () => {
  const css = read('app/globals.css')
  const start = css.indexOf('Halaman buku (Fase 4)')
  expect(start).toBeGreaterThan(0)
  return css.slice(start)
}

describe('Halaman buku Fase 4 — penjaga sumber', () => {
  it('berkas lama yang digantikan sudah dihapus (CardEditModal, SubHeader, ActionBtn)', () => {
    const files = readdirSync(join(process.cwd(), COMP_DIR))
    for (const gone of ['CardEditModal.tsx', 'SubHeader.tsx', 'ActionBtn.tsx']) expect(files).not.toContain(gone)
    expect(code(read('app/app/page.tsx'))).not.toMatch(/CardEditModal|SubHeader/)
  })

  it('K1: kunci baris tidak lagi memakai indeks hasil .map((row, rowIdx)) di page/DataTable', () => {
    const page  = code(read('app/app/page.tsx'))
    const table = code(read(`${COMP_DIR}/DataTable.tsx`))
    expect(page).not.toMatch(/isRowLocked\(activeBook\.id,\s*rowIdx\)/)
    expect(page).toMatch(/buildOriginalIndexMap/)
    expect(table).not.toMatch(/isRowLocked\(rowIdx\)/)
    expect(table).toMatch(/indexOf\(row\)/)
  })

  it('satu bar tambah: DataTable tidak punya "Tambah baris"/onAddEmptyRow; tidak ada FAB', () => {
    const table = code(read(`${COMP_DIR}/DataTable.tsx`))
    expect(table).not.toMatch(/onAddEmptyRow|Tambah baris/)
    for (const f of BOOK_FILES) expect(code(read(f)), f).not.toMatch(/\bfab\b|FloatingAction/i)
    // bar tambah dirender oleh page.tsx hanya lewat komponen AddRowBar (satu per cabang tampilan)
    const uses = (code(read('app/app/page.tsx')).match(/<AddRowBar/g) ?? []).length
    expect(uses).toBe(2)   // tabel + kartu (saling eksklusif)
  })

  it('sel tabel tidak memakai latar inline (opak datang dari CSS)', () => {
    for (const f of [`${COMP_DIR}/EditableCell.tsx`, `${COMP_DIR}/DataTable.tsx`, `${COMP_DIR}/SkeletonRow.tsx`]) {
      expect(code(read(f)), f).not.toMatch(/background\s*:|transparent/)
    }
    const css = bookCss()
    for (const rule of css.match(/\.rg-tbl[^{]*\{[^}]*\}/g) ?? []) {
      expect(rule, rule).not.toMatch(/background[^;]*transparent/)
    }
    // semua kondisi latar td memakai token OPAK
    expect(css).toMatch(/\.rg-tbl td \{[^}]*background: var\(--bg-table-odd\)/)
    expect(css).toMatch(/tr\.lk td[^{]*\{ background: var\(--locked-row\)/)
  })

  it('z-index tabel terpusat: blok CSS Fase 4 tidak memuat angka z-index literal', () => {
    const css = code(bookCss())
    for (const m of css.matchAll(/z-index\s*:\s*([^;}]+)/g)) {
      expect(m[1].trim(), m[0]).toMatch(/^var\(--z-(head|frozen|corner)\)$/)
    }
    const dt = read(`${COMP_DIR}/DataTable.tsx`)
    expect(dt).toMatch(/Z\.TABLE_FROZEN/)
    expect(dt).toMatch(/Z\.TABLE_HEAD/)
    expect(dt).toMatch(/Z\.TABLE_CORNER/)
  })

  it('K11: tidak ada ukuran font < 12px (0,75rem) di blok CSS Fase 4; komponen baru tanpa fontSize px', () => {
    const css = code(bookCss())
    for (const m of css.matchAll(/font-size\s*:\s*([\d.]+)(rem|px)/g)) {
      const px = m[2] === 'rem' ? parseFloat(m[1]) * 16 : parseFloat(m[1])
      expect(px, m[0]).toBeGreaterThanOrEqual(12)
    }
    for (const m of css.matchAll(/font\s*:\s*[\w\s]*?([\d.]+)(rem|px)/g)) {
      const px = m[2] === 'rem' ? parseFloat(m[1]) * 16 : parseFloat(m[1])
      expect(px, m[0]).toBeGreaterThanOrEqual(12)
    }
    for (const f of BOOK_FILES) expect(code(read(f)), f).not.toMatch(/fontSize\s*:\s*\d/)
  })

  it('K2: tidak ada "Belum lengkap" / "Data lengkap" di kode halaman buku', () => {
    for (const f of BOOK_FILES) expect(code(read(f)), f).not.toMatch(/Belum lengkap|Data lengkap/i)
  })

  it('pencarian sudah pindah dari Topbar: Header tak memuat tombol/baris cari atau chip TA', () => {
    const h = code(read('components/layout/Header.tsx'))
    expect(h).not.toMatch(/searchOpen|Cari data|rg-searchrow|rg-ta\b|setSearchQuery/)
    expect(code(read('app/globals.css'))).not.toMatch(/\.rg-searchrow|\.rg-ta\b/)
  })

  it('kontrak AppContext untuk pencarian tetap dipakai halaman (searchQuery, setSearchCounts)', () => {
    const page = code(read('app/app/page.tsx'))
    expect(page).toMatch(/searchQuery/)
    expect(page).toMatch(/setSearchCounts/)
  })

  it('identifier lama yang sengaja dipertahankan masih ada: brViewMode dan event buregdes:open*', () => {
    const page = code(read('app/app/page.tsx'))
    expect(page).toMatch(/brViewMode/)
    expect(page).toMatch(/buregdes:openPrint/)
    expect(page).toMatch(/buregdes:openExport/)
  })

  it('animasi masuk hanya lewat EnterFx dengan key yang mencakup buku/tahun/tampilan/filter', () => {
    const page = code(read('app/app/page.tsx'))
    expect(page).toMatch(/key=\{`list\|\$\{activeBook\.id\}\|\$\{activeYear\}\|\$\{viewMode\}\|\$\{lockFilter\}`\}/)
    // kunci TIDAK memuat query pencarian (mengetik tak boleh me-remount daftar)
    const keyLine = page.split('\n').find(l => l.includes('<EnterFx key={`list')) ?? ''
    expect(keyLine).not.toMatch(/query|searchQuery/)
  })
})
