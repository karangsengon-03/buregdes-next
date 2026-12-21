'use client'
// ─────────────────────────────────────────────
// Registra Desa — app/app/_components/ActivityTimeline.tsx (BARU, Fase 6)
// Linimasa "Aktivitas terbaru" Beranda (maks. 5 butir; prototype `.tm/.ti`).
// Baca-saja. Memuat → kerangka; kosong ATAU gagal → keadaan kosong tanpa
// toast (K13). Teks: "{pengguna} mengubah {kolom}" + "{kode} {nama} · {waktu}".
// ─────────────────────────────────────────────

import { BOOKS } from '@/constants/books'
import { formatRelativeTime } from '@/lib/bookView'
import type { RecentActivity } from '@/lib/overview'
import type { ActivityStatus } from '@/hooks/useRecentActivity'

interface ActivityTimelineProps {
  status: ActivityStatus
  items:  RecentActivity[]
  /** Untuk tes: patokan "waktu relatif". */
  now?:   number
}

function verbOf(action: RecentActivity['action']): string {
  return action === 'add' ? 'menambah' : action === 'delete' ? 'menghapus' : action === 'restore' ? 'memulihkan' : 'mengubah'
}

export function ActivityTimeline({ status, items, now }: ActivityTimelineProps) {
  if (status === 'loading') {
    return (
      <div className="rg-hsk-w" role="status" aria-label="Memuat aktivitas terbaru">
        {[0, 1, 2].map(i => <div key={i} className="rg-hsk" />)}
      </div>
    )
  }
  if (items.length === 0) {
    return <p className="rg-hmt">Belum ada aktivitas tercatat.</p>
  }
  return (
    <ol className="rg-tm" aria-label="Aktivitas terbaru">
      {items.map(item => {
        const book = BOOKS.find(b => b.id === item.bookId)
        const where = book ? `${book.kode} ${book.shortName ?? book.judul}` : item.bookId
        return (
          <li key={item.id} className="rg-ti">
            <b>{item.user}</b> {verbOf(item.action)} <b>{item.action === 'edit' ? (item.colLabel || 'data') : 'baris'}</b>
            <small>{where} · {formatRelativeTime(item.ts, now)}</small>
          </li>
        )
      })}
    </ol>
  )
}
