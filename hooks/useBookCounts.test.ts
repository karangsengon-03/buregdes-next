// Tes countRowsByBook (murni) — jumlah entri per buku untuk kisi buku Sidebar.
import { describe, it, expect } from 'vitest'
import { countRowsByBook } from '@/hooks/useBookCounts'

const IDS = ['A1', 'A2', 'A3', 'A4', 'A5', 'A6']

describe('countRowsByBook', () => {
  it('menghitung baris array maupun objek berindeks (cara RTDB menyimpan)', () => {
    const raw = {
      A1: [{ no: '1' }, { no: '2' }, { no: '3' }],
      A2: { '0': { no: '1' }, '1': { no: '2' } },
      A5: [{ no: '1' }],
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
    expect(countRowsByBook({ A1: [{}], Z9: [{}, {}] }, ['A1'])).toEqual({ A1: 1 })
  })
})
