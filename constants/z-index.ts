// ─────────────────────────────────────────────
// BuRegDes Next — constants/z-index.ts
// Konstanta z-index terpusat. Sebelumnya setiap komponen menulis
// angka z-index literal sendiri-sendiri (zIndex: 40, zIndex: 50, dst)
// — sulit dilacak lapisan mana yang seharusnya di atas mana, dan
// gampang tabrakan tak sengaja saat menambah komponen baru.
//
// Hierarki (dari bawah ke atas):
//   LOCAL      — layering di dalam satu komponen kecil (avatar stack,
//                sticky table header) — tidak bersaing dengan overlay apa pun
//   STICKY     — elemen sticky dalam alur normal (header tabel)
//   TABLE_*    — lapisan DI DALAM kotak geser tabel buku (Fase 4): sel beku <
//                header < sudut header. Kotak geser memakai `isolation:isolate`
//                sehingga angka ini tidak pernah bersaing dengan overlay apa pun
//   HEADER     — header aplikasi itu sendiri
//   OVERLAY_BACKDROP — lapisan gelap di belakang sheet/drawer/dropdown
//   OVERLAY_PANEL    — sheet/drawer/dropdown itu sendiri (selalu 10 di atas backdrop pasangannya)
//   DRAWER_BACKDROP / DRAWER_PANEL — drawer yang tampil DI ATAS sheet lain (history drawer)
//   DIALOG     — dialog konfirmasi/modal blocking — selalu paling atas
//   TOAST       — notifikasi toast — di atas semua modal/dialog biasa,
//                 tapi di bawah dialog konfirmasi (user harus tetap bisa
//                 melihat & menjawab dialog konfirmasi meski ada toast)
// ─────────────────────────────────────────────

export const Z = {
  LOCAL_LOW:        0,
  LOCAL_MID:        3,
  STICKY:           3,
  TABLE_FROZEN:     4,
  TABLE_HEAD:       5,
  TABLE_CORNER:     8,
  HEADER:           30,
  OVERLAY_BACKDROP: 40,
  OVERLAY_PANEL:    50,
  DRAWER_BACKDROP:  60,
  DRAWER_PANEL:     61,
  TOAST:            999,
  DIALOG:           1000,
} as const
