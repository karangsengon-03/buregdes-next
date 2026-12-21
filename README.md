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
- **Vitest** — unit test untuk fungsi murni (`lib/`)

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
env var tersebut. Detail lebih lanjut ada di riwayat percakapan
remediasi proyek ini.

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
- **PIN kunci baris sengaja pakai hash sederhana** (`simpleHash` di
  `hooks/useLock.ts`), bukan kriptografi kuat — supaya mudah diingat
  staf. Ini kunci pengaman ringan untuk mencegah salah-ubah tak
  sengaja, bukan proteksi terhadap penyerang serius.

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

Audit verifikasi menyeluruh atas v1.2.0 mengikuti 8 tahap: typecheck,
ESLint, unit test, integration/API, Firebase emulator & rules, E2E,
security scan, production build/smoke test. Empat temuan ditindaklanjuti
setelah didiskusikan dan disetujui eksplisit.

**Keamanan (boleh eksperimental sesuai arahan — fitur cetak jarang dipakai)**

- **`jspdf` 2.5.2 → 4.2.1, `jspdf-autotable` 3.8.4 → 5.0.8** — menghilangkan
  1 CVE critical + 1 CVE high yang sebelumnya terverifikasi masuk bundle
  produksi (ReDoS, DoS, Path Traversal, PDF Injection via AcroForm, BMP
  DoS, XMP Injection, race condition di `addJS`). Satu-satunya perubahan
  kode: cara import `jspdf-autotable` (default export → named export,
  perubahan API resmi library) di `lib/exportPDF.ts` — cara pemanggilan
  `autoTable(doc, {...})` sendiri tidak berubah. Diverifikasi dengan
  generate PDF sungguhan (data uji termasuk karakter berbahaya
  `<script>`) dan divalidasi tiga tool independen (`pdfinfo`, `qpdf
  --check`, `pdftotext`) — struktur PDF valid, seluruh konten
  ter-render benar termasuk `didParseCell`/`didDrawPage` callback,
  tidak ada JavaScript tertanam di file hasil.

**Kebersihan kode (nol perubahan visual/fungsi, diverifikasi end-to-end)**

- 16 dari 17 ESLint warning diperbaiki: 6 unused-variable, 2
  `no-unused-expressions` (ternary→if/else, perilaku identik), 4
  `eslint-disable` usang di `lib/logger.ts` (rule `no-console`
  terkonfirmasi tidak aktif di config proyek), 1 `exhaustive-deps`
  (`rtdbPath` ditambahkan ke dependency array `useBookData.ts`, terbukti
  tidak mengubah kapan effect berjalan), dan 3 `no-img-element`
  (`<img>` → `next/image` di `Sidebar.tsx` dan `login/page.tsx`, dengan
  `width`/`height` diambil persis dari CSS/style asli — 36×36 dan
  80×80 — diverifikasi identik di level bundle produksi lewat
  `pdfinfo`-setara: inspeksi langsung JS bundle hasil build).
- 1 warning (`no-page-custom-font`) **sengaja belum diperbaiki** —
  migrasi ke `next/font/google` mengubah cara font di-load di seluruh
  aplikasi, di luar batas "aman tanpa diskusi eksplisit". Ditemukan
  juga `@fontsource/plus-jakarta-sans` ter-install tapi tidak pernah
  dipakai di kode manapun — dependency mati terpisah dari isu ini.
  Keduanya perlu didiskusikan sebelum dieksekusi.

**Infrastruktur**

- `database.rules.json` + `firebase.json` dibuat sesuai rules RTDB
  yang sudah aktif di Firebase Console (sebelumnya rules ada tapi
  tidak pernah ter-commit ke repo). Divalidasi: JSON valid, ekspresi
  `.read`/`.write` valid sebagai sintaks JS, `.read`/`.write` identik
  persis, 4 UID whitelist cocok tanpa typo, struktur `$path` wildcard
  dikonfirmasi cascading-compatible dengan seluruh pola akses RTDB
  kode lewat dokumentasi resmi Firebase.
- `.gitignore` dibuat (sebelumnya tidak ada sama sekali di repo) —
  mengecualikan `node_modules/`, `.next/`, `tsconfig.tsbuildinfo`,
  `.env*.local`, dan lainnya. `tsconfig.tsbuildinfo` yang sempat ikut
  ter-ZIP di v1.2.0 dihapus dari direktori kerja.

