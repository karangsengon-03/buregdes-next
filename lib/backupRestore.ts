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
// Fase 7 (permintaan pemilik):
//   · Restore ikut memulihkan KUNCI BARIS (`data/{tahun}/lockedRows`, kunci
//     `{buku}__{indeks}` = true) milik buku yang dipulihkan. Kunci lama pada
//     buku-buku itu DIGANTI oleh kunci backup (backup = snapshot); kunci buku
//     lain tidak disentuh. Kunci yang menunjuk buku/baris yang tidak ada di
//     file dilewati dengan peringatan. Gagal menulis kunci TIDAK membatalkan
//     data buku yang sudah tertulis — dilaporkan lewat `lockedRowsFailed`.
//   · Lapisan pertahanan restoreJSON diperketat: SEMUA isu level `error` atau
//     tak ada buku yang bisa dipulihkan (`!valid`) menolak seluruh restore
//     (sebelumnya hanya bila error DAN tak ada buku), versi backup harus
//     bilangan bulat ≥ 1, tahun target harus 4 digit, dan `desaInfo` hanya
//     diterima bila semua nilainya primitif.
// ─────────────────────────────────────────────

import { ref, get, set, update } from 'firebase/database'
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
 * File: Registra_backup_TA{year}_{timestamp}.json
 */
