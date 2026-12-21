'use client'
// ─────────────────────────────────────────────
// Registra Desa — app/app/_components/SettingsProfileCard.tsx (BARU, Fase 6)
// Kartu profil desa di kolom kiri Pengaturan (prototype `.pf`): inisial,
// nama desa, alamat (kecamatan · kabupaten / provinsi), chip TA / jumlah
// entri / jumlah buku. Memakai data Info Desa TERSIMPAN (bukan draft).
// ─────────────────────────────────────────────

import { formatNamaDesa, formatWilayah } from '@/lib/desaProfile'

interface SettingsProfileCardProps {
  desa:         string
  kecamatan:    string
  kabupaten:    string
  provinsi:     string
  year:         string
  /** null = belum dimuat → "–". */
  totalEntries: number | null
  bookCount:    number
}

export function SettingsProfileCard({
  desa, kecamatan, kabupaten, provinsi, year, totalEntries, bookCount,
}: SettingsProfileCardProps) {
  const nama    = formatNamaDesa(desa)
  const wilayah = formatWilayah({ desa, kecamatan, kabupaten })
  const initial = (desa.trim().replace(/^desa\s+/i, '')[0] ?? 'D').toUpperCase()

  return (
    <section className="rg-pf" aria-label="Profil desa">
      <span className="rg-av2" aria-hidden="true">{initial}</span>
      <div className="rg-pfx">
        <b>{nama || 'Info desa belum diisi'}</b>
        <p>
          {wilayah || 'Lengkapi di tab Profil Desa'}
          {provinsi ? <><br />{provinsi}</> : null}
        </p>
        <div className="rg-chs">
          <span className="rg-cc">TA {year}</span>
          <span className="rg-cc">{totalEntries ?? '–'} entri</span>
          <span className="rg-cc">{bookCount} buku</span>
        </div>
      </div>
    </section>
  )
}
