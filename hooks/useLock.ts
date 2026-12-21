'use client'
// BuRegDes Next — useLock
//
// Tujuan fitur kunci (keputusan pemilik): pengaman ringan agar data tidak
// salah-ketik / terhapus tak sengaja, serta membatasi akses menu verifikator
// (A.1–A.4) ke sekdes. Karena itu `simpleHash` SENGAJA dipertahankan
// sederhana — bukan proteksi terhadap penyerang.
//
// v1.3.0: kunci BARIS kini berdasar `rowUid` (bukan posisi) → tidak bergeser
// saat baris lain dihapus, dan tidak bergantung pada indeks hasil filter.
// Kunci lama (posisi) dimigrasikan otomatis lewat migrateLegacyLocks().
// Penulisan kunci per-kunci (bukan baca-ubah-tulis seluruh map) → dua
// perangkat yang mengunci baris berbeda tidak saling menimpa.
// unlockedSession persisten via localStorage (survive tutup/buka apps).

import { useState, useEffect, useCallback } from 'react'
import { db } from '@/lib/firebase'
import { ref, onValue, set, update } from 'firebase/database'
import type { BookRow } from '@/types'
import { lockKey, planLockMigration } from '@/lib/lockKeys'

export function simpleHash(str: string): number {
  let h = 0
  for (let i = 0; i < str.length; i++) {
    h = (h + str.charCodeAt(i) * (i + 1)) & 0xffffffff
  }
  return h
}

interface SheetLock {
  locked:   boolean
  pinHash?: number
}

interface LockedRows {
  [key: string]: boolean
}

interface UseLockReturn {
  isGlobalLocked:  boolean
  hasPin:          boolean
  hasMasterHash:   boolean
  lockedRows:      LockedRows
  unlockedSession: boolean
  setPin:          (pin: string) => Promise<void>
  unlock:          (pin: string) => boolean
  lock:            () => Promise<void>
  toggleRowLock:   (bookId: string, rowUid: string, year: string) => Promise<void>
  isRowLocked:     (bookId: string, rowUid: string | undefined) => boolean
  /** Terjemahkan kunci lama (posisi) → rowUid untuk satu buku. No-op bila tidak ada kunci lama. */
  migrateLegacyLocks: (bookId: string, rows: BookRow[]) => Promise<void>
  verifyMaster:    (pwd: string) => Promise<boolean>
  setMasterHash:   (pwd: string) => Promise<void>
}

const SESSION_KEY = 'br_unlocked'

export function useLock(activeYear: string): UseLockReturn {
  const [sheetLock,      setSheetLock]      = useState<SheetLock>({ locked: false })
  const [lockedRows,     setLockedRows]     = useState<LockedRows>({})
  const [masterHash,     setMasterHashState] = useState<number | null>(null)

  // unlockedSession: baca dari localStorage agar survive tutup/buka apps
  // Jika sesi terakhir unlock → buka apps lagi = tidak terkunci
  // Jika sesi terakhir lock   → buka apps lagi = terkunci
  const [unlockedSession, setUnlockedSessionState] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false
    return localStorage.getItem(SESSION_KEY) === '1'
  })

  const setUnlockedSession = (v: boolean) => {
    setUnlockedSessionState(v)
    if (typeof window !== 'undefined') {
      if (v) localStorage.setItem(SESSION_KEY, '1')
      else   localStorage.removeItem(SESSION_KEY)
    }
  }

  // Subscribe sheetLocks/globalLock
  useEffect(() => {
    const r = ref(db, 'sheetLocks/globalLock')
    const unsub = onValue(r, snap => {
      const v = snap.val()
      if (v) setSheetLock(v)
      else   setSheetLock({ locked: false })
    })
    return () => unsub()
  }, [])

  // Subscribe lockedRows
  useEffect(() => {
    const r = ref(db, `data/${activeYear}/lockedRows`)
    const unsub = onValue(r, snap => {
      setLockedRows(snap.val() || {})
    })
    return () => unsub()
  }, [activeYear])

  // Subscribe masterHash
  useEffect(() => {
    const r = ref(db, 'masterHash')
    const unsub = onValue(r, snap => {
      const v = snap.val()
      setMasterHashState(typeof v === 'number' ? v : null)
    })
    return () => unsub()
  }, [])

  // Set PIN baru → simpan ke RTDB dengan locked: true
  const setPin = useCallback(async (pin: string) => {
    const pinHash = simpleHash(pin)
    await set(ref(db, 'sheetLocks/globalLock'), { locked: true, pinHash })
    setUnlockedSession(true) // setelah set PIN, sesi ini unlock
  }, [])

  // Unlock dengan PIN
  const unlock = useCallback((pin: string): boolean => {
    if (!sheetLock.pinHash) return false
    const ok = simpleHash(pin) === sheetLock.pinHash
    if (ok) setUnlockedSession(true)
    return ok
  }, [sheetLock.pinHash])

  // Lock kembali — simpan locked:true ke RTDB agar persisten.
  // update() (bukan get+set) → tidak menimpa pinHash dan tidak ada celah baca-tulis.
  const lock = useCallback(async () => {
    await update(ref(db, 'sheetLocks/globalLock'), { locked: true })
    setUnlockedSession(false)
  }, [])

  // Toggle kunci satu baris — tulis PER KUNCI (atomik), kunci = bookId__rowUid
  const toggleRowLock = useCallback(async (bookId: string, rowUid: string, year: string) => {
    const keyRef = ref(db, `data/${year}/lockedRows/${lockKey(bookId, rowUid)}`)
    const currentlyLocked = !!lockedRows[lockKey(bookId, rowUid)]
    await set(keyRef, currentlyLocked ? null : true)
  }, [lockedRows])

  const isRowLocked = useCallback((bookId: string, rowUid: string | undefined): boolean => {
    if (!rowUid) return false
    return !!lockedRows[lockKey(bookId, rowUid)]
  }, [lockedRows])

  const migrateLegacyLocks = useCallback(async (bookId: string, rows: BookRow[]) => {
    const plan = planLockMigration(lockedRows, bookId, rows)
    if (!plan) return
    await update(ref(db, `data/${activeYear}/lockedRows`), plan)
  }, [lockedRows, activeYear])

  const verifyMaster = useCallback(async (pwd: string): Promise<boolean> => {
    if (masterHash === null) return false
    return simpleHash(pwd) === masterHash
  }, [masterHash])

  const setMasterHashFn = useCallback(async (pwd: string) => {
    await set(ref(db, 'masterHash'), simpleHash(pwd))
  }, [])

  return {
    isGlobalLocked:  sheetLock.locked && !unlockedSession,
    hasPin:          !!sheetLock.pinHash,
    hasMasterHash:   masterHash !== null,
    lockedRows,
    unlockedSession,
    setPin,
    unlock,
    lock,
    toggleRowLock,
    isRowLocked,
    migrateLegacyLocks,
    verifyMaster,
    setMasterHash: setMasterHashFn,
  }
}
