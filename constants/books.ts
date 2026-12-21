// ─────────────────────────────────────────────
// BuRegDes Next — BOOKS constants
// id:   'A1'–'A6'   → dipakai untuk RTDB path (tanpa titik)
// kode: 'A.1'–'A.6' → dipakai untuk display/label
// ─────────────────────────────────────────────
import type { BookDef } from '@/types'

export const BOOKS: BookDef[] = [
  {
    id: 'A1', kode: 'A.1',
    judul: 'Buku Peraturan Desa',
    shortName: 'Perdes',
    cols: [
      { k: 'no',            l: 'No',                                          w: 76,  ro: true },
      { k: 'noDitetapkan',  l: 'Nomor Ditetapkan',                            w: 130, wrap: true },
      { k: 'noDiundangkan', l: 'Nomor Diundangkan dalam Lembaran Desa',       w: 180, wrap: true },
      { k: 'tentang',       l: 'Tentang',                                     w: 260, wrap: true },
      { k: 'tglDitetapkan', l: 'Tanggal Ditetapkan',   type: 'date',          w: 130 },
      { k: 'tglDiundangkan',l: 'Tanggal Diundangkan',  type: 'date',          w: 130 },
    ],
  },
  {
    id: 'A2', kode: 'A.2',
    judul: 'Buku Peraturan Kepala Desa',
    shortName: 'Perkades',
    cols: [
      { k: 'no',            l: 'No',                                          w: 76,  ro: true },
      { k: 'noDitetapkan',  l: 'Nomor Ditetapkan',                            w: 130, wrap: true },
      { k: 'noDiundangkan', l: 'Nomor Diundangkan dalam Lembaran Desa',       w: 180, wrap: true },
      { k: 'tentang',       l: 'Tentang',                                     w: 260, wrap: true },
      { k: 'tglDitetapkan', l: 'Tanggal Ditetapkan',   type: 'date',          w: 130 },
      { k: 'tglDiundangkan',l: 'Tanggal Diundangkan',  type: 'date',          w: 130 },
    ],
  },
  {
    id: 'A3', kode: 'A.3',
    judul: 'Buku Peraturan Bersama Kepala Desa',
    shortName: 'Perberkades',
    cols: [
      { k: 'no',            l: 'No',                                          w: 76,  ro: true },
      { k: 'noDitetapkan',  l: 'Nomor Ditetapkan',                            w: 130, wrap: true },
      { k: 'noDiundangkan', l: 'Nomor Diundangkan dalam Lembaran Desa',       w: 180, wrap: true },
      { k: 'tentang',       l: 'Tentang',                                     w: 260, wrap: true },
      { k: 'tglDitetapkan', l: 'Tanggal Ditetapkan',   type: 'date',          w: 130 },
      { k: 'tglDiundangkan',l: 'Tanggal Diundangkan',  type: 'date',          w: 130 },
    ],
  },
  {
    id: 'A4', kode: 'A.4',
    judul: 'Buku Keputusan Kepala Desa',
    shortName: 'SK Kades',
    cols: [
      { k: 'no',            l: 'No',              w: 76,  ro: true },
      { k: 'noDitetapkan',  l: 'Nomor Ditetapkan',w: 160, wrap: true },
      { k: 'tentang',       l: 'Tentang',          w: 260, wrap: true },
      { k: 'tglDitetapkan', l: 'Tanggal Ditetapkan', type: 'date', w: 130 },
    ],
  },
  {
    id: 'A5', kode: 'A.5',
    judul: 'Buku Agenda Surat Masuk',
    shortName: 'Surat Masuk',
    cols: [
      { k: 'no',     l: 'No',      w: 76,  ro: true },
      { k: 'nomor',  l: 'Nomor',   type: 'mono',  w: 110, wrap: true },
      { k: 'tanggal',l: 'Tanggal', type: 'date',  w: 130 },
      { k: 'dari',   l: 'Dari',                   w: 140 },
      { k: 'uraian', l: 'Uraian',                 w: 260, wrap: true },
      { k: 'ket',    l: 'Ket.',                   w: 75  },
    ],
  },
  {
    id: 'A6', kode: 'A.6',
    judul: 'Buku Agenda Surat Keluar',
    shortName: 'Surat Keluar',
    cols: [
      { k: 'no',     l: 'No',      w: 76,  ro: true },
      { k: 'nomor',  l: 'Nomor',   type: 'mono',  w: 110, wrap: true },
      { k: 'tanggal',l: 'Tanggal', type: 'date',  w: 130 },
      { k: 'kepada', l: 'Kepada',                 w: 140 },
      { k: 'uraian', l: 'Uraian',                 w: 260, wrap: true },
      { k: 'ket',    l: 'Ket.',                   w: 75  },
    ],
  },
]

const _currentYear = new Date().getFullYear()
const _startYear   = 2021
const _endYear     = _currentYear + 2

export const YEARS: string[] = Array.from(
  { length: _endYear - _startYear + 1 },
  (_, i) => String(_startYear + i),
)
export const DEFAULT_YEAR = String(_currentYear)
