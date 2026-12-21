'use client'
// ─────────────────────────────────────────────
// Registra Desa — hooks/useOverview.tsx (BARU, Fase 6 — K13, B11)
// Penyedia konteks BACA-SAJA untuk ringkasan data tahun aktif.
//
// SATU listener `onValue` ke `data/{tahun}/tableData` (path yang sudah ada,
// BUKAN akar RTDB), dipasang sekali di app/app/layout.tsx dan dilepas saat
// unmount / tahun berganti. Melebur `useBookCounts` (Fase 3): Sidebar
// membaca `bookCounts`, Beranda membaca `tableData` (diurai oleh
// lib/overview.parseTableData) — tidak ada listener kedua di path yang sama.
// Listener induk ini juga melayani listener anak milik useBookData dari
// cache SDK, jadi tidak ada unduhan ganda untuk buku aktif.
//
// Tanpa tulis, tanpa path baru. `bookCounts`/`tableData` bernilai null
// selama memuat / gagal (UI menampilkan "–", bukan angka bohong), dan
// data tahun lain tidak pernah tampil sebagai milik tahun aktif.
// ─────────────────────────────────────────────

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { db } from '@/lib/firebase'
import { ref, onValue } from 'firebase/database'
import { createLogger } from '@/lib/logger'
import { countRowsByBook, type BookCounts } from '@/hooks/useBookCounts'

const log = createLogger('useOverview')

export type OverviewStatus = 'loading' | 'ready' | 'error'

export interface OverviewValue {
  /** Tahun yang datanya sedang/telah dimuat. */
  year:       string
  status:     OverviewStatus
  /** Jumlah entri per buku; null selama memuat / gagal. */
  bookCounts: BookCounts | null
  /** Snapshot mentah `data/{tahun}/tableData` (null = kosong atau belum dimuat). */
  tableData:  unknown | null
}

interface SnapshotState {
  year:   string
  status: OverviewStatus
  raw:    unknown | null
}

const OverviewContext = createContext<OverviewValue | null>(null)

export function OverviewProvider({ year, bookIds, children }: {
  year: string
  bookIds: readonly string[]
  children: ReactNode
}) {
  const [state, setState] = useState<SnapshotState>({ year, status: 'loading', raw: null })
  const idsKey = bookIds.join(',')

  useEffect(() => {
    if (!year) return
    const tableRef = ref(db, `data/${year}/tableData`)
    const unsub = onValue(
      tableRef,
      (snap) => setState({ year, status: 'ready', raw: snap.exists() ? snap.val() : null }),
      (err) => {
        log.error('Gagal memuat ringkasan data', err)
        setState({ year, status: 'error', raw: null })
      },
    )
    return () => unsub()
  }, [year])

  const value = useMemo<OverviewValue>(() => {
    // Hasil tahun lain tidak boleh tampil sebagai milik tahun aktif.
    if (state.year !== year) return { year, status: 'loading', bookCounts: null, tableData: null }
    if (state.status !== 'ready') return { year, status: state.status, bookCounts: null, tableData: null }
    const ids = idsKey.split(',').filter(Boolean)
    return { year, status: 'ready', bookCounts: countRowsByBook(state.raw, ids), tableData: state.raw }
  }, [state, year, idsKey])

  return <OverviewContext.Provider value={value}>{children}</OverviewContext.Provider>
}

export function useOverview(): OverviewValue {
  const ctx = useContext(OverviewContext)
  if (!ctx) throw new Error('useOverview must be used within OverviewProvider')
  return ctx
}
