// Tes countRowsByBook (murni) — jumlah entri per buku untuk kisi buku Sidebar.
import { describe, it, expect } from 'vitest'
import { countRowsByBook } from '@/hooks/useBookCounts'

const IDS = ['A1', 'A2', 'A3', 'A4', 'A5', 'A6']

describe('countRowsByBook', () => {
  it('menghitung baris array maupun objek berindeks (cara RTDB menyimpan)', () => {
    const raw = {
      A1: [{ no: '1', tentang: 'a' }, { no: '2', tentang: 'b' }, { no: '3', tentang: 'c' }],
      A2: { '0': { no: '1', tentang: 'a' }, '1': { no: '2', tentang: 'b' } },
      A5: [{ no: '1', uraian: 'u' }],
    }
    expect(countRowsByBook(raw, IDS)).toEqual({ A1: 3, A2: 2, A3: 0, A4: 0, A5: 1, A6: 0 })
  })

  it('snapshot kosong / tidak valid → semua 0 (bukan melempar)', () => {
    const nol = { A1: 0, A2: 0, A3: 0, A4: 0, A5: 0, A6: 0 }
    expect(countRowsByBook(null, IDS)).toEqual(nol)
    expect(countRowsByBook(undefined, IDS)).toEqual(nol)
    expect(countRowsByBook('x', IDS)).toEqual(nol)
  })

  it('kunci buku di luar daftar diabaikan', () => {
    expect(countRowsByBook({ A1: [{ tentang: 'a' }], Z9: [{ tentang: 'a' }, { tentang: 'b' }] }, ['A1'])).toEqual({ A1: 1 })
  })

  it('baris kosong (hanya No/rowUid/teks spasi) TIDAK dihitung sebagai entri', () => {
    const raw = { A6: [
      { no: 1, rowUid: 'r1', uraian: 'Undangan' }, { no: 2, rowUid: 'r2' }, { no: 3, rowUid: 'r3', uraian: '   ', ket: '' },
      { no: 4, rowUid: 'r4', nomor: '004' }, null,
    ] }
    expect(countRowsByBook(raw, ['A6'])).toEqual({ A6: 2 })
  })
})
