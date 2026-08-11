'use client'
// ─────────────────────────────────────────────
// BuRegDes Next — useHistory hook (Session 8 Fixed)
//
// RTDB Path (SESUAI STRUKTUR AKTUAL):
//   /history/{bookId}   ← ROOT level, bukan di bawah /data/{year}
//   Setiap entry: array of objects per baris (ri = row index)
//
// Schema entry yang SUDAH ADA di RTDB:
//   { bookId, colLabel, key, newVal, ri, ts, user }
//   ├ bookId:   string       → 'A1', 'A6', dll
//   ├ colLabel: string       → label kolom (e.g. 'NOMOR')
//   ├ key:      string       → field key (e.g. 'nomor')
//   ├ newVal:   any          → nilai baru setelah edit
//   ├ ri:       number       → row index (posisi baris di array SAAT edit terjadi)
//   ├ ts:       number       → timestamp ms
//   └ user:     string       → display name user
//
// Path penyimpanan (/history/{bookId}/{ri}) sengaja DIPERTAHANKAN
// agar riwayat tetap terlihat "per baris" — sesuai keinginan
// eksplisit agar mudah melihat "baris ini siapa yang buat/edit".
//
// Fase audit 2026-08: `ri` adalah posisi baris SAAT edit terjadi.
// Kalau ada baris LAIN dihapus setelahnya, semua baris di
// bawahnya bergeser index (lihat useBookData.deleteRow) — jadi
// `ri` yang tersimpan bisa jadi tidak lagi menunjuk baris yang
// sama. Untuk mengatasi ini TANPA mengubah cara penyimpanan,
// setiap entry sekarang juga membawa `rowUid` (id stabil baris,
// lihat types.BookRow.rowUid). Konsumen (HistoryDrawer) bisa
// mencocokkan rowUid entry dengan rowUid baris yang sekarang ada
// di posisi itu — kalau cocok, riwayat pasti akurat; kalau tidak
// cocok/rowUid kosong (entry lama), tetap ditampilkan apa adanya
// dengan penanda "baris sudah bergeser posisi" alih-alih
// menyesatkan seolah pasti akurat.
// ─────────────────────────────────────────────

import { useEffect, useState, useCallback } from 'react'
import { database, auth } from '@/lib/firebase'
import {
  ref,
  query,
  limitToLast,
  onValue,
  push,
  serverTimestamp,
} from 'firebase/database'
import { createLogger } from '@/lib/logger'

const log = createLogger('useHistory')

// Schema sesuai data aktual di RTDB
export interface HistoryEntry {
  _pushKey: string       // Firebase push key (key dari object entry)
  bookId:   string       // 'A1', 'A6', dll
  colLabel: string       // Label kolom: 'NOMOR SURAT', 'TENTANG', dll
  key:      string       // Field key: 'nomor', 'tentang', dll
  newVal:   string | number | null
  ri:       number       // Row index SAAT edit terjadi — bisa tidak lagi akurat kalau ada baris lain dihapus setelahnya
  rowUid?:  string       // Id stabil baris (lihat BookRow.rowUid) — dipakai untuk verifikasi apakah `ri` masih menunjuk baris yang sama. Entry lama (sebelum fitur ini) tidak punya rowUid.
  ts:       number       // Timestamp ms
  user:     string       // Nama user
}

interface LogEditParams {
  bookId:   string
  ri:       number       // row index (posisi di array)
  rowUid?:  string       // id stabil baris yang diedit, kalau baris punya rowUid (baris lama mungkin belum)
  key:      string       // field key
  colLabel: string       // label kolom yang tampil di history drawer
  newVal:   string | number | null
}

interface UseHistoryReturn {
  entries:  HistoryEntry[]
  status:   'loading' | 'ready'
  logEdit:  (params: LogEditParams) => Promise<void>
}

// Ambil max 60 entry terbaru (limitToLast pada array RTDB = 60 row-group terakhir)
const LIMIT = 60

