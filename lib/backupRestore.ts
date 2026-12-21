// ─────────────────────────────────────────────
// BuRegDes Next — lib/backupRestore.ts
// Backup: download snapshot RTDB → JSON
// Restore: upload JSON → tulis ulang ke RTDB
//
// Fase audit 2026-08: restoreJSON sebelumnya hanya cek
// `typeof tableData === 'object'` dan `Array.isArray(rows)` — itu
// type-guard dasar TypeScript, BUKAN validasi skema. File JSON
// sembarang/rusak/dari sumber lain bisa lolos dan MENIMPA TOTAL
// (set(), bukan update()) data satu tahun anggaran tanpa penolakan.
// `_meta.version` juga dibaca ke tipe tapi tidak pernah benar-benar
// dipakai untuk menolak format tidak kompatibel.
//
// Sekarang restoreJSON dipecah jadi dua langkah:
//   1. validateBackupPayload() — HANYA membaca & memeriksa, TIDAK
//      menulis apa pun ke RTDB. Mengembalikan hasil terstruktur
//      (valid/invalid + daftar masalah + preview ringkas) supaya UI
//      pemanggil (ExportModal) bisa menampilkan APA yang akan
//      terjadi dan meminta konfirmasi eksplisit SEBELUM restoreJSON
//      benar-benar dipanggil.
//   2. restoreJSON() — memvalidasi ulang (defense in depth, tidak
//      mengandalkan pemanggil sudah validasi) lalu baru menulis.
//      Melempar error kalau payload tidak valid, dengan pesan yang
//      menyebutkan masalah spesifik.
//
// v1.3.0 (perbaikan audit):
//   • Tahun di file (`_meta.year`) HARUS sama dengan tahun aktif — file TA2024
//     tidak lagi bisa menimpa TA2026 tanpa disadari (error pemblokir).
//   • Sebelum menimpa, backup pengaman tahun tersebut otomatis diunduh
//     (BuRegDes_SEBELUM-RESTORE_…json) — kalau gagal membaca data, restore dibatalkan.
//   • Semua buku + desaInfo ditulis dalam SATU update() multi-path → atomik
//     (semua berhasil atau tidak sama sekali), tidak ada keadaan campuran.
//   • desaInfo dari file disaring: hanya 5 kunci dikenal, nilai string ≤ 100 karakter.
//   • restoreJSON menolak file yang punya error apa pun (konsisten dengan UI).
// ─────────────────────────────────────────────

import { ref, get, update } from 'firebase/database'
import { database }       from '@/lib/firebase'
import { BOOKS }          from '@/constants/books'
import { createLogger }   from '@/lib/logger'

const log = createLogger('backupRestore')

// Versi format backup yang didukung oleh restoreJSON versi ini.
// Kalau format berubah di masa depan (kolom baru, struktur beda),
// naikkan CURRENT_BACKUP_VERSION dan sesuaikan validateBackupPayload.
const CURRENT_BACKUP_VERSION = 1
const VALID_BOOK_IDS = new Set(BOOKS.map(b => b.id))

// ── BACKUP ───────────────────────────────────

/**
 * Download snapshot `data/{year}` + `desaInfo` ke file JSON lokal.
 * File: BuRegDes_backup_{year}_{timestamp}.json
 */
