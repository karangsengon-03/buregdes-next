// Tes komponen kecil Beranda (Fase 6): BookTile, MonthlyBarChart, ActivityTimeline, HomeHero.
import { describe, it, expect, afterEach, vi } from 'vitest'
import { render, screen, fireEvent, cleanup } from '@testing-library/react'
import { BOOKS } from '@/constants/books'
import { BookTile } from './BookTile'
import { MonthlyBarChart } from './MonthlyBarChart'
import { ActivityTimeline } from './ActivityTimeline'
import { HomeHero } from './HomeHero'

afterEach(() => cleanup())

describe('BookTile', () => {
  it('menampilkan kode, nama singkat, jumlah; warna buku lewat variabel CSS (bukan hex)', () => {
    const { container } = render(<BookTile book={BOOKS[0]} count={7} locked={0} onOpen={() => {}} />)
    const btn = screen.getByRole('button', { name: 'A.1 Buku Peraturan Desa, 7 entri' })
    expect(btn.textContent).toContain('Perdes')
    expect(btn.style.getPropertyValue('--bc')).toBe('var(--book-a1)')
    expect(container.innerHTML).not.toMatch(/#[0-9a-fA-F]{3,8}\b/)
    expect(btn.textContent).not.toMatch(/terkunci/)
  })

  it('count/locked null → "–" dan tanpa lencana; locked > 0 → lencana + nama', () => {
    const { rerender } = render(<BookTile book={BOOKS[1]} count={null} locked={null} onOpen={() => {}} />)
    expect(screen.getByRole('button', { name: 'A.2 Buku Peraturan Kepala Desa' }).textContent).toContain('–')
    rerender(<BookTile book={BOOKS[1]} count={3} locked={2} onOpen={() => {}} />)
    expect(screen.getByRole('button', { name: 'A.2 Buku Peraturan Kepala Desa, 3 entri, 2 terkunci' })).toBeTruthy()
  })

  it('klik memanggil onOpen dengan bukunya', () => {
    const onOpen = vi.fn()
    render(<BookTile book={BOOKS[4]} count={1} locked={0} onOpen={onOpen} />)
    fireEvent.click(screen.getByRole('button'))
    expect(onOpen).toHaveBeenCalledWith(BOOKS[4])
  })
})

describe('MonthlyBarChart', () => {
  const counts = { months: [0, 3, 0, 0, 0, 0, 0, 0, 0, 5, 0, 0], unreadable: 0, otherYear: 0 }

  it('12 batang berlabel Jan–Des; angka hanya pada bulan berisi; tinggi proporsional', () => {
    const { container } = render(<MonthlyBarChart title="Jumlah entri per bulan · semua buku" subtitle="s" counts={counts} year="2026" cur={-1} />)
    const bars = container.querySelectorAll('.rg-bar')
    expect(bars).toHaveLength(12)
    expect(bars[0].querySelector('.mf')!.textContent).toBe('Jan')
    expect(bars[11].querySelector('.mf')!.textContent).toBe('Des')
    // huruf awal untuk layar sempit (CSS ≤479px menukar .mf → .mi); tersembunyi dari pembaca layar
    expect(Array.from(bars).map(b => b.querySelector('.mi')!.textContent).join('')).toBe('JFMAMJJASOND')
    expect(bars[0].querySelector('.mi')!.getAttribute('aria-hidden')).toBe('true')
    expect(bars[1].querySelector('b')!.textContent).toBe('3')
    expect(bars[0].querySelector('b')!.textContent).toBe('')
    expect(bars[0].querySelector('i')!.className).toBe('z')
    const h = (i: number) => parseInt((bars[i].querySelector('i') as HTMLElement).style.height, 10)
    expect(h(9)).toBe(88)           // maksimum
    expect(h(1)).toBeLessThan(h(9)) // proporsional
    expect(container.querySelector('.rg-cc')!.textContent).toBe('8 entri')
  })

  it('bulan berjalan hanya bila cur ≥ 0', () => {
    const { container, rerender } = render(<MonthlyBarChart title="t" subtitle="s" counts={counts} year="2026" cur={9} />)
    expect(container.querySelectorAll('.rg-bar.cur')).toHaveLength(1)
    rerender(<MonthlyBarChart title="t" subtitle="s" counts={counts} year="2026" cur={-1} />)
    expect(container.querySelectorAll('.rg-bar.cur')).toHaveLength(0)
  })

  it('catatan hanya bila ada yang tak terbaca / di luar tahun (kedua kalimat dipisah " · ")', () => {
    const { container, rerender } = render(<MonthlyBarChart title="t" subtitle="s" counts={counts} year="2026" cur={-1} />)
    expect(container.querySelector('.rg-note')).toBeNull()
    rerender(<MonthlyBarChart title="t" subtitle="s" counts={{ ...counts, unreadable: 2 }} year="2026" cur={-1} />)
    expect(container.querySelector('.rg-note')!.textContent).toBe('2 entri tanpa tanggal terbaca')
    rerender(<MonthlyBarChart title="t" subtitle="s" counts={{ ...counts, otherYear: 4 }} year="2026" cur={-1} />)
    expect(container.querySelector('.rg-note')!.textContent).toBe('4 entri bertanggal di luar tahun 2026')
    rerender(<MonthlyBarChart title="t" subtitle="s" counts={{ ...counts, unreadable: 1, otherYear: 1 }} year="2026" cur={-1} />)
    expect(container.querySelector('.rg-note')!.textContent).toBe('1 entri tanpa tanggal terbaca · 1 entri bertanggal di luar tahun 2026')
  })

  it('semua nol: tidak membagi nol (batang "z" setinggi 0)', () => {
    const { container } = render(<MonthlyBarChart title="t" subtitle="s" counts={{ months: Array(12).fill(0), unreadable: 0, otherYear: 0 }} year="2026" cur={-1} />)
    expect(container.querySelectorAll('.rg-bar i.z')).toHaveLength(12)
  })
})

describe('ActivityTimeline', () => {
  const NOW = Date.UTC(2026, 9, 31, 12, 0)
  it('maks butir sesuai data; teks tidak memakai HTML mentah (aman dari XSS)', () => {
    const items = [{ id: 'A1/x', ts: NOW - 30_000, user: '<img src=x onerror=alert(1)>', bookId: 'A1', colLabel: '<b>x</b>', action: 'edit' as const }]
    const { container } = render(<ActivityTimeline status="ready" items={items} now={NOW} />)
    expect(container.querySelector('img')).toBeNull()
    expect(screen.getByRole('listitem').textContent).toContain('<img src=x onerror=alert(1)>')
    expect(screen.getByRole('listitem').textContent).toContain('baru saja')
  })
})

describe('HomeHero', () => {
  it('tanpa nama desa: hanya Tahun Anggaran; tanpa tombol aksi', () => {
    render(<HomeHero greeting="Selamat sore" dateLabel="Sabtu, 31 Oktober 2026" userName="Siti" namaDesa="" year="2026" />)
    expect(screen.getByText('Selamat sore,')).toBeTruthy()
    expect(screen.getByText('Tahun Anggaran 2026')).toBeTruthy()
    expect(screen.queryAllByRole('button')).toHaveLength(0)
  })
})