**Yang tidak bisa dilakukan (batasan struktural, dilaporkan apa adanya)**

- **Firebase Emulator** — tidak bisa dijalankan; unduhan JAR emulator
  (`storage.googleapis.com`) diblokir konfigurasi jaringan sandbox
  verifikasi (`host_not_allowed`), bukan kegagalan konfigurasi rules.
- **E2E/Playwright** — proyek belum punya test E2E ditulis; browser
  binary Playwright juga tidak bisa diinstall karena domain
  distribusinya (`playwright.azureedge.net`) diblokir jaringan sandbox
  yang sama. E2E sungguhan juga tetap butuh kredensial Firebase asli
  untuk alur login/CRUD.
- **Integration/API test** — tidak berlaku; arsitektur aplikasi murni
  client-side terhadap Firebase, tidak ada API routes atau Server
  Actions untuk diuji.

### v1.2.0 — 2026-08-09 — Refactoring komponen + penyatuan versi/dokumentasi

Memecah `app/app/page.tsx` (1069 → 372 baris) dan
`app/app/settings/page.tsx` (590 → 423 baris) menjadi 13 komponen
lebih kecil di `app/app/_components/`, murni reorganisasi kode tanpa
perubahan perilaku (diverifikasi identik lewat `tsc` + `eslint` +
`vitest` + `next build` di setiap langkah). Juga menyatukan versi
aplikasi ke satu sumber kebenaran dan menggabungkan `CHANGES.md` ke
`README.md`.

**Refactoring (tidak mengubah perilaku)**

- `app/app/page.tsx` dipecah jadi: `ActionBtn`, `SkeletonRow`,
  `SkeletonCard`, `HighlightedText`, `EditableCell`, `CardEditModal`,
  `EntryCard` (dipindah apa adanya), plus `SubHeader` dan `DataTable`
  (baru — sebelumnya JSX inline besar di render tree).
- `app/app/settings/page.tsx` dipecah jadi: `Section`, `FieldRow`,
  `YearButton`, `SettingsInfoRow`.
- `AppPage` dan `SettingsPage` tetap satu-satunya tempat yang
  memanggil hook Firebase (`useBookData`, `useHistory`, `useLock`,
  `useSearch`, dst) — komponen hasil ekstrak menerima data lewat
  props, mencegah listener Firebase terduplikasi.

**Perbaikan kecil (ditemukan selama refactoring, dikerjakan setelah didiskusikan)**

- **`SkeletonCard` disambungkan** — sebelumnya ditulis lengkap tapi
  tidak pernah dirender; loading state selalu menampilkan skeleton
  tabel meski user sedang di Card View. Sekarang skeleton mengikuti
  `viewMode` aktif, konsisten dengan tampilan data yang sebenarnya.
- **Logging `handleSaveDesa`** (`app/app/settings/page.tsx`) — catch
  block yang sebelumnya menelan error tanpa jejak sekarang mencatat
  ke `lib/logger.ts` sebelum menampilkan toast (pesan toast ke user
  tidak berubah).
- **Rename `InfoRow` → `SettingsInfoRow`** — komponen ini punya nama
  sama dengan komponen berbeda di `components/ui/ExportModal.tsx`
  (styling berbeda, dirancang untuk konteks berbeda). Murni rename
  penamaan internal untuk menghindari kebingungan ke depan; kedua
  komponen **tidak digabung**, styling/tampilan keduanya tidak
  berubah sama sekali.

### v1.1.0 — 2026-08-09 — Audit penuh + remediasi bug/error/crash + upgrade Next.js 16.3.0

Audit menyeluruh seluruh codebase (36 file TS/TSX + config + service
worker), diikuti perbaikan semua temuan yang disetujui, plus upgrade
Next.js 16.2.4 → 16.3.0. Dinilai MINOR (bukan PATCH murni) karena ada
penambahan aditif nyata di luar sekadar perbaikan bug — lihat
"Infrastruktur" di bawah.

**Keamanan & integritas data**

- **Password auto-login/prefill** — tetap dipertahankan sesuai
  kebutuhan (2 perangkat desa dikenal), tapi penyimpanan diubah dari
  Base64 (`btoa`, bisa dibalik siapa saja) menjadi AES-GCM via Web
  Crypto API dengan kunci non-extractable per-device di IndexedDB.
  `lib/session.ts`