export function useHistory(bookId: string): UseHistoryReturn {
  const [entries, setEntries] = useState<HistoryEntry[]>([])
  // Fase audit 2026-08: sebelumnya default 'idle', di-set 'loading' lewat
  // setState di awal effect — di-flag ESLint set-state-in-effect. Satu-
  // satunya pemanggil (page.tsx) selalu memberi activeBook.id yang valid
  // (tidak pernah string kosong dalam praktiknya — activeBook diinisialisasi
  // dari BOOKS[0] di AppContext), jadi 'idle' tidak pernah benar-benar
  // teramati sebagai state terpisah — default langsung 'loading'.
  const [status,  setStatus]  = useState<'loading' | 'ready'>('loading')

  useEffect(() => {
    if (!bookId) return

    // Path: /history/{bookId} — ROOT level
    const histRef = ref(database, `history/${bookId}`)
    const q       = query(histRef, limitToLast(LIMIT))

    const unsub = onValue(q, snap => {
      if (!snap.exists()) {
        setEntries([])
        setStatus('ready')
        return
      }

      // Data: array of objects, setiap element = satu "group baris"
      // Di dalam tiap group: object keyed by push key → entry
      const raw = snap.val()
      const result: HistoryEntry[] = []

      // raw bisa array atau object (RTDB kadang collapse array)
      const groups: Array<Record<string, Omit<HistoryEntry, '_pushKey'>>> =
        Array.isArray(raw) ? raw : Object.values(raw)

      for (const group of groups) {
        if (!group || typeof group !== 'object') continue
        for (const [pushKey, entry] of Object.entries(group)) {
          if (!entry || typeof entry !== 'object') continue
          result.push({
            _pushKey: pushKey,
            bookId:   (entry as HistoryEntry).bookId   ?? bookId,
            colLabel: (entry as HistoryEntry).colLabel  ?? '',
            key:      (entry as HistoryEntry).key       ?? '',
            newVal:   (entry as HistoryEntry).newVal    ?? null,
            ri:       (entry as HistoryEntry).ri        ?? 0,
            rowUid:   (entry as HistoryEntry).rowUid    ?? undefined,
            ts:       (entry as HistoryEntry).ts        ?? 0,
            user:     (entry as HistoryEntry).user      ?? 'Pengguna',
          })
        }
      }

      // Sort terbaru dulu
      result.sort((a, b) => b.ts - a.ts)
      setEntries(result.slice(0, 100))   // tampilkan max 100 entry
      setStatus('ready')
    }, (err) => {
      log.error('Gagal memuat riwayat', err)
      setStatus('ready')
    })

    return () => unsub()  // Firebase v10: onValue() returns unsubscribe fn
  }, [bookId])

  // Log satu perubahan — schema sama dengan yang sudah ada di RTDB
  const logEdit = useCallback(async (params: LogEditParams) => {
    const user = auth.currentUser
    if (!user) return

    const userName = user.displayName
      || user.email?.split('@')[0]
      || 'Pengguna'

    // Path: /history/{bookId}/{ri}  ← push ke index baris yang sesuai
    // Ini mengikuti pola yang sudah ada: history[bookId][ri][pushKey] = entry
    try {
      const rowRef = ref(database, `history/${params.bookId}/${params.ri}`)
      await push(rowRef, {
        bookId:   params.bookId,
        colLabel: params.colLabel,
        key:      params.key,
        newVal:   params.newVal ?? null,
        ri:       params.ri,
        rowUid:   params.rowUid ?? null,
        ts:       serverTimestamp(),
        user:     userName,
      })
    } catch (err) {
      // Riwayat gagal tercatat TIDAK boleh menggagalkan penyimpanan
      // data utama (updateCell sudah jalan duluan) — cukup dicatat
      // ke logger, jangan lempar ulang ke pemanggil.
      log.error('Gagal mencatat riwayat edit', err)
    }
  }, [])

  return { entries, status, logEdit }
}
