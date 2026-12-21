# Registra Desa

*(sebelumnya bernama BuRegDes Next)*

Buku Register Administrasi Desa — Progressive Web App untuk perangkat
desa mencatat dan mengelola 6 buku administrasi resmi (Buku A):

| Kode | Nama Buku |
|---|---|
| A.1 | Buku Peraturan Desa |
| A.2 | Buku Peraturan Kepala Desa |
| A.3 | Buku Peraturan Bersama Kepala Desa |
| A.4 | Buku Keputusan Kepala Desa |
| A.5 | Buku Agenda Surat Masuk |
| A.6 | Buku Agenda Surat Keluar |

Dibangun dengan Next.js (App Router) + Firebase Realtime Database,
dipakai bersama oleh beberapa desa dengan project Firebase terpisah
masing-masing.

## Teknologi

- **Next.js 16** (App Router, Turbopack) — lihat versi persis di `package.json`
- **React 19**
- **Firebase Realtime Database** — penyimpanan data & autentikasi
- **Tailwind CSS 4**
- **TypeScript** (strict — `ignoreBuildErrors: false`)
- **Vitest** — unit test untuk fungsi murni (`lib/`) dan komponen kunci

## Menjalankan secara lokal

```bash
npm install
cp .env.example .env.local   # isi dengan kredensial Firebase project Anda
npm run dev
```