- **Race condition Firebase** — `addRow`/`deleteRow` di
  `hooks/useBookData.ts` sekarang dibungkus `runTransaction()`,
  mencegah dua perangkat saling menimpa data saat menambah/menghapus
  baris hampir bersamaan.
- **Validasi restore JSON** — `lib/backupRestore.ts` sekarang
  memvalidasi skema (versi backup, id buku dikenal, struktur baris)
  sebelum menulis apa pun, dan UI (`ExportModal.tsx`) menampilkan
  preview + meminta konfirmasi eksplisit sebelum eksekusi — sebelumnya
  file langsung dieksekusi begitu dipilih.
- **XSS di fitur cetak** — nilai kolom tabel & info desa yang
  disisipkan ke HTML print (`PrintModal.tsx`) sekarang di-escape lewat
  `lib/html.ts` (`escapeHtml`), mencegah data yang mengandung tag HTML
  tereksekusi saat window print dibuka.
- **Riwayat edit** — baris data sekarang punya `rowUid` stabil (dibuat
  sekali, tidak berubah walau baris lain dihapus). History tetap
  disimpan per posisi baris (`ri`) sesuai kebutuhan, tapi sekarang
  membawa `rowUid` untuk verifikasi — kalau baris sudah bergeser
  posisi karena penghapusan baris lain, `HistoryDrawer` menampilkan
  penanda "posisi bergeser" alih-alih diam-diam menampilkan nomor
  baris yang mungkin salah.

**Bug fungsional**

- Side-effect `lock()` yang sebelumnya dipanggil langsung di JSX
  return (bisa terpanggil berulang tiap re-render) dipindah ke
  `useEffect` yang benar. `app/app/page.tsx`
- Nama desa di halaman login (`app/login/page.tsx`) dan copyright
  footer sekarang dibaca dari `useDesaInfo()`, bukan hardcode "Desa
  Karang Sengon".
- Metadata root (`app/layout.tsx`) digeneralisasi — sebelumnya
  hardcode nama desa spesifik di `<meta description>`.
- Badge hasil pencarian di Header sekarang menampilkan angka
  sebenarnya (disambungkan lewat `AppContext.setSearchCounts`),
  sebelumnya selalu "0/0".
- Toast sekarang berupa antrean (`AppContext.toastQueue`), bukan satu
  slot — notifikasi beruntun tidak lagi saling menimpa sebelum sempat
  terbaca.
- `usePresence.ts` — race condition saat `auth.currentUser` masih
  `null` di render pertama diperbaiki dengan `onAuthStateChanged`
  sebagai sumber kebenaran.
- `DateInputWithToggle` — beralih dari mode manual ke picker sekarang
  meminta konfirmasi kalau ada data yang akan hilang (sebelumnya
  langsung mengosongkan tanpa peringatan).
- Halaman Pengaturan — kontrol pilih tahun aktif (`YearButton`) yang
  sebelumnya didefinisikan tapi tidak pernah dirender, sekarang
  ditampilkan di section baru "Tahun Aktif".
- `useEffect` sinkronisasi info desa di halaman Pengaturan diperbaiki
  agar tetap sinkron kalau data berubah dari perangkat lain.
- Service worker — `public/offline.html` dibuat (auto-reload saat
  koneksi kembali) dan di-cache eksplisit saat `install`, mengatasi
  celah fallback yang sebelumnya bisa gagal total pada skenario
  cold-start offline.

**Dead code**

- Dihapus: `components/ui/AddRowModal.tsx`, `DesaInfoModal.tsx`,
  `SearchBar.tsx`, `PresenceBadge.tsx` — semua fiturnya sudah
  direimplementasi ulang di tempat lain (kebanyakan inline di
  `Header.tsx`/`page.tsx`) dan file lama tidak pernah dihapus.
- **Dipertahankan** (sesuai keputusan): `components/layout/BottomNav.tsx`
  — sengaja tidak dipakai (navigasi hanya lewat sidebar hamburger),
  file disimpan sebagai referensi dengan komentar status yang jelas.

**Infrastruktur yang sebelumnya tercatat selesai tapi tidak ada di kode**

- `lib/logger.ts` dibuat dan disambungkan menggantikan pemanggilan
  `console.*` langsung yang tersebar (dan menambah logging di banyak
  `catch` block yang sebelumnya menelan error tanpa jejak).