export async function backupJSON(year: string): Promise<void> {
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
  link.download = `Registra_backup_TA${year}_${ts}.json`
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
  /** true bila data buku sudah tertulis tetapi penulisan kunci baris gagal. */
  lockedRowsFailed?: boolean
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

const LOCK_KEY_RE = /^([A-Za-z0-9]+)__(\d+)$/

/** Kode buku dari kunci `{buku}__{indeks}`. */
function bookOfLockKey(key: string): string {
  return key.split('__')[0]
}

/**
 * Pilih kunci baris dari file yang boleh dipulihkan: bentuk `{buku}__{indeks}`, bernilai `true`,
 * bukunya ikut dipulihkan (ada di `preview`), dan barisnya ada (indeks < jumlah baris file).
 * Murni — tidak membaca/menulis RTDB.
 */
export function pickRestorableLocks(
  rawLocks: unknown,
  preview: BackupPreview[],
): { keys: string[]; dropped: number; malformed: boolean } {
  if (rawLocks === undefined || rawLocks === null) return { keys: [], dropped: 0, malformed: false }
  if (typeof rawLocks !== 'object' || Array.isArray(rawLocks)) return { keys: [], dropped: 0, malformed: true }
  const rowCounts = new Map(preview.map(p => [p.bookId, p.rowCount]))
  const keys: string[] = []
  let dropped = 0
  for (const [key, value] of Object.entries(rawLocks as Record<string, unknown>)) {
    const m = LOCK_KEY_RE.exec(key)
    const count = m ? rowCounts.get(m[1]) : undefined
    if (value === true && m && count !== undefined && Number(m[2]) < count) keys.push(key)
    else dropped++
  }
  return { keys, dropped, malformed: false }
}

/**
 * Baca & periksa isi file backup TANPA menulis apa pun ke RTDB.
 * Dipanggil dari UI sebelum menampilkan dialog konfirmasi restore.
 */
export async function validateBackupPayload(file: File): Promise<ValidationResult> {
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
  // Fase 7: nilai harus primitif (string/angka/boolean/null) — objek/array bersarang ditolak supaya tidak
  // menyusupkan struktur asing ke `desaInfo`.
  const hasDesaInfo = !!(
    payload.desaInfo && typeof payload.desaInfo === 'object' && !Array.isArray(payload.desaInfo) &&
    Object.values(payload.desaInfo).every(v => v === null || ['string', 'number', 'boolean'].includes(typeof v))
  )
  if (payload.desaInfo !== undefined && !hasDesaInfo) {
    issues.push({ level: 'warning', message: 'Info desa di file tidak berformat benar dan akan diabaikan (tidak ditulis).' })
  }

  // ── kunci baris (opsional) ──
  const locks = pickRestorableLocks(payload.data?.lockedRows, preview)
  if (locks.malformed) {
    issues.push({ level: 'warning', message: 'Data kunci baris di file tidak berformat benar dan akan diabaikan (kunci tidak dipulihkan).' })
  } else if (locks.dropped > 0) {
    issues.push({ level: 'warning', message: `${locks.dropped} kunci baris menunjuk buku/baris yang tidak ada di file dan akan DILEWATI.` })
  }

  const hasFatalError = issues.some(i => i.level === 'error') || preview.length === 0
  return { valid: !hasFatalError, issues, preview, hasDesaInfo, lockedCount: locks.keys.length, meta }
}

/**
 * Baca file JSON backup → tulis ulang ke RTDB.
 * Menulis `data/{year}/tableData/{buku}`, `desaInfo`, dan kunci baris
 * `data/{year}/lockedRows` (hanya kunci milik buku yang dipulihkan).
 * Tidak menyentuh path lain (sheetLocks, masterHash, history, dll).
 *
 * Melakukan validasi ulang sebelum menulis (defense in depth) —
 * tidak mengandalkan pemanggil sudah memanggil validateBackupPayload.
 * Fase 7: berkas yang TIDAK `valid` (isu level error APA PUN, atau tak ada
 * buku yang bisa dipulihkan) ditolak seluruhnya SEBELUM menulis apa pun —
 * sama persis dengan keputusan tombol konfirmasi di UI.
 */
export async function restoreJSON(file: File, year: string): Promise<RestoreResult> {
  if (!/^\d{4}$/.test(year)) {
    throw new Error(`Tahun anggaran "${year}" tidak valid — restore dibatalkan.`)
  }

  const validation = await validateBackupPayload(file)
  if (!validation.valid) {
    const fatal = validation.issues.filter(i => i.level === 'error').map(i => i.message)
    const message = fatal.length > 0
      ? fatal.join(' ')
      : `Tidak ada buku yang bisa dipulihkan dari file ini. ${validation.issues.map(i => i.message).join(' ')}`.trim()
    throw new Error(message)
  }

  const text    = await file.text()
  const payload = JSON.parse(text) as RawBackupPayload

  const result: RestoreResult = {
    year,
    booksRestored: [],
    desaInfo: false,
    lockedRows: 0,
  }

  // ── Tulis tableData — hanya buku yang lolos validasi (ada di preview) ──
  const validBookIds = new Set(validation.preview.map(p => p.bookId))
  const tableData = payload.data?.tableData
  if (tableData && typeof tableData === 'object') {
    for (const [bookId, rows] of Object.entries(tableData)) {
      if (!validBookIds.has(bookId)) continue // dilewati — sudah ditandai saat validasi
      const rowList = Array.isArray(rows) ? rows : Object.values(rows as Record<string, unknown>)
      try {
        await set(ref(database, `data/${year}/tableData/${bookId}`), rowList)
        result.booksRestored.push(bookId)
      } catch (err) {
        log.error('Gagal menulis tableData saat restore', { bookId, err })
        throw new Error(`Gagal menulis data buku "${bookId}" ke database — proses dihentikan. Buku sebelumnya (jika ada) sudah tertulis.`)
      }
    }
  }

  // ── Tulis kunci baris (Fase 7) ───────────────
  // Backup = snapshot: kunci LAMA milik buku yang dipulihkan diganti kunci backup; kunci buku lain tetap.
  // Pakai update() berpatch per-kunci (bukan set seluruh peta) supaya perubahan kunci buku lain yang
  // terjadi bersamaan tidak tertimpa. Gagal di sini tidak membatalkan data buku yang sudah tertulis.
  if (result.booksRestored.length > 0) {
    const restored = new Set(result.booksRestored)
    const { keys } = pickRestorableLocks(payload.data?.lockedRows, validation.preview)
    const toRestore = keys.filter(k => restored.has(bookOfLockKey(k)))
    try {
      const lockPath = ref(database, `data/${year}/lockedRows`)
      const current = ((await get(lockPath)).val() ?? {}) as Record<string, unknown>
      const patch: Record<string, true | null> = {}
      for (const key of Object.keys(current)) {
        if (restored.has(bookOfLockKey(key))) patch[key] = null
      }
      for (const key of toRestore) patch[key] = true
      if (Object.keys(patch).length > 0) await update(lockPath, patch)
      result.lockedRows = toRestore.length
    } catch (err) {
      log.error('Gagal menulis kunci baris saat restore', err)
      result.lockedRowsFailed = true
    }
  }

  // ── Tulis desaInfo ───────────────────────────
  if (validation.hasDesaInfo && payload.desaInfo) {
    try {
      await set(ref(database, 'desaInfo'), payload.desaInfo)
      result.desaInfo = true
    } catch (err) {
      log.error('Gagal menulis desaInfo saat restore', err)
      // Tidak fatal — data buku sudah berhasil, desaInfo gagal ditulis
      // tetap dilaporkan ke pemanggil lewat result.desaInfo=false
    }
  }

  return result
}