Buka [http://localhost:3000](http://localhost:3000).

## Perintah yang tersedia

```bash
npm run dev         # development server
npm run build       # build production
npm run start       # jalankan hasil build production
npm run lint        # ESLint
npm run test        # jalankan semua unit test sekali
npx tsc --noEmit    # cek tipe (juga dijalankan di CI)
npm run test:watch  # unit test mode watch
```

## Struktur proyek

```
app/              — routes (App Router): /, /login, /app, /app/settings
components/
  layout/         — Header, Sidebar, BottomNav (tidak dipakai — lihat catatan di file)
  ui/             — modal, drawer, toast, dan komponen UI lain
constants/        — definisi buku (books.ts), rute (routes.ts), z-index (z-index.ts)
contexts/         — AppContext (state global: buku aktif, tahun aktif, toast, pencarian)
hooks/            — logic per fitur (auth, data buku, history, lock, presence, dst.)
lib/              — utility murni (firebase, session, export, backup/restore, html, logger)
types/            — definisi TypeScript bersama
public/           — asset statis, manifest PWA, service worker
```

## Alur kerja deployment

Proyek ini di-deploy otomatis oleh Vercel setiap kali ada push ke
branch `main` di GitHub — tidak ada langkah build/deploy manual dari
command line.

## Menambah desa baru

Setiap desa memakai project Firebase terpisah (RTDB + Auth). Untuk
menambah desa baru: buat project Firebase baru, isi env var sesuai
`.env.example`, buat deployment Vercel terpisah yang terhubung ke
env var tersebut. Langkah lengkap + daftar periksa konsol Firebase:
[`docs/ONBOARDING-DESA.md`](docs/ONBOARDING-DESA.md).

## Catatan keamanan & desain yang disengaja

Beberapa keputusan berikut terlihat seperti kelonggaran keamanan
tapi memang disengaja untuk konteks pemakaian aplikasi ini (dikelola
oleh sejumlah kecil staf desa di perangkat yang sudah dikenal):

- **Auto-login & prefill password** — password disimpan terenkripsi
  (AES-GCM, kunci non-extractable per-device) di `localStorage` untuk
  auto-login. Ini bukan penyimpanan plaintext, tapi tetap didesain
  untuk kenyamanan di perangkat tepercaya, bukan keamanan multi-user
  publik. Lihat `lib/session.ts`.
- **Logout tidak menghapus session** — supaya tombol "Lanjutkan"
  tetap bisa dipakai di perangkat yang sama. Lihat `clearSession()`
  di `lib/session.ts`.
- **Master password sengaja sederhana** — hanya untuk membatasi menu
  verifikasi A.1–A.4 ke Sekdes, bukan proteksi terhadap penyerang.
- **PIN kunci baris sengaja pakai hash sederhana** (`simpleHash` di
  `hooks/useLock.ts`), bukan kriptografi kuat — supaya mudah diingat
  staf. Ini kunci pengaman ringan untuk mencegah salah-ubah tak
  sengaja, bukan proteksi terhadap penyerang serius.
- **Rules RTDB** (`database.rules.json`) = whitelist UID dan identik dengan
  yang aktif di Firebase Console; sengaja tidak diubah. Akibatnya halaman
  login (belum terautentikasi) tidak bisa membaca nama desa dari RTDB —
  nama desa di login berasal dari cache lokal perangkat atau env
  `NEXT_PUBLIC_DESA_NAMA/KECAMATAN/KABUPATEN` (opsional, lihat `.env.example`).
- **CSP**: CSP minimal ditegakkan; CSP penuh dikirim sebagai
  `Content-Security-Policy-Report-Only` (pantau Console browser, lalu
  promosikan ke enforce bila bersih). Lihat `next.config.ts`.

## Versi & Riwayat Perubahan

`package.json` → `"version"` adalah **satu-satunya sumber kebenaran**
untuk versi aplikasi. Versi ini otomatis tersuntik ke UI (halaman
login, Sidebar, halaman Pengaturan) lewat `next.config.ts` →
`NEXT_PUBLIC_APP_VERSION` → `hooks/useSettings.ts` saat `next build`
dijalankan. **Jangan** hardcode angka versi di file lain manapun —
untuk menaikkan versi, cukup ubah `package.json` lalu build/deploy
ulang.

Skema mengikuti [Semantic Versioning](https://semver.org/lang/id/)
(`MAJOR.MINOR.PATCH`):

- **MAJOR** — perubahan breaking: struktur data RTDB berubah (bukan
  aditif), field lama dihapus/berganti makna, atau butuh migrasi data
  manual.
- **MINOR** — fitur baru yang aditif, tidak breaking.
- **PATCH** — perbaikan bug tanpa fitur baru.

### v2.1.0 — 2026-12 — Registra Desa + perbaikan audit (penggabungan)

Desain, nama, logo, favicon, dan ikon **Registra Desa** diterapkan di atas basis kode
yang sudah diperbaiki (audit 2026-12). Data, path RTDB, aturan Firebase, dan skema
login/PIN **tidak berubah**.

- **Kunci baris berbasis `rowUid`** (bukan posisi): menghapus/menambah baris tidak lagi
  menggeser kunci. Pergeseran kunci v2.0.1 (`lockShift`) digantikan penyelesaian di akar.
- **Riwayat audit baru**: tambah, ubah, hapus, dan pulihkan tercatat; baris yang dihapus
  bisa dipulihkan dari Riwayat ("Pulihkan sebagai baris baru"); Beranda ikut menampilkannya.
- **Sub-nomor** (200a, 200b, …) lewat tombol "Sub-nomor" di bawah tabel/kartu.
- **Kunci Semua Baris** di Pengaturan → Keamanan (sekali klik untuk satu tahun).
- **Kolom No** cukup lebar untuk "200" / "200a" di HP.
- **Restore**: wajib tahun yang sama, backup pengaman otomatis, satu penulisan atomik,
  kunci baris ikut dipulihkan (kunci posisi lama diterjemahkan ke `rowUid`).
- Pustaka `xlsx` diganti `write-excel-file`; font di-host sendiri; CSP & header keamanan;
  service worker `registra-v22`.

### v2.0.1 — 2026-11-08 — Penyelarasan & perbaikan lanjutan

Rilis PATCH di atas 2.0.0: menuntaskan sisa Fase 7. **Tanpa perubahan data**
(path RTDB, format backup, kunci localStorage, dependensi tetap).

- **Kunci baris ikut bergeser saat baris dihapus** (bug warisan v1.x) —
  kunci `A1__4` tidak lagi "menempel" ke baris tetangga setelah sebuah baris
  di atasnya dihapus. Kunci baris yang dihapus ikut hilang; kunci buku lain
  tidak tersentuh. Bila penyesuaian gagal, baris tetap terhapus dan muncul
  peringatan "periksa kunci baris".
- **"+ Tambah baris" nonaktif saat buku A.1–A.4 terkunci** (dengan petunjuk
  "Buka kunci untuk menambah baris"), konsisten dengan sel, panel, dan aksi
  baris yang sudah terkunci. A.5/A.6 tidak terpengaruh.
- **Tampilan:** ubin buku di Beranda mengisi lebar (4 kolom di layar lebar, 3
  di tablet, 2 di HP); ikon Excel/PDF/Backup di Export seragam indigo (hanya
  Restore amber); pratinjau kertas Cetak kini memuat teks nyata (judul buku,
  header kolom, 3 baris pertama; judul panjang dibungkus maks. 2 baris);
  lapisan gelap modal, catatan di Pengaturan, dan jumlah avatar presence di
  HP (3) disamakan dengan prototype.
- **Upgrade Next.js 16.3.0 → 16.4.5** (`eslint-config-next` ikut). Menutup
  semua advisory keamanan `next` (13, di antaranya 5 critical — mis. RCE pada
  Image Optimization) dan `sharp` (2 high) yang dilaporkan `npm audit`.
  Tanpa perubahan kode aplikasi; React tidak
  diubah. Hanya `package.json` dan `package-lock.json` yang berubah untuk ini.

Detail, hasil verifikasi, daftar uji pemilik, dan checklist deploy ada di
`CHANGELOG.md`.

### v2.0.0 — 2026-11-05 — Registra Desa: redesain UI/UX + rebrand

Aplikasi berganti nama menjadi **Registra Desa** dengan antarmuka baru:
tema Gelap/Terang/Otomatis, Sidebar kartu desa + kisi buku, halaman
Beranda (ringkasan, grafik bulanan semua buku, aktivitas terbaru),
halaman buku dengan tabel beku/kartu/cari + filter/panel detail, modal
Kunci (keypad PIN)/Export/Cetak/Riwayat, Pengaturan 4 tab, dan ukuran teks
Normal/Besar. **Tidak ada perubahan data:** path RTDB, format backup, dan
kunci localStorage tetap — backup lama (`source: "BuRegDes Next"`) tetap
bisa dipulihkan, dan Restore kini ikut memulihkan kunci baris. Angka MAJOR (2.0.0) mengikuti pergantian merek dan
redesain total antarmuka, bukan migrasi data. Detail per fase, daftar
uji pemilik, dan checklist deploy ada di `CHANGELOG.md`.

### v1.2.1 — 2026-08-11 — Verifikasi 8-tahap menyeluruh + perbaikan temuan

Lihat [`CHANGELOG.md`](CHANGELOG.md). Sumber kebenaran versi = `package.json` →
`"version"` (disuntik ke UI lewat `next.config.ts` → `NEXT_PUBLIC_APP_VERSION`; jangan
hardcode di tempat lain). Skema Semantic Versioning: MAJOR = perubahan struktur data
yang breaking, MINOR = fitur aditif, PATCH = perbaikan bug.
