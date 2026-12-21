'use client'
// ─────────────────────────────────────────────
// Registra Desa — app/app/_components/EnterFx.tsx (Fase 4)
// Pembungkus animasi MASUK. Dipasang dengan `key` yang hanya berubah saat
// pindah buku / tahun / tampilan / filter — jadi hanya saat itulah subtree
// dibuat ulang dan animasinya berjalan. Tambah/hapus/edit/kunci baris,
// ganti tema, dan mengetik di pencarian TIDAK mengubah key → tidak ada
// animasi ulang ("berkedip").
//
// Kelas `.rg-fx` (animasi masuk anak-anaknya) dilepas begitu animasi
// penanda umur `rg-life` (±1 dtk) selesai, sehingga baris yang muncul
// belakangan (mis. pencarian dikosongkan) tidak ikut beranimasi.
// Hormati prefers-reduced-motion lewat aturan global di globals.css.
// ─────────────────────────────────────────────

import { useState, type ReactNode } from 'react'

export function EnterFx({ children, fill = false }: { children: ReactNode; fill?: boolean }) {
  const [entering, setEntering] = useState(true)
  return (
    <div
      className={`rg-fxw${fill ? ' fill' : ''}${entering ? ' rg-fx' : ''}`}
      onAnimationEnd={e => {
        if (e.target === e.currentTarget && e.animationName === 'rg-life') setEntering(false)
      }}
    >
      {children}
    </div>
  )
}
