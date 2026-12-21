'use client'
// ─────────────────────────────────────────────
// BuRegDes Next — useBookData
// Firebase RTDB listener + CRUD
// Path: data/{year}/tableData/{bookId}
// RTDB tableData: array (index '0','1','2',...) — bukan push key
//
// Catatan desain (riwayat singkat; changelog lengkap di CHANGELOG.md):
//  • addRow/deleteRow memakai runTransaction → atomik antar-perangkat.
//  • Setiap baris punya `rowUid` stabil (tidak berubah walau baris lain
//    dihapus). Baris lama (sebelum rowUid) diberi rowUid otomatis lewat
//    SATU transaksi atas seluruh array (backfill) — transaksi yang sama
//    dengan yang dipakai deleteRow sehingga tidak bisa "salah tempel"
//    ke baris yang baru bergeser.
//  • updateCell berupa transaksi di level BARIS yang memverifikasi
//    rowUid: kalau baris sudah dihapus/bergeser oleh perangkat lain,
//    tulis dibatalkan (bukan membuat baris setengah-jadi atau menimpa
//    baris yang salah).
//  • Semua tulis dibungkus trackWrite: saat offline hasilnya 'pending'
//    (UI memberi tahu) alih-alih menggantung tanpa batas.
// ─────────────────────────────────────────────

import { useState, useEffect, useCallback, useRef } from 'react'
import { db } from '@/lib/firebase'
import { ref, onValue, runTransaction } from 'firebase/database'
import type { BookRow } from '@/types'
import { createLogger } from '@/lib/logger'
import {
  makeRowUid, parseRows, nextIndexOf, nextMainNo, compactRows, insertSubRow, backfillRowUids,
} from '@/lib/rows'
import { trackWrite } from '@/lib/pendingWrites'

const log = createLogger('useBookData')

export type LoadStatus = 'idle' | 'loading' | 'ready' | 'error'
export type SaveResult = 'saved' | 'pending'

export interface AddRowResult { result: SaveResult; rowUid: string; no: string }

interface UseBookDataReturn {
  rows:       BookRow[]
  status:     LoadStatus
  error:      string
  /** `data` boleh membawa rowUid sendiri (dipakai pemulihan baris terhapus). */
  addRow:     (data: Omit<BookRow, 'no' | '_id'>) => Promise<AddRowResult>
  /** Tambah baris sub-nomor (mis. 200a) di bawah nomor utama `base`. */
  addSubRow:  (base: number) => Promise<AddRowResult>
  updateCell: (rowId: string, field: string, value: string | number, expectedRowUid?: string) => Promise<SaveResult>
  deleteRow:  (rowId: string) => Promise<SaveResult>
}

const MAX_BACKFILL_ATTEMPTS = 3

