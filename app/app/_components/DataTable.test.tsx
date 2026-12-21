import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { DataTable } from './DataTable'
import type { BookRow, BookColumn } from '@/types'

const cols: BookColumn[] = [
  { k: 'no', l: 'No', w: 50, type: 'text', ro: true } as BookColumn,
  { k: 'nama', l: 'Nama', w: 150, type: 'text' } as BookColumn,
]
const rows: BookRow[] = [
  { _id: '0', no: '1', rowUid: 'ra', nama: 'Andi' },
  { _id: '1', no: '2', rowUid: 'rb', nama: 'Budi' },
  { _id: '2', no: '3', rowUid: 'rc', nama: 'Citra' },
]

const base = {
  cols, isBookLocked: false, canAdd: true,
  highlightText: (t: string) => [{ text: t, highlight: false }],
  onSaveCell: vi.fn(async () => {}), onOpenRowHistory: vi.fn(),
  onToggleRowLock: vi.fn(), onRequestDelete: vi.fn(), onAddEmptyRow: vi.fn(),
}

describe('DataTable — BUG-02: kunci baris ditentukan oleh baris, bukan posisi di daftar tampil', () => {
  it('baris terkunci (rowUid rc) tetap terkunci ketika daftar hanya menampilkan hasil filter', () => {
    const locked = new Set(['rc'])
    const isRowLocked = (r: BookRow) => !!r.rowUid && locked.has(r.rowUid)

    // Hanya baris ke-3 yang tampil (posisi 0 di daftar hasil filter)
    render(<DataTable {...base} rows={[rows[2]]} isFiltering isRowLocked={isRowLocked} />)
    expect(screen.getByLabelText('Buka kunci baris 3')).toBeInTheDocument()
    expect(screen.queryByLabelText('Kunci baris 3')).not.toBeInTheDocument()
  })

  it('baris yang TIDAK terkunci tidak ikut terkunci hanya karena posisinya sama dengan baris terkunci', () => {
    const locked = new Set(['ra']) // baris pertama terkunci
    const isRowLocked = (r: BookRow) => !!r.rowUid && locked.has(r.rowUid)

    // Hasil filter: hanya Budi → posisi 0, sama dengan posisi baris terkunci di daftar penuh
    render(<DataTable {...base} rows={[rows[1]]} isFiltering isRowLocked={isRowLocked} />)
    expect(screen.getByLabelText('Kunci baris 2')).toBeInTheDocument()
  })

  it('tombol kunci mengirim OBJEK baris (bukan indeks)', () => {
    const onToggleRowLock = vi.fn()
    render(<DataTable {...base} rows={[rows[1]]} isFiltering isRowLocked={() => false} onToggleRowLock={onToggleRowLock} />)
    fireEvent.click(screen.getByLabelText('Kunci baris 2'))
    expect(onToggleRowLock).toHaveBeenCalledWith(expect.objectContaining({ rowUid: 'rb' }))
  })
})
