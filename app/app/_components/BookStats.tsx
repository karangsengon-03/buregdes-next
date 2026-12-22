'use client'
// ─────────────────────────────────────────────
// Registra Desa — app/app/_components/BookStats.tsx (Fase 4)
// Kartu ringkasan (Total entri, Terkunci) + grafik "jumlah entri per
// bulan" untuk buku aktif (≥700px saja). TANPA kartu "Data lengkap %"
// (K2/B4 — belum diputuskan).
//
// Grafik: label Jan–Des, angka di atas batang, bulan berjalan bertanda
// emas (`--gold`). Dihitung dari kolom tanggal utama buku (kolom date
// pertama) untuk tahun aktif lewat lib/overview.ts (parser K3). Entri yang
// tanggalnya tak terbaca TIDAK hilang diam-diam: dilaporkan di bawah grafik.
// Buku tanpa kolom date → grafik disembunyikan.
// ─────────────────────────────────────────────

import { isRowFilled } from '@/lib/rows'
import { useMemo } from 'react'
import type { BookColumn, BookRow } from '@/types'
import {
  MONTH_LABELS, pickPrimaryDateColumn, countEntriesByMonth, currentMonthIndex,
} from '@/lib/overview'

interface BookStatsProps {
  rows:        BookRow[]
  cols:        BookColumn[]
  year:        string
  lockedCount: number
  /** Untuk tes: menentukan "bulan berjalan". */
  now?:        Date
}

export function BookStats({ rows: allRows, cols, year, lockedCount, now }: BookStatsProps) {
  // Baris kosong (baru ditambahkan, belum diisi) bukan entri — tidak masuk total maupun grafik.
  const rows = useMemo(() => allRows.filter(isRowFilled), [allRows])
  const dateCol = useMemo(() => pickPrimaryDateColumn(cols), [cols])
  const counts  = useMemo(
    () => (dateCol ? countEntriesByMonth(rows, dateCol.k, year) : null),
    [rows, dateCol, year],
  )
  const cur = currentMonthIndex(year, now)

  return (
    <div className={`rg-sg${dateCol ? '' : ' nochart'}`}>
      <div className="rg-cd">
        <small>Total entri</small>
        <b className="n">{rows.length}</b>
        <p>baris data</p>
      </div>
      <div className="rg-cd">
        <small>Terkunci</small>
        <b className="n">{lockedCount}</b>
        <p>baris dilindungi</p>
      </div>
      {dateCol && counts && <MonthChart counts={counts} year={year} cur={cur} dateLabel={dateCol.l} />}
    </div>
  )
}

function MonthChart({ counts, year, cur, dateLabel }: {
  counts: ReturnType<typeof countEntriesByMonth>; year: string; cur: number; dateLabel: string
}) {
  const { months, unreadable, otherYear } = counts
  const mx  = Math.max(1, ...months)
  const sum = months.reduce((a, b) => a + b, 0)
  const summary = MONTH_LABELS.map((m, i) => `${m} ${months[i]}`).join(', ')

  return (
    <div className="rg-cd rg-cht">
      <div className="rg-ch2">
        <div>
          <small>Jumlah entri per bulan</small>
          <p>Tahun {year} · dari kolom {dateLabel}</p>
        </div>
        <span className="rg-cc">{sum} entri</span>
      </div>
      <div className="rg-chart" role="img" aria-label={`Grafik jumlah entri per bulan, tahun ${year}: ${summary}`}>
        <div className="rg-gl" aria-hidden="true"><i /><i /><i /></div>
        <div className="rg-bars" aria-hidden="true">
          {months.map((n, i) => (
            <div key={i} className={`rg-bar${i === cur ? ' cur' : ''}`} title={`${MONTH_LABELS[i]} ${year}: ${n} entri`}>
              <b>{n || ''}</b>
              <i
                className={n ? '' : 'z'}
                style={{ height: n ? Math.max(10, Math.round((n / mx) * 88)) : 0, animationDelay: `${i * 40}ms` }}
              />
              <small>{MONTH_LABELS[i]}</small>
            </div>
          ))}
        </div>
      </div>
      {(unreadable > 0 || otherYear > 0) && (
        <p className="rg-note">
          {[
            unreadable > 0 ? `${unreadable} entri tanpa tanggal terbaca` : '',
            otherYear > 0 ? `${otherYear} entri bertanggal di luar tahun ${year}` : '',
          ].filter(Boolean).join(' · ')}
        </p>
      )}
    </div>
  )
}
