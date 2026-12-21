// Tes RowDetailPanel (Fase 4): form semua kolom, simpan hanya yang berubah, terkunci → baca-saja,
// kunci/buka kunci, riwayat baris, Escape/backdrop menutup, fokus.
import { describe, it, expect, afterEach, vi } from 'vitest'
import { render, screen, fireEvent, cleanup, waitFor } from '@testing-library/react'
import { BOOKS } from '@/constants/books'
import type { BookRow } from '@/types'
import type { HistoryEntry } from '@/hooks/useHistory'
import { RowDetailPanel } from './RowDetailPanel'

afterEach(() => cleanup())

const book = BOOKS[4]                                     // A.5 — kolom: no, nomor(mono), tanggal(date), dari, uraian, ket
const row: BookRow = { _id: '2', no: 3, nomor: '045/2026', tanggal: '2026-02-10', dari: 'Kecamatan', uraian: 'Undangan rapat', ket: '' }

const entry = (k: string, ts: number): HistoryEntry => ({
  _pushKey: k, bookId: 'A5', colLabel: 'Uraian', key: 'uraian', newVal: `v-${k}`, ri: 2, ts, user: 'Siti',
} as HistoryEntry)

function setup(over: Partial<React.ComponentProps<typeof RowDetailPanel>> = {}) {
  const props = {
    row, cols: book.cols, bookTitle: 'A.5 — Buku Agenda Surat Masuk',
    locked: false, rowLocked: false, canToggleLock: true,
    history: [] as HistoryEntry[], historyStatus: 'ready' as const,
    onClose: vi.fn(), onSave: vi.fn().mockResolvedValue(undefined),
    onToggleLock: vi.fn(), onOpenAllHistory: vi.fn(),
    ...over,
  }
  const utils = render(<RowDetailPanel {...props} />)
  return { ...utils, props }
}

describe('RowDetailPanel', () => {
  it('dialog modal berjudul "Entri No. X" dan memuat semua kolom yang bisa diedit (kecuali No)', () => {
    setup()
    const dlg = screen.getByRole('dialog')
    expect(dlg.getAttribute('aria-modal')).toBe('true')
    expect(screen.getByRole('heading', { level: 2 }).textContent).toContain('Entri No. 3')
    for (const label of ['Nomor', 'Dari', 'Uraian', 'Ket.']) expect(screen.getByLabelText(label)).toBeTruthy()
    expect(screen.getByText('Tanggal')).toBeTruthy()
    expect((screen.getByLabelText('Uraian') as HTMLInputElement).value).toBe('Undangan rapat')
  })

  it('fokus masuk ke kolom pertama', async () => {
    setup()
    await waitFor(() => expect(document.activeElement).toBe(screen.getByLabelText('Nomor')))
  })

  it('Simpan hanya mengirim kolom yang BERUBAH (di-trim), lalu menutup panel', async () => {
    const { props } = setup()
    fireEvent.change(screen.getByLabelText('Uraian'), { target: { value: '  Undangan rapat desa  ' } })
    fireEvent.change(screen.getByLabelText('Dari'), { target: { value: 'Kecamatan' } })   // sama → tak dikirim
    fireEvent.click(screen.getByRole('button', { name: 'Simpan Perubahan' }))
    await waitFor(() => expect(props.onClose).toHaveBeenCalled())
    expect(props.onSave).toHaveBeenCalledTimes(1)
    expect(props.onSave).toHaveBeenCalledWith('2', 'uraian', 'Undangan rapat desa')
  })

  it('satu kolom gagal tidak menghentikan kolom lain, dan panel tetap terbuka', async () => {
    const onSave = vi.fn(async (_id: string, field: string) => { if (field === 'dari') throw new Error('x') })
    const { props } = setup({ onSave })
    fireEvent.change(screen.getByLabelText('Dari'), { target: { value: 'Dinas' } })
    fireEvent.change(screen.getByLabelText('Uraian'), { target: { value: 'Baru' } })
    fireEvent.click(screen.getByRole('button', { name: 'Simpan Perubahan' }))
    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(2))
    await waitFor(() => expect((screen.getByRole('button', { name: 'Simpan Perubahan' }) as HTMLButtonElement).disabled).toBe(false))
    expect(props.onClose).not.toHaveBeenCalled()
  })

  it('terkunci: form baca-saja, tidak ada tombol Simpan, ada keterangan terkunci', () => {
    setup({ locked: true, rowLocked: true })
    expect((screen.getByLabelText('Uraian') as HTMLInputElement).disabled).toBe(true)
    expect(screen.queryByRole('button', { name: 'Simpan Perubahan' })).toBeNull()
    expect(screen.getByText(/Baris ini terkunci/)).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Buka kunci baris' })).toBeTruthy()
  })

  it('kunci buku aktif: tombol kunci baris tidak ditampilkan', () => {
    setup({ locked: true, canToggleLock: false })
    expect(screen.queryByRole('button', { name: /kunci baris/i })).toBeNull()
  })

  it('tombol kunci memanggil onToggleLock', () => {
    const { props } = setup()
    fireEvent.click(screen.getByRole('button', { name: 'Kunci baris' }))
    expect(props.onToggleLock).toHaveBeenCalledTimes(1)
  })

  it('riwayat: kosong, memuat, dan daftar (maks. 10) + "Lihat semua riwayat"', () => {
    const { unmount } = setup()
    expect(screen.getByText('Belum ada riwayat.')).toBeTruthy()
    unmount()

    const loading = setup({ historyStatus: 'loading' })
    expect(screen.getByText('Memuat riwayat…')).toBeTruthy()
    loading.unmount()

    const many = Array.from({ length: 12 }, (_, i) => entry(`k${i}`, Date.now() - i * 1000))
    const { props, container } = setup({ history: many })
    expect(container.querySelectorAll('.rg-ti')).toHaveLength(10)
    fireEvent.click(screen.getByRole('button', { name: 'Lihat semua riwayat' }))
    expect(props.onOpenAllHistory).toHaveBeenCalled()
  })

  it('Escape, tombol tutup, Batal, dan klik latar menutup; klik di dalam panel tidak', () => {
    const { props, container } = setup()
    fireEvent.keyDown(window, { key: 'Escape' })
    expect(props.onClose).toHaveBeenCalledTimes(1)
    fireEvent.click(screen.getByRole('button', { name: 'Tutup panel detail' }))
    fireEvent.click(screen.getByRole('button', { name: 'Batal' }))
    expect(props.onClose).toHaveBeenCalledTimes(3)
    fireEvent.click(screen.getByRole('dialog'))
    expect(props.onClose).toHaveBeenCalledTimes(3)
    fireEvent.click(container.querySelector('.rg-ov') as HTMLElement)
    expect(props.onClose).toHaveBeenCalledTimes(4)
  })

  it('render ulang dengan onClose baru TIDAK mencuri fokus dari kolom yang sedang diketik', async () => {
    const { props, rerender } = setup()
    const dari = screen.getByLabelText('Dari') as HTMLInputElement
    dari.focus()
    rerender(<RowDetailPanel {...props} onClose={() => {}} />)
    expect(document.activeElement).toBe(dari)
  })
})
