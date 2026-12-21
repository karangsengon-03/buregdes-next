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
import { BOOKS, DEFAULT_YEAR, YEARS } from '@/constants/books'
import type { BookDef, ToastMessage } from '@/types'
import { getPendingWrites } from '@/lib/pendingWrites'

/** Modal yang bisa diminta dari mana saja (mis. Sidebar) dan dibuka oleh halaman /app. */
export type RequestedModal = 'print' | 'export'

const LS_YEAR = 'brYear'
const LS_BOOK = 'brBook'

function readStoredYear(): string {
  if (typeof window === 'undefined') return DEFAULT_YEAR
  try {
    const y = localStorage.getItem(LS_YEAR)
    return y && YEARS.includes(y) ? y : DEFAULT_YEAR
  } catch { return DEFAULT_YEAR }
}
function readStoredBook(): BookDef {
  if (typeof window === 'undefined') return BOOKS[0]
  try {
    const id = localStorage.getItem(LS_BOOK)
    return BOOKS.find(b => b.id === id) ?? BOOKS[0]
  } catch { return BOOKS[0] }
}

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
  /** Minta halaman /app membuka modal (menggantikan CustomEvent window yang tidak punya pendengar di halaman lain). */
  requestedModal: RequestedModal | null
  requestModal: (m: RequestedModal) => void
  clearRequestedModal: () => void
}

const AppContext = createContext<AppContextValue | null>(null)

export function AppProvider({ children }: { children: ReactNode }) {
  // Tahun & buku aktif dipertahankan di localStorage supaya tidak kembali ke
  // tahun kalender saat dimuat ulang (dan tidak "pindah tahun" otomatis tiap 1 Januari).
  // Konten yang bergantung pada nilai ini baru dirender setelah AppShell lolos
  // autentikasi (sebelumnya hanya spinner, sama di server & klien), jadi
  // membaca localStorage di initializer tidak menyebabkan mismatch hidrasi.
  const [activeBook, setActiveBookState] = useState<BookDef>(readStoredBook)
  const [activeYear, setActiveYearState] = useState<string>(readStoredYear)
  const [requestedModal, setRequestedModal] = useState<RequestedModal | null>(null)

  const setActiveBook = useCallback((book: BookDef) => {
    setActiveBookState(book)
    try { localStorage.setItem(LS_BOOK, book.id) } catch { /* mode privat/penuh — abaikan */ }
  }, [])
  const setActiveYear = useCallback((year: string) => {
    setActiveYearState(year)
    try { localStorage.setItem(LS_YEAR, year) } catch { /* abaikan */ }
  }, [])
  const requestModal = useCallback((m: RequestedModal) => setRequestedModal(m), [])
  const clearRequestedModal = useCallback(() => setRequestedModal(null), [])
  const [isOnline, setIsOnline]     = useState(true)
  const [toastQueue, setToastQueue] = useState<ToastMessage[]>([])
  const [searchQuery, setSearchQuery] = useState<string>('')
  const [filteredCount, setFilteredCount] = useState(0)
  const [totalCount, setTotalCount]       = useState(0)
  const toastTimer                  = useRef<ReturnType<typeof setTimeout> | null>(null)

  // Firebase connection monitor
  useEffect(() => {
    const connRef = ref(db, '.info/connected')
    const unsub = onValue(connRef, (snap) => {
      setIsOnline(snap.val() === true)
    })
    return () => unsub()
  }, [])

  // Peringatkan bila halaman ditutup saat masih ada tulis RTDB yang belum diakui server
  // (mis. offline). RTDB web tidak menyimpan antrean tulis ke disk.
  useEffect(() => {
    const handler = (e: BeforeUnloadEvent) => {
      if (getPendingWrites() > 0) { e.preventDefault(); e.returnValue = '' }
    }
    window.addEventListener('beforeunload', handler)
    return () => window.removeEventListener('beforeunload', handler)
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

  return (
    <AppContext.Provider value={{
      activeBook, setActiveBook,
      activeYear, setActiveYear,
      isOnline,
      toastQueue, showToast, dismissToast,
      searchQuery, setSearchQuery,
      filteredCount, totalCount, setSearchCounts,
      requestedModal, requestModal, clearRequestedModal,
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
