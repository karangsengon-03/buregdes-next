import type { Metadata, Viewport } from 'next'
import './globals.css'
import { AuthProvider } from '@/hooks/useAuth'
// Font di-host sendiri lewat @fontsource (tidak ada permintaan ke Google Fonts
// saat runtime → privasi pengguna, bisa di-cache Service Worker, CSP lebih ketat).
import '@fontsource/plus-jakarta-sans/latin-400.css'
import '@fontsource/plus-jakarta-sans/latin-500.css'
import '@fontsource/plus-jakarta-sans/latin-600.css'
import '@fontsource/plus-jakarta-sans/latin-700.css'
import '@fontsource/plus-jakarta-sans/latin-800.css'
import '@fontsource/jetbrains-mono/latin-400.css'
import '@fontsource/jetbrains-mono/latin-500.css'
import '@fontsource/jetbrains-mono/latin-600.css'
import '@fontsource/jetbrains-mono/latin-700.css'
import '@fontsource/bricolage-grotesque/latin-600.css'
import '@fontsource/bricolage-grotesque/latin-800.css'
import { THEME_INIT_SCRIPT } from '@/lib/theme'
import { ThemeColorSync } from '@/components/layout/ThemeColorSync'

export const metadata: Metadata = {
  title: 'Registra Desa — Buku Register Administrasi Desa',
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
  // Redesain Fase 2: set ikon Registra Desa (berkas di public/, lihat
  // manifest.json untuk ikon PWA). Satu bentuk logo yang sama di semua
  // ukuran. app/favicon.ico dan public/favicon.ico sengaja identik.
  icons: {
    icon: [
      { url: '/favicon.svg', type: 'image/svg+xml' },
      { url: '/favicon-32x32.png', sizes: '32x32', type: 'image/png' },
      { url: '/favicon-16x16.png', sizes: '16x16', type: 'image/png' },
    ],
    shortcut: '/favicon.ico',
    apple: [{ url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
  },
  // statusBarStyle 'black' (keputusan pemilik proyek, Fase 2): bar status
  // opak dan konten mulai DI BAWAH bar — jam selalu terbaca di Terang/Gelap/
  // Otomatis, dan menyatu dengan latar gelap bawaan (#080A16). Sebelumnya
  // 'black-translucent' menaruh konten di bawah bar tanpa inset atas.
  // iOS membaca nilai ini saat PWA dipasang: pasang ulang + uji di iPhone.
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black',
    title: 'Registra',
  },
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  // Redesain Fase 2: satu nilai statis = latar gelap bawaan (K6). Sengaja
  // BUKAN pasangan media prefers-color-scheme — itu mengikuti OS, bukan tema
  // aplikasi, sehingga perangkat OS-terang tanpa brTheme akan dapat bar
  // terang di atas aplikasi gelap. Sinkron dinamis ke tema terpilih: Fase 3.
  themeColor: '#080A16',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" data-theme="dark" suppressHydrationWarning>
      <head>
        {/* Redesain Fase 1: skrip tema 3-mode (Terang/Gelap/Otomatis) di
            <head> supaya berjalan sebelum render pertama (tanpa kedip).
            Isinya dari lib/theme.ts (THEME_INIT_SCRIPT, diuji di
            lib/theme.test.ts). `brTheme` lama (dark/light) tetap dihormati;
            tanpa nilai tersimpan = Gelap. */}
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body suppressHydrationWarning>
        <script
          dangerouslySetInnerHTML={{
            __html: [
              "if('serviceWorker' in navigator){window.addEventListener('load',function(){navigator.serviceWorker.register('/sw.js').catch(function(){});});}"
            ].join('')
          }}
        />
        {/* Fase 7 (B1): samakan SEMUA meta theme-color dengan tema tersimpan setelah hidrasi. */}
        <ThemeColorSync />
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  )
}
