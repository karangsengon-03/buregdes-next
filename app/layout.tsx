import type { Metadata, Viewport } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'BuRegDes Next — Buku Register Administrasi Desa',
  // Fase audit 2026-08: sebelumnya hardcode "Desa Karang Sengon ·
  // Kecamatan Klabang · Kabupaten Bondowoso" — salah untuk deployment
  // di desa lain (app ini dikelola untuk beberapa desa). Metadata
  // Next.js dievaluasi saat build, sebelum ada akses ke data desa di
  // RTDB (yang hanya bisa dibaca di browser lewat Firebase Client
  // SDK) — jadi tidak bisa dibuat dinamis per-desa di sini seperti
  // komponen biasa. Solusinya: deskripsi digeneralisasi supaya tetap
  // akurat untuk semua desa yang memakai aplikasi ini.
  description: 'Aplikasi Buku Register Administrasi Desa untuk perangkat desa',
  manifest: '/manifest.json',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'BuRegDes Next',
  },
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#0A1628',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" data-theme="dark" suppressHydrationWarning>
      <head>
        {/* Verifikasi 2026-08: link stylesheet Google Fonts manual ini
            memicu ESLint no-page-custom-font (menyarankan next/font/google).
            SENGAJA TIDAK diubah di sesi ini — migrasi ke next/font/google
            mengubah cara font di-load di SELURUH aplikasi (risiko FOUC/
            layout-shift kalau salah konfigurasi subset/weight), di luar
            batas "aman tanpa diskusi eksplisit" untuk sesi verifikasi ini.
            Catatan tambahan: @fontsource/plus-jakarta-sans ADA di
            package.json tapi TIDAK PERNAH diimport di kode manapun —
            dependency mati, terpisah dari isu loading font ini. Keduanya
            perlu didiskusikan bersama sebelum dieksekusi. */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500&display=swap"
          rel="stylesheet"
        />
      </head>
      <body suppressHydrationWarning>
        <script
          dangerouslySetInnerHTML={{
            __html: [
              "(function(){try{var t=localStorage.getItem('brTheme')||'dark';document.documentElement.setAttribute('data-theme',t);}catch(e){}})();",
              "if('serviceWorker' in navigator){window.addEventListener('load',function(){navigator.serviceWorker.register('/sw.js').catch(function(){});});}"
            ].join('')
          }}
        />
        {children}
      </body>
    </html>
  )
}
