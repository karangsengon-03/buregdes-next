'use client'
// ─────────────────────────────────────────────
// BuRegDes Next — AppContext
// Global state: activeBook, activeYear, isOnline, toast
//
// Fase audit 2026-08:
// - toast: sebelumnya satu slot tunggal — toast kedua yang
//   masuk sebelum toast pertama selesai tampil akan langsung
//   MENIMPA toast pertama (setToast overwrite), bukan mengantre.
//   Sekarang toast adalah ANTREAN (array) — tiap showToast()
//   menambah ke antrean, komponen Toast menampilkan satu per
//   satu sampai antrean habis. Tidak ada notifikasi yang hilang
//   lagi walau beberapa dipanggil cepat berurutan (mis. saat
//   simpan banyak field sekaligus).
// - searchQuery: sekarang juga membawa filteredCount/totalCount
//   agar Header bisa menampilkan badge hasil pencarian yang
//   akurat, alih-alih hardcode "0/0". page.tsx (yang punya akses
//   ke data & hasil filter) yang memanggil setSearchCounts().
//
// Redesain Registra Desa (Fase 1): menambah state TAMPILAN baru saja —
// sidebarCollapsed (rel ikon, kunci localStorage `brSidebar`) dan
// textSize (kunci `brTextSize`). Nilainya dibaca/ditulis lewat
// lib/theme.ts + hooks/useViewPrefs.ts (useSyncExternalStore), jadi
// tidak ada setState-di-effect dan tidak ada hydration mismatch.
// State yang sudah ada TIDAK diubah.
//
// Fase 3 (K7): menambah flag tampilan `pendingDialog` — Cetak/Export yang
// dipicu dari halaman selain /app (mis. /app/settings) menaruh permintaan
// di sini lalu berpindah ke /app; AppPage membukanya saat mount. Hanya
// state tampilan, tidak ada tulis ke RTDB.
// ─────────────────────────────────────────────

import {
  createContext,
  useContext,
  useState,
  useCallback,
  useEffect,
  useRef,
  type ReactNode,
} from 'react'
import { db } from '@/lib/firebase'
import { ref, onValue } from 'firebase/database'
import { BOOKS, DEFAULT_YEAR } from '@/constants/books'
import type { BookDef, ToastMessage } from '@/types'
import { useSidebarCollapsed, useTextSize } from '@/hooks/useViewPrefs'
import { writeSidebarCollapsed, writeTextSize, type TextSize } from '@/lib/theme'

/** Dialog yang dibuka dari luar AppPage (Sidebar). */
export type AppDialogKind = 'print' | 'export'

interface AppContextValue {
  activeBook: BookDef
  setActiveBook: (book: BookDef) => void
  activeYear: string
  setActiveYear: (year: string) => void
  isOnline: boolean
  /** Antrean toast — biasanya 0 atau 1 elemen terlihat, tapi bisa lebih saat menunggu giliran tampil. */
  toastQueue: ToastMessage[]
  showToast: (msg: Omit<ToastMessage, 'id'>) => void
  /** Menutup toast yang sedang tampil (elemen pertama di antrean) lebih awal. */
  dismissToast: () => void
  searchQuery: string
  setSearchQuery: (q: string) => void
  /** Jumlah hasil pencarian saat ini & total baris — untuk badge "x/y" di Header. */
  filteredCount: number
  totalCount: number
  setSearchCounts: (filtered: number, total: number) => void
  /** BARU (tampilan): sidebar diciutkan jadi rel ikon. Tersimpan di `brSidebar`. */
  sidebarCollapsed: boolean
  setSidebarCollapsed: (collapsed: boolean) => void
  /** BARU (tampilan): ukuran teks. Tersimpan di `brTextSize`. */
  textSize: TextSize
  setTextSize: (size: TextSize) => void
  /** BARU (tampilan, K7): permintaan membuka Cetak/Export setelah berpindah ke /app. */
  pendingDialog: AppDialogKind | null
  requestDialog: (kind: AppDialogKind) => void
  clearPendingDialog: () => void
}

const AppContext = createContext<AppContextValue | null>(null)

export function AppProvider({ children }: { children: ReactNode }) {
  const [activeBook, setActiveBook] = useState<BookDef>(BOOKS[0])
  const [activeYear, setActiveYear] = useState<string>(DEFAULT_YEAR)
  const [isOnline, setIsOnline]     = useState(true)
  const [toastQueue, setToastQueue] = useState<ToastMessage[]>([])
  const [searchQuery, setSearchQuery] = useState<string>('')
  const [filteredCount, setFilteredCount] = useState(0)
  const [totalCount, setTotalCount]       = useState(0)
  const [pendingDialog, setPendingDialog]   = useState<AppDialogKind | null>(null)
  const toastTimer                  = useRef<ReturnType<typeof setTimeout> | null>(null)
  const sidebarCollapsed = useSidebarCollapsed()
  const textSize         = useTextSize()

  // Firebase connection monitor
  useEffect(() => {
    const connRef = ref(db, '.info/connected')
    const unsub = onValue(connRef, (snap) => {
      setIsOnline(snap.val() === true)
    })
    return () => unsub()
  }, [])

  // Saat elemen pertama antrean berubah (toast baru tampil / toast
  // sebelumnya selesai), jadwalkan auto-dismiss untuk elemen itu.
  useEffect(() => {
    if (toastTimer.current) clearTimeout(toastTimer.current)
    if (toastQueue.length === 0) return

    const current = toastQueue[0]
    toastTimer.current = setTimeout(() => {
      setToastQueue(q => q.slice(1))
    }, current.duration ?? 3000)

    return () => {
      if (toastTimer.current) clearTimeout(toastTimer.current)
    }
  }, [toastQueue])

  const showToast = useCallback((msg: Omit<ToastMessage, 'id'>) => {
    const id = `${Date.now().toString()}-${Math.random().toString(36).slice(2, 6)}`
    setToastQueue(q => [...q, { ...msg, id }])
  }, [])

  const dismissToast = useCallback(() => {
    setToastQueue(q => q.slice(1))
  }, [])

  const setSearchCounts = useCallback((filtered: number, total: number) => {
    setFilteredCount(filtered)
    setTotalCount(total)
  }, [])

  const requestDialog      = useCallback((kind: AppDialogKind) => setPendingDialog(kind), [])
  const clearPendingDialog = useCallback(() => setPendingDialog(null), [])

  return (
    <AppContext.Provider value={{
      activeBook, setActiveBook,
      activeYear, setActiveYear,
      isOnline,
      toastQueue, showToast, dismissToast,
      searchQuery, setSearchQuery,
      filteredCount, totalCount, setSearchCounts,
      sidebarCollapsed, setSidebarCollapsed: writeSidebarCollapsed,
      textSize, setTextSize: writeTextSize,
      pendingDialog, requestDialog, clearPendingDialog,
    }}>
      {children}
    </AppContext.Provider>
  )
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error('useApp must be used within AppProvider')
  return ctx
}