export async function backupJSON(year: string, opts: { prefix?: string } = {}): Promise<void> {
  // Ambil data tahun + desaInfo secara paralel
  const [snapData, snapDesa] = await Promise.all([
    get(ref(database, `data/${year}`)),
    get(ref(database, 'desaInfo')),
  ])

  const payload = {
    _meta: {
      version:  CURRENT_BACKUP_VERSION,
      year,
      exportedAt: new Date().toISOString(),
      source:  'BuRegDes Next',
    },
    desaInfo: snapDesa.exists() ? snapDesa.val() : {},
    data:     snapData.exists() ? snapData.val()  : {},
  }

  const jsonStr = JSON.stringify(payload, null, 2)
  const blob    = new Blob([jsonStr], { type: 'application/json' })
  const url     = URL.createObjectURL(blob)

  // Buat link download & klik otomatis
  const now     = new Date()
  const ts      = `${now.getFullYear()}${(now.getMonth()+1).toString().padStart(2,'0')}${now.getDate().toString().padStart(2,'0')}_${now.getHours().toString().padStart(2,'0')}${now.getMinutes().toString().padStart(2,'0')}`
  const link    = document.createElement('a')
  link.href     = url
  link.download = `${opts.prefix ?? 'BuRegDes_backup'}_TA${year}_${ts}.json`
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

// ── RESTORE ──────────────────────────────────

export interface RestoreResult {
  year:      string
  booksRestored: string[]
  desaInfo:  boolean
}

interface RawBackupPayload {
  _meta?:   { version?: number; year?: string; exportedAt?: string; source?: string }
  desaInfo?: Record<string, string>
  data?:    {
    tableData?: Record<string, unknown>
    [key: string]: unknown
  }
}

export interface ValidationIssue {
  level:   'error' | 'warning'
  message: string
}

export interface BackupPreview {
  bookId: string
  rowCount: number
}

export interface ValidationResult {
  valid:    boolean
  issues:   ValidationIssue[]
  preview:  BackupPreview[]
  hasDesaInfo: boolean
  meta: { version?: number; year?: string; exportedAt?: string; source?: string } | null
}

const DESA_KEYS = ['desa', 'kecamatan', 'kabupaten', 'provinsi', 'tahun'] as const
const DESA_MAX_LEN = 100

/** Saring desaInfo dari file: hanya kunci dikenal, nilai string ≤ 100 karakter. null = tidak ada yang valid. */
export function sanitizeDesaInfo(raw: unknown): Record<string, string> | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
  const out: Record<string, string> = {}
  for (const k of DESA_KEYS) {
    const v = (raw as Record<string, unknown>)[k]
    if (typeof v === 'string' && v.length <= DESA_MAX_LEN) out[k] = v
  }
  return Object.keys(out).length > 0 ? out : null
}

/**
 * Baca & periksa isi file backup TANPA menulis apa pun ke RTDB.
 * Dipanggil dari UI sebelum menampilkan dialog konfirmasi restore.
 */
export async function validateBackupPayload(file: File, expectedYear?: string): Promise<ValidationResult> {
  const issues: ValidationIssue[] = []
  const preview: BackupPreview[]  = []

  let payload: RawBackupPayload
  try {
    const text = await file.text()
    payload = JSON.parse(text) as RawBackupPayload
  } catch (err) {
    log.warn('File restore bukan JSON valid', err)
    return {
      valid: false,
      issues: [{ level: 'error', message: 'File bukan JSON yang valid — pastikan file belum rusak atau bukan hasil edit manual.' }],
      preview: [],
      hasDesaInfo: false,
      meta: null,
    }
  }

  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return {
      valid: false,
      issues: [{ level: 'error', message: 'Isi file bukan objek backup yang dikenali.' }],
      preview: [],
      hasDesaInfo: false,
      meta: null,
    }
  }

  // ── _meta.version ──
  const meta = payload._meta ?? null
  if (!meta) {
    issues.push({ level: 'warning', message: 'File tidak punya info versi (_meta) — mungkin backup lama atau dari sumber lain. Tetap dicoba, tapi periksa hasilnya dengan teliti.' })
  } else if (typeof meta.version !== 'number') {
    issues.push({ level: 'warning', message: 'Info versi backup tidak lengkap.' })
  } else if (meta.version > CURRENT_BACKUP_VERSION) {
    issues.push({ level: 'error', message: `File dibuat dengan format backup versi ${meta.version}, lebih baru dari yang didukung aplikasi ini (versi ${CURRENT_BACKUP_VERSION}). Perbarui aplikasi dulu sebelum restore file ini.` })
  }

  // ── tahun backup vs tahun aktif ──
  if (expectedYear !== undefined && meta && meta.year !== undefined && String(meta.year) !== expectedYear) {
    issues.push({ level: 'error', message: `File ini adalah backup TA ${meta.year}, sedangkan tahun aktif TA ${expectedYear}. Ganti tahun aktif ke ${meta.year} di Sidebar (atau pilih file backup yang sesuai) supaya data tahun lain tidak tertimpa.` })
  } else if (expectedYear !== undefined && (!meta || meta.year === undefined)) {
    issues.push({ level: 'warning', message: `File tidak mencantumkan tahun. Pastikan file ini memang untuk TA ${expectedYear} — isi TA ${expectedYear} akan ditimpa.` })
  }

  // ── tableData per buku ──
  const tableData = payload.data?.tableData
  if (!tableData || typeof tableData !== 'object' || Array.isArray(tableData)) {
    issues.push({ level: 'error', message: 'File tidak berisi data tabel buku (data.tableData) yang bisa dibaca.' })
  } else {
    const bookEntries = Object.entries(tableData)
    if (bookEntries.length === 0) {
      issues.push({ level: 'warning', message: 'File tidak berisi data buku apa pun — restore ini tidak akan mengubah apa-apa.' })
    }
    for (const [bookId, rows] of bookEntries) {
      if (!VALID_BOOK_IDS.has(bookId)) {
        issues.push({ level: 'warning', message: `Kode buku "${bookId}" tidak dikenali aplikasi ini dan akan DILEWATI (tidak ditulis).` })
        continue
      }
      // RTDB array bisa berupa object berindeks ('0','1',...) atau array asli —
      // keduanya sah, yang penting isinya array-of-object saat dinormalisasi.
      const rowList = Array.isArray(rows) ? rows : (rows && typeof rows === 'object' ? Object.values(rows) : null)
      if (!rowList) {
        issues.push({ level: 'error', message: `Data buku "${bookId}" bukan daftar baris yang valid — buku ini akan DILEWATI.` })
        continue
      }
      const invalidRows = rowList.filter(r => !r || typeof r !== 'object' || Array.isArray(r)).length
      if (invalidRows > 0) {
        issues.push({ level: 'error', message: `Buku "${bookId}" punya ${invalidRows} baris dengan format tidak valid — buku ini akan DILEWATI seluruhnya untuk menghindari data rusak.` })
        continue
      }
      preview.push({ bookId, rowCount: rowList.length })
    }
  }

  // ── desaInfo (opsional, tidak fatal kalau tidak ada) ──
  const cleanDesa = sanitizeDesaInfo(payload.desaInfo)
  const hasDesaInfo = cleanDesa !== null
  if (payload.desaInfo !== undefined && !hasDesaInfo) {
    issues.push({ level: 'warning', message: 'Info desa di file tidak berformat benar dan akan diabaikan (tidak ditulis).' })
  }

  const hasFatalError = issues.some(i => i.level === 'error') || preview.length === 0
  return { valid: !hasFatalError, issues, preview, hasDesaInfo, meta }
}

