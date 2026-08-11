'use client'
// ─────────────────────────────────────────────
// BuRegDes Next — useBookData
// Firebase RTDB listener + CRUD
// Path: data/{year}/tableData/{bookId}
// RTDB tableData: array (index '0','1','2',...) — bukan push key
//
// Fase audit 2026-08: addRow/deleteRow sebelumnya pakai pola
// get() lalu set() terpisah — dua user yang menekan tombol
// hampir bersamaan bisa saling menimpa data (race condition).
// Sekarang keduanya dibungkus runTransaction() sehingga RTDB
// menjamin baca-ubah-tulis terjadi atomik: kalau ada perubahan
// lain masuk di antara baca dan tulis, Firebase otomatis
// menjalankan ulang transaksi dengan data terbaru.
//
// Setiap baris juga diberi `rowUid` — id stabil yang dibuat
// sekali saat baris dibuat dan tidak pernah berubah walau baris
// lain dihapus (index posisi bisa bergeser, rowUid tidak).
// Ini dipakai oleh useHistory agar riwayat edit tetap terhubung
// ke baris yang benar meski ada penghapusan baris lain setelahnya.
// Baris lama yang belum punya rowUid (data sebelum perubahan ini)
// tetap berfungsi normal — rowUid hanya diisi untuk baris baru.
// ─────────────────────────────────────────────

import { useState, useEffect, useCallback } from 'react'
import { db } from '@/lib/firebase'
import {
  ref,
  onValue,
  update,
  runTransaction,
} from 'firebase/database'
import type { BookRow } from '@/types'
import { createLogger } from '@/lib/logger'

const log = createLogger('useBookData')

export type LoadStatus = 'idle' | 'loading' | 'ready' | 'error'

interface UseBookDataReturn {
  rows:       BookRow[]
  status:     LoadStatus
  error:      string
  addRow:     (data: Omit<BookRow, 'no' | '_id'>) => Promise<void>
  updateCell: (rowId: string, field: string, value: string | number) => Promise<void>
  deleteRow:  (rowId: string) => Promise<void>
}

/** Id acak pendek untuk rowUid — cukup unik untuk konteks satu buku/tahun. */
function makeRowUid(): string {
  return `r${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`
}

export function useBookData(bookId: string, year: string): UseBookDataReturn {
  const [rows,   setRows]   = useState<BookRow[]>([])
  const [status, setStatus] = useState<LoadStatus>('idle')
  const [error,  setError]  = useState('')

  const rtdbPath = `data/${year}/tableData/${bookId}`

  useEffect(() => {
    if (!bookId || !year) return

    // Fase audit 2026-08: di-flag ESLint set-state-in-effect. Ini BUKAN
    // derivasi dari props/state yang bisa dihitung saat render — status
    // 'loading' di sini secara genuine perlu ditulis SEBELUM listener
    // Firebase attach, supaya UI langsung menampilkan loading state saat
    // bookId/year berganti (bukan menampilkan data buku/tahun LAMA
    // sesaat sebelum data baru datang). Ini pola resmi "fetching data
    // with Effects" (react.dev/learn/you-might-not-need-an-effect#
    // fetching-data) — effect ini legitimate exception, bukan pelanggaran.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setStatus('loading')
    setRows([])
    setError('')

    const dataRef = ref(db, rtdbPath)

    const unsub = onValue(
      dataRef,
      (snap) => {
        if (!snap.exists()) {
          setRows([])
          setStatus('ready')
          return
        }

        const raw = snap.val() as Record<string, Record<string, string | number>>
        // RTDB array: keys = '0','1','2',...
        const parsed: BookRow[] = Object.entries(raw)
          .map(([idx, val]) => ({ ...val, _id: idx } as BookRow))
          .sort((a, b) => Number(a.no) - Number(b.no))

        setRows(parsed)
        setStatus('ready')
      },
      (err) => {
        log.error('Gagal memuat data RTDB', err)
        setError(err.message)
        setStatus('error')
      }
    )

    return () => unsub()
    // rtdbPath sengaja ditambahkan meski turunan langsung dari bookId+year
    // (selalu berubah bersamaan, jadi tidak menambah kondisi baru effect
    // ini berjalan ulang) — murni menghilangkan ambiguitas untuk linter
    // dan pembaca kode berikutnya, bukan mengubah kapan effect ini jalan.
  }, [bookId, year, rtdbPath])

  // ── Tambah baris baru ──────────────────────
  // runTransaction menjamin baca-jumlah-baris dan tulis-baris-baru
  // atomik. Kalau dua perangkat menekan "Tambah baris" bersamaan,
  // Firebase menjalankan ulang callback ini dengan data terbaru
  // sampai tidak ada lagi konflik — hasilnya dua baris baru,
  // bukan satu baris yang saling menimpa.
  const addRow = useCallback(
    async (data: Omit<BookRow, 'no' | '_id'>) => {
      const dataRef = ref(db, rtdbPath)
      const result = await runTransaction(dataRef, (current) => {
        const arr: Record<string, unknown> = current && typeof current === 'object' ? current : {}
        const nextIndex = Object.keys(arr).length
        const nextNo    = String(nextIndex + 1)
        return {
          ...arr,
          [nextIndex]: { ...data, no: nextNo, rowUid: makeRowUid() },
        }
      })
      if (!result.committed) {
        log.error('addRow transaction tidak committed', { bookId, year })
        throw new Error('Gagal menambah baris — coba lagi.')
      }
    },
    [rtdbPath, bookId, year]
  )

  // ── Update satu cell ───────────────────────
  // update() di path spesifik satu baris sudah aman terhadap
  // race dengan cell lain (Firebase menjamin tiap path update
  // independen); risiko sebelumnya datang dari deleteRow yang
  // menulis ulang seluruh array — itu sudah diperbaiki di bawah.
  const updateCell = useCallback(
    async (rowId: string, field: string, value: string | number) => {
      const rowRef = ref(db, `${rtdbPath}/${rowId}`)
      await update(rowRef, { [field]: value })
    },
    [rtdbPath]
  )

  // ── Hapus baris + compact array ────────────
  // runTransaction membaca ulang array TERBARU sebelum menulis,
  // jadi kalau ada updateCell dari user lain masuk di antara
  // "user ini menekan hapus" dan "transaksi ini benar-benar
  // jalan", perubahan itu ikut terbawa ke array baru — tidak
  // lagi tertimpa oleh snapshot lama seperti sebelumnya.
  const deleteRow = useCallback(
    async (rowId: string) => {
      const dataRef = ref(db, rtdbPath)
      const result = await runTransaction(dataRef, (current) => {
        if (!current || typeof current !== 'object') return current

        const remaining = Object.entries(current as Record<string, Record<string, unknown>>)
          .filter(([idx]) => idx !== rowId)
          .sort(([a], [b]) => Number(a) - Number(b))

        const newArr: Record<string, Record<string, unknown>> = {}
        remaining.forEach(([, row], i) => {
          newArr[i] = { ...row, no: String(i + 1) }
        })
        return newArr
      })
      if (!result.committed) {
        log.error('deleteRow transaction tidak committed', { bookId, year, rowId })
        throw new Error('Gagal menghapus baris — coba lagi.')
      }
    },
    [rtdbPath, bookId, year]
  )

  return { rows, status, error, addRow, updateCell, deleteRow }
}
