import { AuthProvider } from '@/hooks/useAuth'
import type { Metadata, Viewport } from 'next'
import './globals.css'
// Font di-host sendiri lewat @fontsource (tidak ada permintaan ke Google Fonts
// saat runtime → privasi pengguna, bisa di-cache Service Worker, CSP lebih ketat).
import '@fontsource/plus-jakarta-sans/latin-400.css'
import '@fontsource/plus-jakarta-sans/latin-500.css'
import '@fontsource/plus-jakarta-sans/latin-600.css'
import '@fontsource/plus-jakarta-sans/latin-700.css'
import '@fontsource/plus-jakarta-sans/latin-800.css'
import '@fontsource/jetbrains-mono/latin-400.css'
import '@fontsource/jetbrains-mono/latin-500.css'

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
      <body suppressHydrationWarning>
        <script
          dangerouslySetInnerHTML={{
            __html: [
              "(function(){try{var t=localStorage.getItem('brTheme')||'dark';document.documentElement.setAttribute('data-theme',t);}catch(e){}})();",
              "if('serviceWorker' in navigator){window.addEventListener('load',function(){navigator.serviceWorker.register('/sw.js').catch(function(){});});}"
            ].join('')
          }}
        />
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  )
}
