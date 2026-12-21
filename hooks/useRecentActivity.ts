'use client'
// ─────────────────────────────────────────────
// Registra Desa — hooks/useRecentActivity.ts (BARU, Fase 6 — K13)
// "Aktivitas terbaru" Beranda. BACA-SAJA, SEKALI: satu `get()` ke `history`
// saat Beranda dibuka (bukan listener), diratakan dan diurut `ts` menurun
// oleh lib/overview.pickRecentActivities (default 5 butir). hooks/useHistory
// (E1) tidak diubah/dipakai.
//
// Gagal atau kosong → status 'error'/'ready' dengan items [] — UI menampilkan
// keadaan kosong TANPA toast. Riwayat tidak dikunci per tahun TA (path
// `history/{bookId}/{ri}`), jadi butir bisa lintas tahun (B38).
// ─────────────────────────────────────────────

import { useEffect, useState } from 'react'
import { db } from '@/lib/firebase'
import { ref, get } from 'firebase/database'
import { createLogger } from '@/lib/logger'
import { pickRecentActivities, type RecentActivity } from '@/lib/overview'

const log = createLogger('useRecentActivity')

export type ActivityStatus = 'loading' | 'ready' | 'error'

export interface UseRecentActivityReturn {
  status: ActivityStatus
  items:  RecentActivity[]
}

export function useRecentActivity(limit = 5): UseRecentActivityReturn {
  const [state, setState] = useState<UseRecentActivityReturn>({ status: 'loading', items: [] })

  useEffect(() => {
    let cancelled = false
    get(ref(db, 'history'))
      .then(snap => {
        if (cancelled) return
        setState({ status: 'ready', items: pickRecentActivities(snap.exists() ? snap.val() : null, limit) })
      })
      .catch(err => {
        log.error('Gagal memuat aktivitas terbaru', err)
        if (!cancelled) setState({ status: 'error', items: [] })
      })
    return () => { cancelled = true }
  }, [limit])

  return state
}
