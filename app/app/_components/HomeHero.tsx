'use client'
// ─────────────────────────────────────────────
// Registra Desa — app/app/_components/HomeHero.tsx (BARU, Fase 6)
// Kepala Beranda (prototype `.hero`): tanggal, sapaan sesuai jam, nama
// pengguna, "{Desa X} · Tahun Anggaran {TA}". TANPA tombol aksi cepat (G3).
// Murni tampilan; teks sapaan/tanggal dihitung pemanggil (lib/overview).
// ─────────────────────────────────────────────

import { CalendarDays } from 'lucide-react'

interface HomeHeroProps {
  greeting:  string
  dateLabel: string
  userName:  string
  /** "Desa Sukamaju" atau '' bila Info Desa belum diisi (dilewati). */
  namaDesa:  string
  year:      string
}

export function HomeHero({ greeting, dateLabel, userName, namaDesa, year }: HomeHeroProps) {
  return (
    <section className="rg-hero" aria-label="Sapaan">
      <span className="rg-hdt">
        <CalendarDays size={14} aria-hidden="true" />
        {dateLabel}
      </span>
      <p>{greeting},</p>
      <h1>{userName}</h1>
      <p className="rg-hsub">
        {namaDesa ? `${namaDesa} · ` : ''}Tahun Anggaran {year}
      </p>
    </section>
  )
}
