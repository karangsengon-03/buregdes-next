import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import path from 'path'
// Fase audit 2026-08: setup Vitest dasar — sebelumnya dicatat sebagai
// sudah selesai di riwayat proyek, tapi tidak ada di source aktual.
// Konfigurasi ini sengaja minimal (jsdom untuk komponen React, alias
// @/ disamakan dengan tsconfig.json) supaya sesi berikutnya bisa
// langsung menambah test tanpa setup ulang.
//
// `env` di bawah HANYA berlaku untuk proses test, tidak menyentuh
// .env.local atau env vars produksi/Vercel sama sekali — dibutuhkan
// karena lib/firebase.ts memanggil getDatabase(app) di level modul
// (langsung saat file di-import), jadi modul apa pun yang mengimpor
// lib/firebase.ts (langsung atau transitif) akan gagal di-import saat
// test kalau env var ini kosong — nilainya dummy, tidak pernah benar-
// benar menghubungi Firebase karena test tidak memanggil fungsi yang
// menyentuh db/database/auth secara nyata.
export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./vitest.setup.ts'],
    env: {
      NEXT_PUBLIC_FIREBASE_API_KEY: 'test-dummy-key',
      NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN: 'test-dummy.firebaseapp.com',
      NEXT_PUBLIC_FIREBASE_DATABASE_URL: 'https://test-dummy-default-rtdb.firebaseio.com',
      NEXT_PUBLIC_FIREBASE_PROJECT_ID: 'test-dummy-project',
      NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET: 'test-dummy.appspot.com',
      NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID: '000000000000',
      NEXT_PUBLIC_FIREBASE_APP_ID: '1:000000000000:web:0000000000000000000000',
    },
  },
  resolve: {
    alias: {
      // import.meta.dirname (bukan __dirname) — .mts adalah ESM murni,
      // __dirname adalah global CommonJS dan memicu warning Vite
      // "configLoader: native" karena tidak didukung di mode itu.
      '@': path.resolve(import.meta.dirname, '.'),
    },
  },
})
