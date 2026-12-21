// @vitest-environment node
import { describe, it, expect } from 'vitest'
import { buildSheet, fmtDate } from './exportExcel'
import { BOOKS } from '@/constants/books'
import type { DesaInfo } from '@/types'

const desa: DesaInfo = { desa: 'Contoh', kecamatan: 'K', kabupaten: 'B', provinsi: 'P', tahun: '2026' }

describe('exportExcel', () => {
  it('fmtDate', () => {
    expect(fmtDate('2026-03-09')).toBe('09/03/2026')
    expect(fmtDate(undefined)).toBe('')
  })

  it('buildSheet: jumlah kolom konsisten & sel berformat teks (anti-rumus)', () => {
    const book = BOOKS[0]
    const { data, columns, sheet } = buildSheet({
      book, desaInfo: desa, year: '2026',
      rows: [{ no: '1', [book.cols[1].k]: '=1+1' }],
    })
    expect(columns).toHaveLength(book.cols.length)
    data.forEach(r => expect(r).toHaveLength(book.cols.length))
    const evil = data.flat().find(c => c && c.value === '=1+1')!
    expect(evil.type).toBe(String)
    expect(evil.format).toBe('@')
    expect(sheet).not.toContain('.')
  })

  it('menghasilkan berkas .xlsx valid (zip) lewat write-excel-file', async () => {
    const { default: writeXlsxFile } = await import('write-excel-file/node')
    const sheets = BOOKS.map(book => buildSheet({ book, rows: [{ no: '1' }], desaInfo: desa, year: '2026' }))
    const buf = await writeXlsxFile(sheets as never).toBuffer()
    const bytes = new Uint8Array(buf as unknown as ArrayBuffer)
    expect(bytes.length).toBeGreaterThan(1000)
    expect(String.fromCharCode(bytes[0], bytes[1])).toBe('PK')
  })
})