export function useBookData(bookId: string, year: string): UseBookDataReturn {
  const [rows,   setRows]   = useState<BookRow[]>([])
  const [status, setStatus] = useState<LoadStatus>('idle')
  const [error,  setError]  = useState('')
  const backfill = useRef<{ path: string; running: boolean; attempts: number }>({ path: '', running: false, attempts: 0 })

  const rtdbPath = `data/${year}/tableData/${bookId}`

  useEffect(() => {
    if (!bookId || !year) return

    // Status 'loading' perlu ditulis SEBELUM listener Firebase terpasang supaya UI
    // langsung menampilkan loading saat buku/tahun berganti (bukan data lama).
    // Ini pola "fetching data with Effects" resmi React — pengecualian yang sah.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setStatus('loading')
    setRows([])
    setError('')

    const dataRef = ref(db, rtdbPath)
    if (backfill.current.path !== rtdbPath) {
      backfill.current = { path: rtdbPath, running: false, attempts: 0 }
    }

    const unsub = onValue(
      dataRef,
      (snap) => {
        if (!snap.exists()) {
          setRows([])
          setStatus('ready')
          return
        }
        const parsed = parseRows(snap.val())
        setRows(parsed)
        setStatus('ready')

        // Backfill rowUid untuk baris lama — satu transaksi atomik atas seluruh array.
        const bf = backfill.current
        if (parsed.some(r => !r.rowUid) && !bf.running && bf.attempts < MAX_BACKFILL_ATTEMPTS) {
          bf.running = true
          bf.attempts++
          runTransaction(dataRef, (current) => {
            if (!current || typeof current !== 'object') return undefined // abort
            const { next, changed } = backfillRowUids(current as Record<string, Record<string, unknown>>)
            return changed ? next : undefined
          })
            .catch(err => log.warn('Backfill rowUid gagal', err))
            .finally(() => { bf.running = false })
        }
      },
      (err) => {
        log.error('Gagal memuat data RTDB', err)
        setError(err.message)
        setStatus('error')
      }
    )

    return () => unsub()
  }, [bookId, year, rtdbPath])

  // ── Tambah baris ───────────────────────────
  // Transaksi: baca-hitung-tulis atomik. Dua perangkat menambah bersamaan →
  // dua baris, bukan satu menimpa yang lain.
  const addRow = useCallback(
    async (data: Omit<BookRow, 'no' | '_id'>): Promise<AddRowResult> => {
      const dataRef = ref(db, rtdbPath)
      const rowUid  = (typeof data.rowUid === 'string' && data.rowUid) ? data.rowUid : makeRowUid()
      let no = ''
      const outcome = await trackWrite(runTransaction(dataRef, (current) => {
        const arr: Record<string, unknown> = current && typeof current === 'object' ? { ...current } : {}
        const nextIndex = nextIndexOf(arr)
        no = String(nextMainNo(arr))
        return { ...arr, [nextIndex]: { ...data, no, rowUid } }
      }))
      if (outcome.status === 'pending') return { result: 'pending', rowUid, no }
      if (!outcome.value.committed) {
        log.error('addRow transaction tidak committed', { bookId, year })
        throw new Error('Gagal menambah baris — coba lagi.')
      }
      return { result: 'saved', rowUid, no }
    },
    [rtdbPath, bookId, year]
  )

  // ── Tambah baris sub-nomor (200a, 200b, …) ──
  // Disisipkan tepat setelah baris terakhir kelompok nomor `base`; label baris
  // lain tidak berubah. Transaksi atas seluruh array (kunci array bergeser).
  const addSubRow = useCallback(
    async (base: number): Promise<AddRowResult> => {
      const dataRef = ref(db, rtdbPath)
      const rowUid  = makeRowUid()
      let label = ''
      let failure: 'not-found' | 'full' | null = null
      const outcome = await trackWrite(runTransaction(dataRef, (current) => {
        failure = null
        if (!current || typeof current !== 'object') { failure = 'not-found'; return undefined }
        const res = insertSubRow(current as Record<string, Record<string, unknown>>, base, { rowUid })
        if ('error' in res) { failure = res.error; return undefined }
        label = res.label
        return res.next
      }))
      if (outcome.status === 'pending') return { result: 'pending', rowUid, no: label }
      if (!outcome.value.committed) {
        if (failure === 'not-found') throw new Error(`Baris nomor ${base} tidak ditemukan.`)
        if (failure === 'full')      throw new Error(`Nomor ${base} sudah memakai sub-nomor a–z (penuh).`)
        throw new Error('Gagal menambah baris — coba lagi.')
      }
      return { result: 'saved', rowUid, no: label }
    },
    [rtdbPath]
  )

  // ── Update satu cell ───────────────────────
  // Transaksi di level baris + verifikasi rowUid (lihat catatan di atas).
  const updateCell = useCallback(
    async (rowId: string, field: string, value: string | number, expectedRowUid?: string): Promise<SaveResult> => {
      const rowRef = ref(db, `${rtdbPath}/${rowId}`)
      const outcome = await trackWrite(runTransaction(rowRef, (current) => {
        if (!current || typeof current !== 'object') return undefined // baris sudah tidak ada → batal
        const row = current as Record<string, unknown>
        if (expectedRowUid && row.rowUid && row.rowUid !== expectedRowUid) return undefined // baris sudah bergeser
        return { ...row, [field]: value }
      }))
      if (outcome.status === 'pending') return 'pending'
      if (!outcome.value.committed) {
        throw new Error('Baris sudah berubah di perangkat lain — muat ulang lalu coba lagi.')
      }
      return 'saved'
    },
    [rtdbPath]
  )

  // ── Hapus baris + compact array ────────────
  const deleteRow = useCallback(
    async (rowId: string): Promise<SaveResult> => {
      const dataRef = ref(db, rtdbPath)
      const outcome = await trackWrite(runTransaction(dataRef, (current) => {
        if (!current || typeof current !== 'object') return current
        return compactRows(current as Record<string, Record<string, unknown>>, rowId)
      }))
      if (outcome.status === 'pending') return 'pending'
      if (!outcome.value.committed) {
        log.error('deleteRow transaction tidak committed', { bookId, year, rowId })
        throw new Error('Gagal menghapus baris — coba lagi.')
      }
      return 'saved'
    },
    [rtdbPath, bookId, year]
  )

  return { rows, status, error, addRow, addSubRow, updateCell, deleteRow }
}
