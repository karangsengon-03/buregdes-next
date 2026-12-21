// ─────────────────────────────────────────────
// Registra Desa — lib/backupRestore.ts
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
//     (Registra_SEBELUM-RESTORE_…json) — kalau gagal membaca data, restore dibatalkan.
//   • Semua buku + desaInfo ditulis dalam SATU update() multi-path → atomik
//     (semua berhasil atau tidak sama sekali), tidak ada keadaan campuran.
//   • desaInfo dari file disaring: hanya 5 kunci dikenal, nilai string ≤ 100 karakter.
//   • restoreJSON menolak file yang punya error apa pun (konsisten dengan UI).
//
// v2.1.0 (penggabungan dengan redesain Registra Desa):
//   • Restore ikut memulihkan KUNCI BARIS (`data/{tahun}/lockedRows`) milik buku yang
//     dipulihkan, di dalam update() atomik yang sama. Kunci berbasis rowUid
//     (`A1__r…`) dipulihkan apa adanya bila barisnya ada di file; kunci lama
//     berbasis posisi (`A1__3`, dari backup lama) diterjemahkan ke rowUid baris
//     pada posisi itu. Baris di file yang belum punya rowUid diberi rowUid baru.
//     Kunci lama pada buku yang dipulihkan DIGANTI (backup = snapshot); kunci buku
//     lain tidak disentuh.
//   • Info versi backup harus bilangan bulat ≥ 1; tahun target harus 4 digit;
//     file yang tidak `valid` ditolak seluruhnya SEBELUM menulis apa pun.
// ─────────────────────────────────────────────

import { ref, get, update } from 'firebase/database'
import { database }       from '@/lib/firebase'
import { BOOKS }          from '@/constants/books'
import { createLogger }   from '@/lib/logger'
import { backfillRowUids, makeRowUid, compareNo } from '@/lib/rows'
import { lockKey, isLegacyLockKey } from '@/lib/lockKeys'

const log = createLogger('backupRestore')

// Versi format backup yang didukung oleh restoreJSON versi ini.
// Kalau format berubah di masa depan (kolom baru, struktur beda),
// naikkan CURRENT_BACKUP_VERSION dan sesuaikan validateBackupPayload.
const CURRENT_BACKUP_VERSION = 1
const VALID_BOOK_IDS = new Set(BOOKS.map(b => b.id))

// ── BACKUP ───────────────────────────────────

/**
 * Download snapshot `data/{year}` + `desaInfo` ke file JSON lokal.
 * File: Registra_backup_TA{year}_{timestamp}.json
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
      source:  'Registra Desa',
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
  link.download = `${opts.prefix ?? 'Registra_backup'}_TA${year}_${ts}.json`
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
  /** Jumlah kunci baris yang dipulihkan (0 bila backup tak memuat kunci). */
  lockedRows?: number
}

