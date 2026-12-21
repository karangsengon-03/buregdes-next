// ─────────────────────────────────────────────
// BuRegDes Next — constants/routes.ts
// Konstanta path rute terpusat. Sebelumnya setiap komponen menulis
// string path literal sendiri-sendiri ('/login', '/app', dst) untuk
// navigasi (router.push/replace) maupun perbandingan pathname aktif
// — mudah salah ketik dan tidak ada satu tempat untuk melihat semua
// rute aplikasi kalau perlu diubah di kemudian hari.
// ─────────────────────────────────────────────

export const ROUTES = {
  HOME:     '/',
  LOGIN:    '/login',
  /** Halaman buku (tabel/kartu). Tetap bisa dibuka langsung. */
  APP:      '/app',
  /** Beranda (Fase 6): tujuan setelah login (J3). */
  BERANDA:  '/app/beranda',
  SETTINGS: '/app/settings',
} as const
