'use client'
// ─────────────────────────────────────────────
// Registra Desa — /app/beranda (BARU, Fase 6 — G3, J3)
// Beranda: sapaan sesuai jam + tanggal; kartu Total entri & Terkunci;
// grafik "Jumlah entri per bulan · semua buku"; 6 ubin buku; linimasa
// "Aktivitas terbaru" (maks. 5). TANPA tombol aksi cepat dan TANPA
// "progres kelengkapan" (K2/B4). SEMUA data baca-saja:
//  · jumlah/grafik/ubin  ← useOverview (satu listener `tableData` di layout, K13);
//  · "Terkunci"          ← useLock(activeYear) (E1), dipanggil SEKALI di sini (B38)
//                          dengan definisi Fase 4: kunci per-baris + seluruh
//                          A.1–A.4 bila kunci buku aktif;
//  · aktivitas           ← useRecentActivity: satu get() `history`, bukan listener.
// Mengetuk ubin: setActiveBook + ke /app (sama dengan memilih buku di Sidebar).
// Cetak/Export dari sini lewat Sidebar → requestDialog (K7, sudah ada).
// ─────────────────────────────────────────────

import { useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { TriangleAlert } from 'lucide-react'
import { useApp } from '@/contexts/AppContext'
import { useAuth } from '@/hooks/useAuth'
import { useLock } from '@/hooks/useLock'
import { useOverview } from '@/hooks/useOverview'
import { useRecentActivity } from '@/hooks/useRecentActivity'
import { useStoredDesaProfile } from '@/hooks/useDesaProfile'
import { BOOKS } from '@/constants/books'
import { ROUTES } from '@/constants/routes'
import { formatNamaDesa } from '@/lib/desaProfile'
import {
  aggregateMonthly, currentMonthIndex, formatLongDate, greetingForHour,
  lockedCountsByBook, parseTableData,
} from '@/lib/overview'
import type { BookDef } from '@/types'
import { EnterFx } from '../_components/EnterFx'
import { HomeHero } from '../_components/HomeHero'
import { MonthlyBarChart } from '../_components/MonthlyBarChart'
import { BookTile } from '../_components/BookTile'
import { ActivityTimeline } from '../_components/ActivityTimeline'

const BOOK_IDS = BOOKS.map(b => b.id)
const sum = (values: number[]) => values.reduce((a, b) => a + b, 0)

export default function BerandaPage() {
  const router = useRouter()
  const { activeYear, setActiveBook } = useApp()
  const { user } = useAuth()
  const profile = useStoredDesaProfile()
  const { status, bookCounts, tableData } = useOverview()
  const { isGlobalLocked, isRowLocked } = useLock(activeYear)
  const activity = useRecentActivity(5, activeYear)

  // Sapaan/tanggal mengikuti jam; diperbarui tiap menit selagi halaman terbuka.
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 60_000)
    return () => clearInterval(t)
  }, [])

  const rowsByBook = useMemo(
    () => (status === 'ready' ? parseTableData(tableData, BOOK_IDS) : null),
    [status, tableData],
  )
  const monthly = useMemo(
    () => (rowsByBook ? aggregateMonthly(rowsByBook, BOOKS, activeYear) : null),
    [rowsByBook, activeYear],
  )
  const lockedBy = useMemo(
    // Kunci baris berbasis rowUid → status dicari lewat baris pada posisi i di buku itu.
    () => (bookCounts
      ? lockedCountsByBook(
          bookCounts, BOOK_IDS, isGlobalLocked,
          (id, i) => isRowLocked(id, rowsByBook?.[id]?.[i]?.rowUid),
        )
      : null),
    [bookCounts, isGlobalLocked, isRowLocked, rowsByBook],
  )

  const totalEntries = bookCounts ? sum(BOOK_IDS.map(id => bookCounts[id] ?? 0)) : null
  const totalLocked  = lockedBy ? sum(BOOK_IDS.map(id => lockedBy[id] ?? 0)) : null
  const userName = user?.displayName || user?.email?.split('@')[0] || 'Pengguna'

  const openBook = (book: BookDef) => {
    setActiveBook(book)
    router.push(ROUTES.APP)
  }

  return (
    <div className="rg-pg">
      <div className="rg-ct">
        <HomeHero
          greeting={greetingForHour(now.getHours())}
          dateLabel={formatLongDate(now)}
          userName={userName}
          namaDesa={formatNamaDesa(profile.desa)}
          year={activeYear}
        />

        {status === 'error' && (
          <p className="rg-note dg" role="alert">
            <TriangleAlert size={16} aria-hidden="true" />
            <span>Gagal memuat ringkasan data. Periksa koneksi internet, lalu muat ulang halaman.</span>
          </p>
        )}

        {/* key = status: grafik tumbuh sekali saat data pertama tiba; pembaruan data
            berikutnya (status tetap 'ready') TIDAK memutar ulang animasi. */}
        <EnterFx key={`${status}|${activeYear}`}>
          <div className="rg-hg">
            <div className="rg-cd">
              <small>Total entri</small>
              <b className="n">{totalEntries ?? '–'}</b>
              <p>di {BOOKS.length} buku register</p>
            </div>
            <div className="rg-cd">
              <small>Terkunci</small>
              <b className="n">{totalLocked ?? '–'}</b>
              <p>baris dilindungi</p>
            </div>
            {status !== 'error' && (
              <div className="rg-cd rg-hch">
                {monthly ? (
                  <MonthlyBarChart
                    title="Jumlah entri per bulan · semua buku"
                    subtitle={`Tahun ${activeYear} · dihitung dari kolom tanggal tiap buku`}
                    counts={monthly}
                    year={activeYear}
                    cur={currentMonthIndex(activeYear, now)}
                  />
                ) : (
                  <div className="rg-hsk-w" role="status" aria-label="Memuat grafik">
                    <div className="rg-hsk tall" />
                  </div>
                )}
              </div>
            )}
          </div>

          <h2 className="rg-sh3">Buku Register</h2>
          <div className="rg-tiles">
            {BOOKS.map(book => (
              <BookTile
                key={book.id}
                book={book}
                count={bookCounts ? (bookCounts[book.id] ?? 0) : null}
                locked={lockedBy ? (lockedBy[book.id] ?? 0) : null}
                onOpen={openBook}
              />
            ))}
          </div>
        </EnterFx>

        <h2 className="rg-sh3">Aktivitas Terbaru</h2>
        <ActivityTimeline status={activity.status} items={activity.items} />
      </div>
    </div>
  )
}
