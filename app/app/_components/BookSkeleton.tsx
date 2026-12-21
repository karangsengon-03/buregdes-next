'use client'
// ─────────────────────────────────────────────
// Registra Desa — app/app/_components/BookSkeleton.tsx (Fase 7, B27)
// Kerangka "memuat" untuk kartu ringkasan + grafik dan bar cari/filter di
// halaman buku. Sebelumnya keduanya DISEMBUNYIKAN sampai data siap sehingga
// daftar di bawahnya melompat turun saat data tiba.
//
// Tinggi/lebar sama dengan versi asli BY CONSTRUCTION: memakai kelas yang
// sama (.rg-cd/.rg-bar2/.rg-srch/.rg-chip/.rg-chart) dengan teks yang sama
// tetapi transparan di atas blok kelabu (`.rg-skt`) — bukan angka tebakan.
// Seluruhnya aria-hidden, tanpa kontrol (tak bisa difokus/diklik).
// Kelas pembungkus `.rg-sgs` (bukan `.rg-sg`) supaya tak tertukar dengan
// kartu ringkasan sungguhan (tes: `.rg-sg` TIDAK ada saat memuat).
// ─────────────────────────────────────────────

import { useMemo } from 'react'
import type { BookColumn } from '@/types'
import { pickPrimaryDateColumn } from '@/lib/overview'

export function BookStatsSkeleton({ cols, year }: { cols: BookColumn[]; year: string }) {
  const dateCol = useMemo(() => pickPrimaryDateColumn(cols), [cols])
  const hasChart = dateCol !== undefined
  return (
    <div className={`rg-sgs${hasChart ? '' : ' nochart'}`} aria-hidden="true" data-testid="book-stats-skeleton">
      <div className="rg-cd">
        <small className="rg-skt">Total entri</small>
        <b className="n rg-skt">00</b>
        <p className="rg-skt">baris data</p>
      </div>
      <div className="rg-cd">
        <small className="rg-skt">Terkunci</small>
        <b className="n rg-skt">00</b>
        <p className="rg-skt">baris dilindungi</p>
      </div>
      {hasChart && (
        <div className="rg-cd rg-cht">
          <div className="rg-ch2">
            <div>
              <small className="rg-skt">Jumlah entri per bulan</small>
              {/* teks + chip sama dengan MonthChart asli → pembungkusan baris (dan tinggi kartu) identik di semua lebar */}
              <p className="rg-skt">Tahun {year} · dari kolom {dateCol?.l}</p>
            </div>
            <span className="rg-cc rg-skt">00 entri</span>
          </div>
          <div className="rg-chart">
            <div className="rg-bars"><div className="rg-skt rg-skb" /></div>
          </div>
        </div>
      )}
    </div>
  )
}

export function BookToolbarSkeleton() {
  return (
    <div className="rg-bar2" aria-hidden="true" data-testid="book-toolbar-skeleton">
      <div className="rg-srch">
        <span className="rg-skt rg-sks">Cari di buku ini…</span>
      </div>
      <div className="rg-fc">
        <span className="rg-chip rg-skt">Semua</span>
        <span className="rg-chip rg-skt">Terkunci</span>
      </div>
    </div>
  )
}
