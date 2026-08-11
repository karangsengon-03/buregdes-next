import type { NextConfig } from 'next'
import packageJson from './package.json'

// package.json.version adalah SATU-SATUNYA sumber kebenaran untuk versi
// aplikasi. Nilainya dibaca di sini (next.config.ts jalan di Node.js saat
// build, jadi import langsung dari package.json aman) dan disuntikkan
// sebagai env var NEXT_PUBLIC_* supaya bisa dibaca di client component
// (hooks/useSettings.ts) — browser tidak bisa import package.json secara
// langsung dengan aman seperti Node.js bisa.
//
// Konsekuensi: versi yang tampil di UI "dibekukan" ke bundle saat
// `next build` dijalankan. Untuk menaikkan versi: ubah "version" di
// package.json, lalu build/deploy ulang — TIDAK perlu ubah file lain.
const nextConfig: NextConfig = {
  typescript: {
    ignoreBuildErrors: false,
  },
  env: {
    NEXT_PUBLIC_APP_VERSION: packageJson.version,
  },
}

export default nextConfig
