// Tes HistoryDrawer (Fase 5): props tetap; keadaan memuat/kosong/berisi; pengelompokan per hari;
// penanda "posisi bergeser" (rowUid); avatar dari token (tanpa hex); Escape/X/latar menutup.
import { describe, it, expect, afterEach, vi } from 'vitest'
import { render, screen, fireEvent, cleanup } from '@testing-library/react'
import type { AuditEntry as HistoryEntry } from '@/hooks/useHistory'
import type { BookRow } from '@/types'
import { HistoryDrawer } from './HistoryDrawer'

const now = Date.now()
const E = (over: Partial<HistoryEntry> = {}): HistoryEntry => ({
  _pushKey: 'k1', action: 'edit', bookId: 'A1', year: '2026', rowUid: null, rowNo: null, oldVal: null, snapshot: null, note: '', uid: 'u1', legacy: true, colLabel: 'TENTANG', key: 'tentang', newVal: 'APBDes 2026',
  ri: 0, ts: now, user: 'Siti Aminah', ...over,
})
const setup = (over: Partial<React.ComponentProps<typeof HistoryDrawer>> = {}) => {
  const onClose = vi.fn()
  const utils = render(
    <HistoryDrawer open entries={[E()]} status="ready" bookName="A.1 — Buku Peraturan Desa" onClose={onClose} {...over} />,
  )
  return { onClose, ...utils }
}

afterEach(() => cleanup())

describe('HistoryDrawer', () => {
  it('open=false tidak merender apa pun', () => {
    const { container } = setup({ open: false })
    expect(container.firstChild).toBeNull()
  })

  it('judul "Riwayat Perubahan" + nama buku; dialog modal berlabel; lapisan drawer (60/61)', () => {
    const { container } = setup()
    const dlg = screen.getByRole('dialog')
    expect(document.getElementById(dlg.getAttribute('aria-labelledby')!)!.textContent).toBe('Riwayat Perubahan')
    expect(screen.getByText('A.1 — Buku Peraturan Desa')).toBeInTheDocument()
    expect((container.querySelector('.rg-ov') as HTMLElement).style.zIndex).toBe('60')
    expect(dlg.style.zIndex).toBe('61')
  })

  it('memuat: "Memuat riwayat…"; kosong: "Belum ada riwayat"', () => {
    const { unmount } = setup({ status: 'loading', entries: [] })
    expect(screen.getByText('Memuat riwayat…')).toBeInTheDocument()
    unmount()
    setup({ status: 'ready', entries: [] })
    expect(screen.getByText('Belum ada riwayat')).toBeInTheDocument()
    expect(screen.getByText('Perubahan data akan tercatat di sini setelah mengedit sel.')).toBeInTheDocument()
  })

  it('butir: kolom, nilai baru, "Baris No. N", pengguna dan waktu relatif', () => {
    setup({ entries: [E({ legacy: false, rowUid: 'r4', rowNo: 5, user: 'Budi Santoso' })] })
    expect(screen.getByText('TENTANG')).toBeInTheDocument()
    expect(screen.getByText('APBDes 2026')).toBeInTheDocument()
    expect(screen.getByText('Baris No. 5')).toBeInTheDocument()
    expect(screen.getByText('Budi Santoso')).toBeInTheDocument()
    expect(screen.getByText('BS')).toBeInTheDocument()                 // inisial
    expect(screen.getByText('baru saja')).toBeInTheDocument()
  })

  it('entri riwayat lama (tanpa rowUid): "Baris ke-N" + penanda riwayat lama', () => {
    setup({ entries: [E({ ri: 4 })] })
    expect(screen.getByText(/Baris ke-5/)).toBeInTheDocument()
    expect(screen.getByText(/riwayat lama/)).toBeInTheDocument()
  })

  it('aksi hapus: menampilkan ringkasan snapshot + tombol "Pulihkan sebagai baris baru" yang memanggil onRestoreRow', () => {
    const onRestoreRow = vi.fn()
    const del = E({ action: 'delete', legacy: false, rowUid: 'r9', rowNo: 9, key: '', colLabel: '', newVal: null, snapshot: { tentang: 'Perdes Dihapus', no: 9 } })
    setup({ entries: [del], onRestoreRow })
    expect(screen.getByText(/Perdes Dihapus/)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /Pulihkan sebagai baris baru/ }))
    expect(onRestoreRow).toHaveBeenCalledWith(expect.objectContaining({ rowUid: 'r9' }))
  })

  it('tanpa onRestoreRow (mis. buku terkunci): tombol pulihkan tidak ada', () => {
    const del = E({ action: 'delete', legacy: false, rowUid: 'r9', rowNo: 9, key: '', colLabel: '', newVal: null, snapshot: { tentang: 'X' } })
    setup({ entries: [del] })
    expect(screen.queryByRole('button', { name: /Pulihkan/ })).toBeNull()
  })

  it('nilai kosong → "(kosong)"; nilai panjang dipotong dengan "…"; kolom jatuh ke key bila tak berlabel', () => {
    setup({ entries: [
      E({ _pushKey: 'a', newVal: '' }),
      E({ _pushKey: 'b', newVal: 'x'.repeat(60), colLabel: '', key: 'nomor' }),
    ] })
    expect(screen.getByText('(kosong)')).toBeInTheDocument()
    expect(screen.getByText('x'.repeat(40) + '…')).toBeInTheDocument()
    expect(screen.getByText('nomor')).toBeInTheDocument()
  })

  it('dikelompokkan per hari: dua hari berbeda → dua judul hari', () => {
    const dayMs = 86_400_000
    setup({ entries: [E({ _pushKey: 'a', ts: now }), E({ _pushKey: 'b', ts: now - 3 * dayMs })] })
    expect(document.querySelectorAll('h3.rg-hd')).toHaveLength(2)
  })

  it('"posisi bergeser" hanya bila rowUid entri ≠ rowUid baris di posisi itu', () => {
    const rows = [{ _id: '0', no: 1, rowUid: 'baru' }] as BookRow[]
    const { unmount } = setup({ rows, entries: [E({ rowUid: 'lama' })] })
    expect(screen.getByText(/posisi bergeser/)).toBeInTheDocument()
    expect(document.querySelector('.rg-hi.shift')).toBeInTheDocument()
    unmount()
    setup({ rows, entries: [E({ rowUid: 'baru' })] })
    expect(screen.queryByText(/posisi bergeser/)).toBeNull()
    cleanup()
    setup({ rows, entries: [E()] })                                    // entri lama tanpa rowUid → tidak ditandai
    expect(screen.queryByText(/posisi bergeser/)).toBeNull()
  })

  it('warna avatar dari token (var(--…)), bukan hex', () => {
    const { container } = setup({ entries: [E({ user: 'Andi' }), E({ _pushKey: 'k2', user: 'Rina' })] })
    for (const av of Array.from(container.querySelectorAll<HTMLElement>('.rg-hav'))) {
      expect(av.style.background).toMatch(/var\(--/)
      expect(av.style.background).not.toMatch(/#/)
    }
  })

  it('Escape, tombol Tutup, dan klik latar memanggil onClose', () => {
    const { onClose, container } = setup()
    fireEvent.keyDown(document.body, { key: 'Escape' })
    fireEvent.click(screen.getByRole('button', { name: 'Tutup' }))
    fireEvent.click(container.querySelector('.rg-ov')!)
    expect(onClose).toHaveBeenCalledTimes(3)
  })
})