- Setup Vitest (`vitest.config.mts`, `vitest.setup.ts`) + 13 unit test
  untuk fungsi paling kritis dari perbaikan sesi ini
  (`lib/html.test.ts` untuk fix XSS, `lib/backupRestore.test.ts` untuk
  fix validasi skema).
- `constants/z-index.ts` (`Z`) — 19 lokasi numeric `zIndex` di seluruh
  komponen disambungkan ke konstanta bernama.
- `constants/routes.ts` (`ROUTES`) — 10 lokasi raw URL string
  (`router.push`, `redirect`, perbandingan `pathname`) disambungkan ke
  konstanta.
- Versi aplikasi disatukan ke `package.json` sebagai sumber kebenaran
  tunggal (lihat bagian "Versi & Riwayat Perubahan" di atas) —
  sebelumnya ada dua angka independen yang tidak sinkron
  (`package.json` di `0.1.0`, `APP_VERSION` hardcode di `1.0.0`).
- `README.md` ditulis ulang (sebelumnya masih default `create-next-app`,
  menyebut font "Geist" yang tidak dipakai proyek ini) dan digabung
  dengan `CHANGES.md` (dihapus) menjadi satu file riwayat.

**Upgrade**

- **Next.js 16.2.4 → 16.3.0** (`eslint-config-next` disesuaikan).
  React tidak perlu diubah (sudah 19.2.4, kompatibel dengan peer
  dependency Next.js 16.3.0).
  - Rilis 3 Agustus 2026, fokus performa dev/build (Turbopack) dan
    fitur baru "Instant Navigations" yang bersifat opt-in (flag
    `cacheComponents`/`partialPrefetching`) — tidak aktif otomatis,
    tidak berdampak ke aplikasi ini kecuali diaktifkan secara sadar.
  - Sembilan CVE yang dipatch Vercel 20 Juli 2026 (empat high, lima
    medium; tersedia sejak v16.2.11, otomatis ikut di v16.3.0) — dicek
    satu per satu terhadap arsitektur proyek ini (Server Actions,
    middleware, i18n config, `next/image`, `fetch()` server-side,
    `rewrites`/`redirects`). **Tidak satu pun berlaku langsung** karena
    aplikasi ini murni client-side terhadap Firebase tanpa memakai
    fitur-fitur server Next.js tersebut. Upgrade tetap dilakukan untuk
    kebersihan dependency dan perbaikan bug umum lainnya.

**Regresi yang ditemukan & diperbaiki di tengah proses**

- **`react-hooks/set-state-in-effect`** (13 lokasi) — aturan ESLint
  baru di React 19.2/Next 16 yang lebih ketat dari versi sebelumnya,
  menandai pola umum (init loading-state saat mount, reset state modal
  dibuka, baca DOM/localStorage) sebagai potensi masalah. Diperbaiki
  dengan pendekatan sesuai dokumentasi resmi React per kasus:
  `useSyncExternalStore` untuk sistem eksternal (atribut DOM tema,
  localStorage), `key`-based remount untuk modal per-item
  (`CardEditModal`), pola "adjust state during rendering" untuk reset
  berbasis prop (`LockModal`, `PrintModal`, `DateInputWithToggle`,
  Settings), dan `eslint-disable` eksplisit dengan justifikasi tertulis
  hanya untuk effect fetching-data yang genuinely legitimate.

**Item yang secara eksplisit dipertahankan (bukan bug)**

- Password tersimpan untuk auto-login — lihat "Keamanan" di atas
  (diperkuat, bukan dihapus).
- Logout tidak menghapus session (`clearSession()` tetap no-op) —
  supaya tombol "Lanjutkan" tetap berfungsi.
- `simpleHash` di `hooks/useLock.ts` untuk PIN/master password tetap
  sederhana secara sengaja.

**Tidak berubah / di luar cakupan versi ini**

- Refactoring `app/app/page.tsx` (masih ~1050 baris) dan
  `app/app/settings/page.tsx` menjadi komponen lebih kecil.
- `xlsx@0.18.5` — punya CVE ReDoS & prototype-pollution yang belum
  dipatch di npm, tapi diverifikasi hanya dipakai untuk menulis file
  (bukan membaca/parsing upload user), sehingga risiko eksploitasi
  aktif rendah. Belum diupgrade/diganti.
