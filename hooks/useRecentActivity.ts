'use client'
// ─────────────────────────────────────────────
// Registra Desa — hooks/useRecentActivity.ts (Fase 6 — K13; v2.1: feed audit baru)
// "Aktivitas terbaru" Beranda. BACA-SAJA, SEKALI saat Beranda dibuka (bukan listener):
//  · feed baru `audit/{tahun}/{buku}` — `limitToLast(limit)` per buku (kunci push berurutan
//    waktu, tanpa .indexOn), memuat edit/tambah/hapus/restore tahun aktif;
//  · riwayat lama `history` (read-only, lintas tahun) supaya aktivitas sebelum v1.3 tetap tampil.
// Digabung dan diurut `ts` menurun. Gagal sebagian → tetap tampilkan yang berhasil;
// gagal semua → 'error' dengan items [] (UI: keadaan kosong TANPA toast).
// ─────────────────────────────────────────────

import { useEffect, useState } from 'react'
import { db } from '@/lib/firebase'
import { ref, get, query, limitToLast } from 'firebase/database'
import { createLogger } from '@/lib/logger'
import { BOOKS } from '@/constants/books'
import { pickRecentActivities, pickRecentAudit, mergeRecent, type RecentActivity } from '@/lib/overview'

const log = createLogger('useRecentActivity')

export type ActivityStatus = 'loading' | 'ready' | 'error'

export interface UseRecentActivityReturn {
  status: ActivityStatus
  items:  RecentActivity[]
}

export function useRecentActivity(limit = 5, year?: string): UseRecentActivityReturn {
  const [state, setState] = useState<UseRecentActivityReturn>({ status: 'loading', items: [] })

  useEffect(() => {
    let cancelled = false
    const legacy = get(ref(db, 'history')).then(snap => pickRecentActivities(snap.exists() ? snap.val() : null, limit))
    const tasks: Array<Promise<RecentActivity[]>> = [legacy]
    if (year) {
      tasks.push(Promise.all(BOOKS.map(b =>
        get(query(ref(db, `audit/${year}/${b.id}`), limitToLast(limit)))
          .then(snap => pickRecentAudit(snap.exists() ? { [b.id]: snap.val() } : null, limit)),
      )).then(lists => mergeRecent(lists, limit)))
    }

    Promise.allSettled(tasks).then(results => {
      if (cancelled) return
      const ok = results.filter((r): r is PromiseFulfilledResult<RecentActivity[]> => r.status === 'fulfilled')
      results.forEach(r => { if (r.status === 'rejected') log.error('Gagal memuat sebagian aktivitas', r.reason) })
      if (ok.length === 0) { setState({ status: 'error', items: [] }); return }
      setState({ status: 'ready', items: mergeRecent(ok.map(r => r.value), limit) })
    })
    return () => { cancelled = true }
  }, [limit, year])

  return state
}