interface RawBackupPayload {
  _meta?:   { version?: number; year?: string; exportedAt?: string; source?: string }
  desaInfo?: Record<string, string>
  data?:    {
    tableData?: Record<string, unknown>
    lockedRows?: unknown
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
  /** Jumlah kunci baris di file yang akan dipulihkan (hanya buku di `preview`, baris yang ada). */
  lockedCount?: number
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

type RowObj = Record<string, unknown>

/** Daftar baris sebuah buku di file (array / object berindeks) → array objek baris. */
function rowListOf(rows: unknown): RowObj[] {
  if (Array.isArray(rows)) return rows as RowObj[]
  if (rows && typeof rows === 'object') return Object.values(rows as Record<string, RowObj>)
  return []
}

/**
 * Pilih kunci baris dari file yang boleh dipulihkan. `books` = baris tiap buku YANG IKUT
 * dipulihkan, sudah ber-rowUid. Kunci baru `{buku}__{rowUid}` valid bila barisnya ada;
 * kunci lama `{buku}__{angka}` diterjemahkan lewat urutan nomor. Nilai harus `true`.
 * Murni — tidak membaca/menulis RTDB.
 */
export function pickRestorableLocks(
  rawLocks: unknown,
  books: Record<string, Array<{ rowUid?: unknown; no?: unknown }>>,
): { keys: string[]; dropped: number; malformed: boolean } {
  if (rawLocks === undefined || rawLocks === null) return { keys: [], dropped: 0, malformed: false }
  if (typeof rawLocks !== 'object' || Array.isArray(rawLocks)) return { keys: [], dropped: 0, malformed: true }
  const sorted: Record<string, Array<{ rowUid?: unknown }>> = {}
  for (const [id, rows] of Object.entries(books)) sorted[id] = [...rows].sort((a, b) => compareNo(a.no, b.no))
  const keys = new Set<string>()
  let dropped = 0
  for (const [key, value] of Object.entries(rawLocks as Record<string, unknown>)) {
    const m = /^([A-Za-z]\d+)__(.+)$/.exec(key)
    const rows = m ? sorted[m[1]] : undefined
    if (value !== true || !m || !rows) { dropped++; continue }
    if (isLegacyLockKey(key)) {
      const uid = rows[Number(m[2])]?.rowUid
      if (typeof uid === 'string' && uid) keys.add(lockKey(m[1], uid)); else dropped++
    } else if (rows.some(r => r.rowUid === m[2])) {
      keys.add(key)
    } else dropped++
  }
  return { keys: [...keys], dropped, malformed: false }
}

/** Baris tiap buku valid di file, dengan rowUid terisi (baris lama diberi uid dari `uidFactory`). */
function booksWithUids(
  tableData: Record<string, unknown>, bookIds: Set<string>, uidFactory: () => string,
): Record<string, RowObj[]> {
  const out: Record<string, RowObj[]> = {}
  for (const [bookId, rows] of Object.entries(tableData)) {
    if (!bookIds.has(bookId)) continue
    const keyed: Record<string, RowObj> = {}
    rowListOf(rows).forEach((r, i) => { keyed[i] = r })
    const { next } = backfillRowUids(keyed, uidFactory)
    out[bookId] = Object.values(next)
  }
  return out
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
  } else if (!Number.isInteger(meta.version) || meta.version < 1) {
    issues.push({ level: 'error', message: `Info versi backup (${meta.version}) tidak valid — harus bilangan bulat ≥ 1.` })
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

  // ── kunci baris (opsional) ──
  let lockedCount = 0
  if (tableData && typeof tableData === 'object' && !Array.isArray(tableData)) {
    let n = 0
    const books = booksWithUids(tableData as Record<string, unknown>, new Set(preview.map(p => p.bookId)), () => `rpending${n++}`)
    const locks = pickRestorableLocks(payload.data?.lockedRows, books)
    lockedCount = locks.keys.length
    if (locks.malformed) {
      issues.push({ level: 'warning', message: 'Data kunci baris di file tidak berformat benar dan akan diabaikan (kunci tidak dipulihkan).' })
    } else if (locks.dropped > 0) {
      issues.push({ level: 'warning', message: `${locks.dropped} kunci baris menunjuk buku/baris yang tidak ada di file dan akan DILEWATI.` })
    }
  }

  const hasFatalError = issues.some(i => i.level === 'error') || preview.length === 0
  return { valid: !hasFatalError, issues, preview, hasDesaInfo, lockedCount, meta }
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
  if (!/^\d{4}$/.test(year)) {
    throw new Error(`Tahun anggaran "${year}" tidak valid — restore dibatalkan.`)
  }
  const validation = await validateBackupPayload(file, year)
  if (!validation.valid) {
    const fatal = validation.issues.filter(i => i.level === 'error').map(i => i.message)
    throw new Error(
      fatal.length > 0
        ? fatal.join(' ')
        : 'File tidak berisi data buku yang bisa direstore.',
    )
  }

  const text    = await file.text()
  const payload = JSON.parse(text) as RawBackupPayload

  // Backup pengaman: unduh kondisi SAAT INI sebelum ditimpa. Kalau gagal membaca → batal.
  try {
    await backupJSON(year, { prefix: 'Registra_SEBELUM-RESTORE' })
  } catch (err) {
    log.error('Backup pengaman sebelum restore gagal', err)
    throw new Error('Gagal membuat backup pengaman sebelum restore (koneksi bermasalah?) — restore dibatalkan, data tidak diubah.')
  }

  const result: RestoreResult = { year, booksRestored: [], desaInfo: false, lockedRows: 0 }
  const updates: Record<string, unknown> = {}

  const validBookIds = new Set(validation.preview.map(p => p.bookId))
  const tableData = payload.data?.tableData
  if (tableData && typeof tableData === 'object') {
    const books = booksWithUids(tableData as Record<string, unknown>, validBookIds, makeRowUid)
    for (const [bookId, rowList] of Object.entries(books)) {
      updates[`data/${year}/tableData/${bookId}`] = rowList
      result.booksRestored.push(bookId)
    }

    // Kunci baris: kunci lama milik buku yang dipulihkan dibuang, diganti kunci dari file.
    const restored = new Set(result.booksRestored)
    const { keys } = pickRestorableLocks(payload.data?.lockedRows, books)
    const current = ((await get(ref(database, `data/${year}/lockedRows`))).val() ?? {}) as Record<string, unknown>
    for (const key of Object.keys(current)) {
      const book = key.split('__')[0]
      if (restored.has(book)) updates[`data/${year}/lockedRows/${key}`] = null
    }
    for (const key of keys) updates[`data/${year}/lockedRows/${key}`] = true
    result.lockedRows = keys.length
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
