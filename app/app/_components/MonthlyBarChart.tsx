'use client'
// ─────────────────────────────────────────────
// Registra Desa — app/app/_components/MonthlyBarChart.tsx (BARU, Fase 6)
// Grafik batang "jumlah entri per bulan" untuk Beranda (semua buku).
// Tampilan SAMA dengan grafik buku di BookStats (kelas .rg-chart/.rg-bars/
// .rg-bar — Fase 4), tetapi komponen sendiri supaya halaman buku tidak
// tersentuh. Murni tampilan: data datang dari lib/overview.aggregateMonthly.
//
// Label Jan–Des (di layar ≤479px CSS menampilkan huruf awal (`.mi`) supaya 12 label
// tidak saling menempel, terutama pada Teks Besar), angka di atas batang, bulan berjalan bertanda emas HANYA
// bila `cur` ≥ 0 (pemanggil memberi -1 bila tahun yang dilihat ≠ tahun
// sekarang — lib/overview.currentMonthIndex). Entri yang tanggalnya tak
// terbaca / di luar tahun TA dilaporkan di bawah grafik (K3, B21).
// ─────────────────────────────────────────────

import { MONTH_LABELS, type OverviewMonthly } from '@/lib/overview'

interface MonthlyBarChartProps {
  title:    string
  subtitle: string
  counts:   Pick<OverviewMonthly, 'months' | 'unreadable' | 'otherYear'>
  year:     string
  /** Indeks bulan berjalan (0–11) atau -1. */
  cur:      number
}

export function MonthlyBarChart({ title, subtitle, counts, year, cur }: MonthlyBarChartProps) {
  const { months, unreadable, otherYear } = counts
  const mx  = Math.max(1, ...months)
  const sum = months.reduce((a, b) => a + b, 0)
  const summary = MONTH_LABELS.map((m, i) => `${m} ${months[i]}`).join(', ')

  return (
    <>
      <div className="rg-ch2">
        <div>
          <small>{title}</small>
          <p>{subtitle}</p>
        </div>
        <span className="rg-cc">{sum} entri</span>
      </div>
      <div className="rg-chart" role="img" aria-label={`Grafik ${title.toLowerCase()}, tahun ${year}: ${summary}`}>
        <div className="rg-gl" aria-hidden="true"><i /><i /><i /></div>
        <div className="rg-bars" aria-hidden="true">
          {months.map((n, i) => (
            <div key={i} className={`rg-bar${i === cur ? ' cur' : ''}`} title={`${MONTH_LABELS[i]} ${year}: ${n} entri`}>
              <b>{n || ''}</b>
              <i
                className={n ? '' : 'z'}
                style={{ height: n ? Math.max(10, Math.round((n / mx) * 88)) : 0, animationDelay: `${i * 40}ms` }}
              />
              <small>
                <span className="mf">{MONTH_LABELS[i]}</span>
                <span className="mi" aria-hidden="true">{MONTH_LABELS[i].charAt(0)}</span>
              </small>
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
    </>
  )
}
