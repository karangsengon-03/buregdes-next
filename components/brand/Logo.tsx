// ─────────────────────────────────────────────
// Registra Desa — components/brand/Logo.tsx (BARU, Fase 3 — K12)
// Dua ekspor:
//  - Logo     : SVG inline, geometri IDENTIK public/icons/logo.svg (satu
//               bentuk logo di semua ukuran) TANPA blok <metadata> C2PA.
//  - Wordmark : "Registra" (bobot 800) + "Desa" (bobot 600, warna aksen),
//               acuan prototype `.nb b span` / `.lb h1 span`.
//
// Id gradien dibuat dengan useId supaya tidak bentrok saat Logo dirender
// lebih dari sekali di satu halaman (sidebar + login, dsb.).
// Komponen murni tampilan — boleh dipakai di Server/Client Component.
// ─────────────────────────────────────────────

import { useId } from 'react'
import type { CSSProperties } from 'react'

interface LogoProps {
  /** Sisi (px). Bawaan 40. */
  size?: number
  /** Cincin putih tipis — dipakai di atas latar gradien (panel merek login). */
  ring?: boolean
  /** Dekoratif: sembunyikan dari pembaca layar (bila teks "Registra Desa" sudah ada di sebelahnya). */
  decorative?: boolean
  className?: string
  style?: CSSProperties
}

export function Logo({ size = 40, ring = false, decorative = false, className, style }: LogoProps) {
  // useId menghasilkan karakter yang tidak aman untuk url(#id) di sebagian peramban.
  const gid = `rg-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`
  return (
    <span
      className={className}
      style={{
        display: 'block',
        flexShrink: 0,
        lineHeight: 0,
        width: size,
        height: size,
        borderRadius: ring ? '30%' : undefined,
        boxShadow: ring ? '0 0 0 2px rgba(255,255,255,0.45)' : undefined,
        filter: 'drop-shadow(0 8px 14px rgba(91,63,234,0.4))',
        ...style,
      }}
    >
      <svg
        viewBox="0 0 76 76"
        width={size}
        height={size}
        style={{ display: 'block' }}
        {...(decorative ? { 'aria-hidden': true } : { role: 'img', 'aria-label': 'Registra Desa' })}
      >
        <defs>
          <linearGradient id={gid} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#3B32D6" />
            <stop offset=".48" stopColor="#5B3FEA" />
            <stop offset="1" stopColor="#9B4DF2" />
          </linearGradient>
        </defs>
        <rect width="76" height="76" rx="18" fill={`url(#${gid})`} />
        <rect x="11" y="5" width="5" height="66" fill="#E0A32A" />
        <path
          d="M28 30.5V60M28 34.5H40a7.5 7.5 0 0 1 0 15H28"
          fill="none"
          stroke="#fff"
          strokeWidth="8"
          strokeLinejoin="round"
        />
        <path d="M39 50.5L49 60.5" fill="none" stroke="#E0A32A" strokeWidth="8" strokeLinecap="round" />
        <path
          d="M22 25L38 13L54 25"
          fill="none"
          stroke="#E0A32A"
          strokeWidth="6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  )
}

interface WordmarkProps {
  /** true = di atas latar gradien: "Desa" putih agak pudar, bukan warna aksen. */
  onBrand?: boolean
  className?: string
  style?: CSSProperties
}

export function Wordmark({ onBrand = false, className, style }: WordmarkProps) {
  return (
    <span className={className} style={{ fontFamily: 'var(--font-display)', letterSpacing: '-0.01em', ...style }}>
      <span style={{ fontWeight: 800 }}>Registra</span>{' '}
      <span style={{ fontWeight: 600, ...(onBrand ? { opacity: 0.8 } : { color: 'var(--accent)' }) }}>Desa</span>
    </span>
  )
}
