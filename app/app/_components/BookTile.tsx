'use client'
// ─────────────────────────────────────────────
// Registra Desa — app/app/_components/BookTile.tsx (BARU, Fase 6)
// Ubin buku di Beranda (prototype `.tl`): ikon/warna buku, kode, jumlah
// entri, nama singkat, dan jumlah terkunci bila > 0. TANPA "progres
// kelengkapan" (K2/B4 — tidak ada kolom wajib; dikunci tes penjaga).
// Mengetuk ubin membuka buku itu (pemanggil: setActiveBook + ke /app).
// ─────────────────────────────────────────────

import { BookOpen, Lock } from 'lucide-react'
import type { BookDef } from '@/types'
import { bookColorVar } from '@/lib/bookView'

interface BookTileProps {
  book:   BookDef
  /** null = belum dimuat → "–". */
  count:  number | null
  /** null = belum diketahui; 0 → tidak ditampilkan. */
  locked: number | null
  onOpen: (book: BookDef) => void
}

export function BookTile({ book, count, locked, onOpen }: BookTileProps) {
  const showLocked = locked !== null && locked > 0
  const label = [
    `${book.kode} ${book.judul}`,
    count !== null ? `${count} entri` : null,
    showLocked ? `${locked} terkunci` : null,
  ].filter(Boolean).join(', ')

  return (
    <button
      type="button"
      className="rg-tl"
      style={{ ['--bc' as string]: bookColorVar(book.id) }}
      onClick={() => onOpen(book)}
      aria-label={label}
      title={book.judul}
    >
      <span className="th">
        <span className="rg-bk md" aria-hidden="true"><BookOpen size={20} /></span>
        <span className="rg-cc">{book.kode}</span>
      </span>
      <b className="n">{count ?? '–'}</b>
      <small>{book.shortName ?? book.judul}</small>
      {showLocked && (
        <span className="rg-tag">
          <Lock size={12} aria-hidden="true" />
          {locked} terkunci
        </span>
      )}
    </button>
  )
}
