import type { NextConfig } from 'next'
import packageJson from './package.json'

// package.json.version adalah SATU-SATUNYA sumber kebenaran untuk versi
// aplikasi. Nilainya dibaca di sini (next.config.ts jalan di Node.js saat
// build, jadi import langsung dari package.json aman) dan disuntikkan
// sebagai env var NEXT_PUBLIC_* supaya bisa dibaca di client component
// (hooks/useSettings.ts).
//
// Konsekuensi: versi yang tampil di UI "dibekukan" ke bundle saat
// `next build` dijalankan. Untuk menaikkan versi: ubah "version" di
// package.json, lalu build/deploy ulang — TIDAK perlu ubah file lain.

// ── Security headers ─────────────────────────────────────────────
// Dua lapis, sengaja:
//  1. Header "pasti aman" langsung DITEGAKKAN (tidak mungkin memecahkan fitur):
//     nosniff, Referrer-Policy, Permissions-Policy, dan CSP minimal yang hanya
//     berisi frame-ancestors/base-uri/object-src/form-action.
//  2. CSP penuh dikirim sebagai Content-Security-Policy-Report-Only: tidak
//     memblokir apa pun, tapi browser mencatat pelanggaran di Console.
//     Setelah beberapa hari dipakai normal tanpa pelanggaran, pindahkan isinya
//     ke header penegak (ganti nama header di bawah).
//
// script-src memuat 'unsafe-inline' karena Next.js menyuntikkan skrip inline
// untuk hidrasi dan layout.tsx punya skrip tema/SW inline.
const FIREBASE_CONNECT = [
  'https://*.firebaseio.com',
  'wss://*.firebaseio.com',
  'https://*.firebasedatabase.app',
  'wss://*.firebasedatabase.app',
  'https://*.googleapis.com',
].join(' ')

const csp = {
  enforced: [
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "object-src 'none'",
    "form-action 'self'",
  ].join('; '),
  reportOnly: [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline'",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self' data:",
    `connect-src 'self' ${FIREBASE_CONNECT}`,
    "worker-src 'self'",
    "manifest-src 'self'",
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "object-src 'none'",
    "form-action 'self'",
  ].join('; '),
}

const securityHeaders = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=(), usb=()' },
  { key: 'Content-Security-Policy', value: csp.enforced },
  { key: 'Content-Security-Policy-Report-Only', value: csp.reportOnly },
]

const nextConfig: NextConfig = {
  typescript: {
    ignoreBuildErrors: false,
  },
  // Satu-satunya <Image> di app adalah ikon lokal statis (192px). Mematikan
  // optimizer menghapus endpoint /_next/image (dan seluruh kelas advisory
  // Image Optimization) tanpa efek visual.
  images: {
    unoptimized: true,
  },
  env: {
    NEXT_PUBLIC_APP_VERSION: packageJson.version,
  },
  async headers() {
    return [
      { source: '/(.*)', headers: securityHeaders },
      // Service Worker tidak boleh di-cache lama oleh browser/CDN agar
      // pembaruan SW cepat sampai ke perangkat.
      {
        source: '/sw.js',
        headers: [
          { key: 'Cache-Control', value: 'no-cache, no-store, must-revalidate' },
          { key: 'Service-Worker-Allowed', value: '/' },
        ],
      },
    ]
  },
}

export default nextConfig