/**
 * Baca file JSON backup → tulis ulang ke RTDB (ATOMIK, satu update multi-path).
 * Hanya menulis `data/{year}/tableData/{buku}` dan `desaInfo`.
 * Tidak menyentuh path lain (sheetLocks, masterHash, audit, dll).
 *
 * Urutan: validasi (termasuk cocok-tidaknya tahun) → backup pengaman otomatis
 * → tulis. Error apa pun pada validasi membatalkan seluruh restore.
 */
export async function restoreJSON(file: File, year: string): Promise<RestoreResult> {
  const validation = await validateBackupPayload(file, year)
  const fatalIssues = validation.issues.filter(i => i.level === 'error')
  if (fatalIssues.length > 0 || validation.preview.length === 0) {
    throw new Error(
      fatalIssues.length > 0
        ? fatalIssues.map(i => i.message).join(' ')
        : 'File tidak berisi data buku yang bisa direstore.',
    )
  }

  const text    = await file.text()
  const payload = JSON.parse(text) as RawBackupPayload

  // Backup pengaman: unduh kondisi SAAT INI sebelum ditimpa. Kalau gagal membaca → batal.
  try {
    await backupJSON(year, { prefix: 'BuRegDes_SEBELUM-RESTORE' })
  } catch (err) {
    log.error('Backup pengaman sebelum restore gagal', err)
    throw new Error('Gagal membuat backup pengaman sebelum restore (koneksi bermasalah?) — restore dibatalkan, data tidak diubah.')
  }

  const result: RestoreResult = { year, booksRestored: [], desaInfo: false }
  const updates: Record<string, unknown> = {}

  const validBookIds = new Set(validation.preview.map(p => p.bookId))
  const tableData = payload.data?.tableData
  if (tableData && typeof tableData === 'object') {
    for (const [bookId, rows] of Object.entries(tableData)) {
      if (!validBookIds.has(bookId)) continue
      const rowList = Array.isArray(rows) ? rows : Object.values(rows as Record<string, unknown>)
      updates[`data/${year}/tableData/${bookId}`] = rowList
      result.booksRestored.push(bookId)
    }
  }

  const cleanDesa = sanitizeDesaInfo(payload.desaInfo)
  if (cleanDesa) {
    for (const [k, v] of Object.entries(cleanDesa)) updates[`desaInfo/${k}`] = v
    result.desaInfo = true
  }

  try {
    await update(ref(database), updates)
  } catch (err) {
    log.error('Gagal menulis restore (atomik)', err)
    throw new Error('Gagal menulis data ke database — tidak ada data yang berubah (penulisan atomik). Coba lagi.')
  }
  return result
}
