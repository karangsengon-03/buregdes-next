# CHANGELOG — Registra Desa 2.1.0 (2026-12)

Penggabungan: desain/nama/logo **Registra Desa 2.0.1** + seluruh perbaikan audit BuRegDes Next v1.3.0–v1.4.0. **Tanpa perubahan data, path RTDB, atau aturan Firebase.**

## Ringkasan rilis 2.1.0

- **Tampilan Registra Desa** (tema Gelap/Terang/Otomatis, Beranda, Sidebar, tabel beku/kartu, modal baru, logo, favicon, ikon PWA) di atas kode yang sudah diperbaiki.
- **Kunci baris berdasar `rowUid`** (BUG-01 teratasi di akar). `lib/lockShift.ts` (pergeseran kunci v2.0.1) dihapus karena tidak lagi diperlukan; kunci lama berbasis posisi dimigrasikan otomatis sekali jalan.
- **Riwayat audit** (`audit/{tahun}/{buku}` + `auditRow/…`): aksi tambah/ubah/hapus/pulihkan, nilai lama → baru, pemulihan baris terhapus dari snapshot; riwayat lama (`history`) tetap terbaca (read-only, ditandai "riwayat lama"). Beranda memuat aktivitas dari kedua sumber.
- **Sub-nomor** (200a, 200b, …) — tombol "Sub-nomor (a, b, c)" di bar tambah; penomoran ulang sadar sub-nomor.
- **Kunci Semua Baris** (Pengaturan → Keamanan, per tahun aktif).
- **Kolom No** diperlebar (84px) agar "200"/"200a" terbaca di HP.
- **Edit sel transaksional** (verifikasi `rowUid`), tulis offline diberi tahu "belum terkirim", peringatan sebelum menutup tab.
- **Restore** wajib tahun sama, backup pengaman otomatis, satu `update()` atomik, memulihkan kunci baris (berbasis `rowUid`; kunci posisi lama diterjemahkan).
- **Keamanan/infra**: `xlsx` → `write-excel-file`, Next 16.5.3 / Firebase 12.19, CSP (Report-Only) + header, font self-hosted (`@fontsource`), error boundary, service worker `registra-v22` (offline.html hanya untuk navigasi; hanya respons 200 same-origin yang di-cache), CI/dependabot.
- **Tes**: tes Registra yang bergantung API lama (`lockShift`, kunci posisi, `logEdit`, bentuk riwayat lama) diganti dengan padanannya untuk model `rowUid`/audit; tes baru untuk sub-nomor, kunci semua, restore kunci, feed audit.
- **Susulan 2.1.0 (umpan balik pemilik)**: (1) *Kunci Semua Baris* melewati baris yang belum berisi (hanya No/rowUid); (2) "Total entri", angka entri di Header/Sidebar/Beranda, grafik bulanan, dan hitungan "Terkunci" hanya menghitung baris yang BERISI (mis. 210 baris ditambahkan, 200 terisi → 200 entri) lewat `isRowFilled` di `lib/rows.ts`; (3) halaman buku dirapatkan (tepi, kartu ringkasan, tinggi baris 58→46px, padding sel, judul HP) agar tabel/isian lebih lebar dan lebih banyak baris terlihat; bar tambah dibagi dua tombol ("Tambah baris" | "Sub-nomor").
- **Catatan**: `npm audit --omit=dev` masih melaporkan 4 high (rantai firebase/grpc; perbaikan menunggu Firebase 13 — sengaja tidak dinaikkan).

---

# Riwayat Registra Desa 2.0.x (basis desain)

Redesain UI/UX + rebrand dari BuRegDes Next (2.0.0), disusul rilis PATCH 2.0.1 (Fase 8: perbaikan bug warisan, penyelarasan tampilan, dan upgrade Next.js 16.4.5). **Tanpa perubahan data, path RTDB, atau format backup** — semua data dan backup lama tetap bisa dipakai.
Versi di `package.json` dinaikkan ke 2.0.0 pada Fase 2 (rebrand), menjadi versi rilis final di Fase 7, dan ke 2.0.1 di Fase 8.

## Ringkasan rilis 2.0.1

- **Bug warisan v1.x diperbaiki:** menghapus sebuah baris tidak lagi membuat kunci baris "bergeser" ke baris tetangga (kunci ikut turun satu, kunci baris yang dihapus dibuang, kunci buku lain tidak disentuh).
- **"+ Tambah baris" nonaktif saat buku A.1–A.4 terkunci** (petunjuk: "Buka kunci untuk menambah baris"); A.5/A.6 tidak berubah.
- **Penyelarasan tampilan dengan prototype:** ubin Beranda `auto-fill` (4/3/2 kolom), ikon Export seragam indigo, pratinjau Cetak berteks nyata (judul panjang dibungkus maks. 2 baris), lapisan gelap modal .6, catatan Pengaturan netral, presence HP 3 avatar.
- **Upgrade Next.js 16.3.0 → 16.4.5** (permintaan pemilik): menutup semua advisory keamanan `next` (13 advisory, 5 di antaranya critical) dan `sharp` (2 high) yang dilaporkan `npm audit` → 0. Tanpa perubahan kode aplikasi.
- **Tidak dibangun (keputusan pemilik, final):** kelengkapan data K2 — aplikasi tidak memerlukan data yang wajib terisi semua; kartu "Data lengkap %" dan chip "Belum lengkap" memang tidak ada.
- Detail di bagian "Fase 8"; batasan, checklist deploy, dan daftar uji pemilik terkini di "Rilis 2.0.1" (paling bawah).

## Ringkasan rilis 2.0.0

- **Tampilan baru** mengikuti prototype: tema Gelap (bawaan) / Terang / Otomatis, Sidebar kartu desa + kisi buku, Topbar, laci di HP, halaman Beranda (ringkasan + grafik bulanan semua buku + aktivitas terbaru), halaman buku dengan tabel beku / kartu / ringkasan / cari + filter / panel detail, modal Kunci (keypad PIN) / Export / Cetak (pratinjau kertas) / Riwayat / Konfirmasi, Toast di atas, Pengaturan 4 tab, ukuran teks Normal/Besar.
- **Nama dan ikon baru** "Registra Desa" (PWA: `manifest.id`/`start_url` tetap `/`; cache `registra-v21`).
- **Kompatibel penuh dengan data lama:** path `data/{tahun}/tableData`, `desaInfo`, `history`, kunci baris/PIN tidak berubah; backup lama (`_meta.source: "BuRegDes Next"`) dapat dipulihkan; kunci localStorage lama (`brTheme`, `brViewMode`, `brUser`, …) dihormati; berkas E1 (18) tidak berubah.
- **Perubahan perilaku kecil (disengaja, semuanya bertes)** — rinci di bagian "Fase 7": simpan sel/panel yang GAGAL tidak lagi menutup editor/panel (B17); klik ganda "+ Tambah baris" tidak menambah dua baris (B18); modal Export tidak bisa ditutup saat Restore sedang menulis (B33); **Restore kini ikut memulihkan kunci baris** dan menolak seluruh berkas yang tidak valid; riwayat per baris mengikuti `rowUid` (B22); kerangka "memuat" untuk kartu ringkasan/kotak cari (B27); warna bar browser ikut tema (B1).
- **Alasan SemVer 2.0.0:** pergantian merek dan redesain total antarmuka (keputusan pemilik). Catatan: README mendefinisikan MAJOR = perubahan data yang breaking; rilis ini TIDAK mengubah data — angka 2.0.0 dipertahankan sesuai keputusan pemilik, bukan karena migrasi data.

## Fase 1 — Fondasi (token, tema 3-mode, state tampilan)

### Apa yang berubah
- `app/globals.css` — token terang/gelap mengikuti prototype; nama variabel lama TETAP (komponen yang belum ditulis ulang tetap jalan). Token baru: `--brand-gradient`, `--text-gradient`, `--brand-2`, `--gold`, `--highlight`, `--surface-3`, `--glow-1/2`, `--online`, `--book-a1…a6`, `--font-display/sans/mono`, radius 10/14/20 (+ xs 6, xl 24). Struktur tema: `:root` = Terang; `prefers-color-scheme` + `:root:not([data-theme="light"])` = Otomatis; `:root[data-theme="dark"]` = Gelap. Menambah `prefers-reduced-motion`, ukuran teks besar (`html[data-text-size="large"]` = 112.5%), `color-scheme` per tema. Font Bricolage Grotesque ditambahkan ke `@import`.
- `app/layout.tsx` — URL Google Fonts + Bricolage Grotesque; skrip tema dipindah ke `<head>` (berjalan sebelum render pertama) dan membaca nilai `auto`. Metadata/ikon/viewport belum disentuh (Fase 2).
- `lib/tokens.ts` — nilai disamakan dengan `globals.css` (berkas rujukan, belum diimpor kode mana pun).
- `contexts/AppContext.tsx` — HANYA menambah state tampilan: `sidebarCollapsed/setSidebarCollapsed`, `textSize/setTextSize`. State lama tidak berubah.
- BARU `lib/theme.ts` — logika tema & preferensi tampilan (murni, aman untuk server) + `THEME_INIT_SCRIPT`.
- BARU `hooks/useViewPrefs.ts` — hook `useThemeMode`, `useResolvedTheme`, `useTextSize`, `useSidebarCollapsed` (`useSyncExternalStore`; sinkron antar-tab; tanpa hydration mismatch).
- BARU `lib/theme.test.ts` — 24 tes (kunci lama tidak berubah, `dark`/`light` lama dihormati, `auto`, default Gelap, skrip inline, ukuran teks, sidebar).

### Kenapa
- Aturan C1: kunci `brTheme` tidak diganti; nilai lama tetap dihormati; `lib/session.ts` dan `types/index.ts` (terlarang) tidak disentuh — nilai `auto` ditangani modul baru, bukan lewat `getTheme/setTheme`.
- Keputusan pemilik proyek: perangkat tanpa nilai tersimpan tampil **Gelap** (menggantikan usulan Terang di J1).
- Kunci localStorage BARU: `brTextSize` (`normal`|`large`), `brSidebar` (`collapsed`|`expanded`).
- Garis 4-warna (`--stripe-gradient`) sengaja masih ada sementara; dihapus bersama komponen yang memakainya di Fase 3.

## Fase 2 — Rebrand & ikon

### Apa yang berubah
- IKON (dari `registra-desa-icons.zip`, struktur folder = repo): `app/favicon.ico` dan `public/favicon.ico` (identik), `public/favicon.svg`, `favicon-16x16.png`, `favicon-32x32.png`, `apple-touch-icon.png`, `public/icons/icon-72…512.png` (nama berkas SAMA seperti sebelumnya), `maskable-192/512.png`, `monochrome-512.png`, `logo.svg`, `logo-maskable.svg`, `logo-mono.svg`. `icon-1024.png` (tak dirujuk manifest) dan `README-IKON.md` tidak disalin. Satu bentuk logo yang sama di semua ukuran.
- `public/manifest.json` — dari zip ikon: nama "Registra Desa", nama pendek "Registra", ikon `any`/`maskable`/`monochrome` terpisah. `id` dan `start_url` TETAP `"/"` (PWA terpasang tetap dikenali). `theme_color` dan `background_color` = `#080A16` (lihat "Kenapa").
- `app/layout.tsx` — title "Registra Desa — Buku Register Administrasi Desa"; `icons` (SVG, PNG 32/16, `shortcut`, `apple`); `appleWebApp` `title: 'Registra'`, `statusBarStyle: 'black'`; `viewport.themeColor` `#080A16`. Deskripsi, skrip tema, font tidak berubah.
- `public/sw.js` — HANYA `CACHE_NAME` `buregdes-v20` → `registra-v21` + komentar. Strategi cache tidak berubah; handler `activate` menghapus cache lama.
- `public/offline.html` — tampilan: nama Registra Desa, palet indigo (Gelap bawaan; mengikuti `brTheme` dark/light/auto), logo SVG inline (halaman ini satu-satunya berkas yang di-cache saat install, jadi semua aset harus inline), tombol gradien merek 52px, teks status 13px. Logika auto-reload TIDAK berubah (skrip identik).
- Teks tampil → "Registra Desa": `app/login/page.tsx` (alt, nama merek, versi tampil `v{APP_VERSION}` tanpa kata "Next"), `components/layout/Sidebar.tsx` (alt, judul), `app/app/settings/page.tsx` (subjudul), `hooks/useSettings.ts` (`APP_NAME`, tampil di Tentang), `components/ui/PrintModal.tsx` (footer cetak), `components/ui/ExportModal.tsx` (baris Format Restore).
- Nama file unduhan: awalan `Registra_` — `lib/exportExcel.ts` (2 tempat), `lib/exportPDF.ts`, `lib/backupRestore.ts` (+ koreksi komentar nama file di JSDoc). `_meta.source` backup BARU = `"Registra Desa"`. Skema, `_meta.version` (1) dan logika tidak berubah.
- `constants/books.ts` — `shortName` A.3 `Perberkades` → `Permakades` (`id`/`kode`/`judul` tidak berubah).
- `package.json` — HANYA `version` 1.2.1 → 2.0.0 (sumber tunggal versi; `package-lock.json` tidak disentuh, `npm ci` tetap lolos).
- `lib/backupRestore.test.ts` — MENAMBAH 4 kasus (tes total 37 → 41; baris lama tidak diubah): backup lama `source: "BuRegDes Next"` lolos, backup baru `"Registra Desa"` lolos, validasi tidak bergantung pada `source`, versi yang salah tetap ditolak untuk kedua `source`.

### Kenapa
- Backup lama (`source: "BuRegDes Next"`) HARUS tetap bisa dipulihkan: validasi hanya memeriksa `_meta.version`, dan kini dikunci oleh tes.
- `statusBarStyle: 'black'` (keputusan pemilik proyek): bar status opak, konten mulai di bawah bar, jam terbaca di Terang/Gelap/Otomatis, menyatu dengan latar gelap bawaan. Sebelumnya `black-translucent`, padahal aplikasi belum punya inset atas. iOS membaca nilai ini saat PWA dipasang.
- `theme_color`/`background_color`/`themeColor` = `#080A16` statis (keputusan pemilik proyek): tema bawaan Gelap (K6), jadi splash Android tidak lagi putih lalu berkedip gelap. Sengaja BUKAN pasangan `prefers-color-scheme` (itu mengikuti OS, bukan tema aplikasi). Sinkron dinamis `<meta theme-color>` ke tema terpilih → Fase 3.
- Fallback `APP_VERSION` `'1.1.0'` di `hooks/useSettings.ts` DIBIARKAN (keputusan pemilik proyek; di luar izin E2 dan tidak pernah tampil karena `next.config.ts` selalu menyuntikkan versi dari `package.json`). Versi final dinaikkan/ditinjau ulang sesuai SemVer saat zip final (Fase 7).
- Tidak diubah (identifier): event `buregdes:openPrint`/`buregdes:openExport`, IndexedDB `buregdes-keystore`, `brTheme`/`brViewMode`/`brUser`/`br_unlocked`, path RTDB, nama env var, `package.json#name`, `manifest.id`/`start_url`, komentar header berkas.

### Diketahui, ditunda
- Wordmark "Registra" tebal + "Desa" aksen → Fase 3 (`Logo.tsx`); sekarang teks polos "Registra Desa". Hasil akhir harus sesuai prototype.
- Nama desa bawaan hardcode di kode asli (`app/login/page.tsx:38-40`, `components/layout/Header.tsx:95`; placeholder `app/app/settings/page.tsx:229-241`) → K9, Fase 3 (login/Header) dan Fase 6 (Pengaturan).
- Setelah deploy: iOS — hapus PWA lama lalu "Tambahkan ke Layar Utama" lagi (ikon dan gaya bar status); Android/Chrome — ikon dan nama diperbarui otomatis, bisa tertunda; cache `buregdes-v20` terhapus otomatis oleh `registra-v21`.

## Fase 3 — Shell (Sidebar, Topbar, laci HP, login/sesi)

### Apa yang berubah
- `app/app/layout.tsx` — susunan menjadi baris [Sidebar | kolom Topbar + main]: ≥900px sidebar permanen, <900px laci (state `sidebarOpen` tetap di layout; laci yang masih terbuka saat layar melebar ditutup lewat pola "sesuaikan state saat render", bukan effect). Garis 4-warna (hex hardcode) dihapus. Memasang `useBookCounts` (jumlah entri per buku) dan `DesaProfileSync` (hanya saat terautentikasi). `BottomNav.tsx` tidak disentuh.
- `components/layout/Sidebar.tsx` — ditulis ulang mengikuti prototype: logo + wordmark + `v{APP_VERSION}`; kartu desa (nama desa, kecamatan, kabupaten + pemilih TA, satu-satunya tempat mengganti tahun); kisi buku 2 kolom (ikon berwarna `--book-a1…a6`, nama singkat, kode, jumlah entri; "–" bila belum dimuat); Cetak dan Export/Backup berdampingan; footer tetap (Pengaturan, kartu pengguna, Keluar). Tombol « mengciutkan ke rel ikon 78px (`brSidebar`). <900px: laci, Escape/klik latar menutup, fokus ke tombol tutup, `inert` saat tertutup, scroll body dikunci HANYA saat laci terbuka. Item "Beranda" dan "Anotasi & layar demo" TIDAK dibawa.
- `components/layout/Header.tsx` — ditulis ulang sebagai Topbar: hamburger (<900px), breadcrumb "desa / halaman" (+ chip TA di halaman buku), pil Offline, avatar presence "N online" + daftar (read-only), pemilih tema Terang/Gelap, tombol cari. Pencarian perilakunya identik (kotak cari, `searchQuery`, badge `x/y`).
- `app/login/page.tsx` — layar terbelah ≥900px (panel merek gradien: logo, wordmark, tagline, 3 poin keunggulan) dan kartu melayang di HP; tombol tema di pojok; tombol utama 52px (`--brand-gradient`, teks putih). Alur login/Lanjutkan/Ganti Akun tidak berubah.
- `contexts/AppContext.tsx` — HANYA menambah state tampilan: `pendingDialog`, `requestDialog`, `clearPendingDialog` (K7). State lama tidak berubah.
- `app/app/page.tsx` — 3 perubahan kecil untuk K7: membaca `pendingDialog` sebagai nilai awal `exportOpen`/`printOpen`, dan membersihkannya. Listener event `buregdes:openPrint|openExport` tetap untuk saat halaman sudah terbuka.
- `app/globals.css` — hapus `--stripe-gradient`, `--stripe-h`, `.stripe-bar`; tambah bagian "Shell" (kelas `rg-*`). z-index tidak ditulis di CSS (dari `constants/z-index.ts` lewat style inline).
- `hooks/useViewPrefs.ts` — menambah `useMediaQuery` (pembeda laci HP vs sidebar permanen).
- BARU `components/brand/Logo.tsx` (K12) — `Logo` (SVG inline, path identik `public/icons/logo.svg`, tanpa `<metadata>` C2PA, id gradien via `useId`) dan `Wordmark` ("Registra" 800 + "Desa" 600 warna aksen; varian `onBrand` di atas gradien).
- BARU `components/layout/ThemeToggle.tsx` — pemilih 2 tombol; tombol aktif = tema HASIL resolusi (`useResolvedTheme`); klik memanggil `writeThemeMode('light'|'dark')`. Tidak memakai `setTheme` dari `lib/session`.
- BARU `lib/desaProfile.ts`, `hooks/useDesaProfile.ts` — profil desa untuk TAMPILAN (K9, lihat bawah).
- BARU `hooks/useBookCounts.ts` — satu `onValue` baca-saja ke `data/{tahun}/tableData` (path yang sudah ada; K13), dilepas saat unmount/ganti tahun.
- Tes BARU (total 41 → 100, tes lama tidak diubah): `lib/desaProfile.test.ts` 10, `hooks/useBookCounts.test.ts` 3, `components/brand/Logo.test.tsx` 7, `components/layout/ThemeToggle.test.tsx` 5, `components/layout/Sidebar.test.tsx` 19, `components/layout/Header.test.tsx` 9, `lib/shell.guard.test.ts` 6.

### Kenapa
- **K9 (temuan):** `database.rules.json` mewajibkan `auth != null` + UID terdaftar untuk semua baca, jadi `desaInfo` TIDAK bisa dibaca di layar login. Kode lama menutupinya dengan nama desa hardcode dan bahkan memasang listener yang pasti ditolak. Sekarang: shell yang terautentikasi menyalin `{desa, kecamatan, kabupaten}` dari `desaInfo` (lewat `useDesaInfo` E1, hanya dibaca) ke kunci localStorage BARU `brDesaProfile` setelah status `ready`; login, Sidebar, dan Topbar membacanya. Perangkat tanpa data tampil netral (tanpa baris desa, hak cipta "© {tahun} Registra Desa"). Tidak ada path RTDB baru dan tidak ada tulis ke `desaInfo`. Login tidak lagi memanggil `useDesaInfo`.
- **K7:** Cetak/Export dari `/app/settings` kini berpindah ke `/app` lalu membuka modal (sebelumnya tombol tidak berefek).
- **Carry-over:** ikon tema Header/login memakai `useResolvedTheme` (bug mode Otomatis hilang); tombol utama gelap memakai `--brand-gradient` + teks putih.
- Header lama punya listener `.info/connected` sendiri; kini memakai `isOnline` dari AppContext (listener yang sama, satu berkurang).
- Penyimpangan kecil dari prototype (disengaja): (1) rel ikon memuat pemilih TA ringkas karena kartu desa disembunyikan; (2) chip "TA {tahun}" di Topbar sementara (pemilih TA ada di Sidebar, laci tertutup di HP) sampai header halaman buku Fase 4; (3) tombol cari disembunyikan di Pengaturan (tidak ada data untuk dicari; sebelumnya tidak berefek); (4) di ≤479px presence maks. 2 avatar dan disembunyikan saat Offline supaya judul halaman terbaca; (5) label mikro 12px dan teks 13px (K11), area sentuh ≥44px.
- `<meta name="theme-color">` dinamis TIDAK dikerjakan (BACKLOG-FINAL B1); tetap `#080A16` statis.

### Identifier yang sengaja tetap
Event `buregdes:openPrint`/`buregdes:openExport`, kunci `brTheme/brSidebar/brTextSize`, `BottomNav.tsx`, semua berkas E1.

## Fase 4 — Halaman buku (tabel beku, kartu, bar tambah, ringkasan, cari + filter, panel detail)

### Apa yang berubah
- `app/app/page.tsx` — ditulis ulang sebagai orchestrator halaman buku. Satu-satunya pemanggil `useBookData`/`useHistory`/`useLock`/`useSearch` (tetap tidak ada listener ganda). Semua handler lama dipertahankan (`handleToggleRowLock`, `handleAddEmptyRow`, `handleUpdateCell` + `logEdit`, `handleDeleteConfirm`, relock, `openLock`, K7 `pendingDialog`, event `buregdes:openPrint|openExport`, `brViewMode`). Menambah: filter Semua/Terkunci, Ctrl+K, sorotan baris baru, panel detail.
- **K1 diperbaiki:** status dan toggle kunci baris memakai INDEKS ASLI baris (peta `_id → posisi di daftar penuh`), bukan posisi di daftar terfilter. Berlaku di tabel, kartu, dan panel detail. Sebelumnya, saat mencari/menyaring, ikon kunci dan toggle menunjuk baris yang salah (kunci tersimpan `{bookId}__{indeksAsli}`).
- Header halaman buku (`BookHeader.tsx`, menggantikan `SubHeader.tsx`): ikon buku berwarna (`--book-a1…a6`), judul lengkap, kode, "TA {tahun} · N entri"; pemilih Tabel/Kartu (`brViewMode`), Riwayat, Kunci buku (hanya A.1–A.4; A.5/A.6 tanpa tombol — logika lama `!['A5','A6']` dipertahankan), **Cetak** dan **Export** (pintasan BARU ke modal yang ada).
- Ringkasan (`BookStats.tsx`): kartu **Total entri** dan **Terkunci** (kunci buku aktif → semua baris; selain itu hitungan kunci per-baris) + grafik "jumlah entri per bulan" (≥700px saja): Jan–Des, angka di atas batang, bulan berjalan bertanda emas `--gold` (hanya bila tahun yang dilihat = tahun sekarang), ringkasan untuk pembaca layar. TANPA kartu "Data lengkap %" (K2/B4).
- Cari + filter (`BookToolbar.tsx`): kotak cari (Ctrl+K/⌘K memfokuskan; diabaikan saat modal/panel terbuka) memakai `useSearch` yang sama (E1, tidak diubah) + filter cepat **Semua / Terkunci** (murni client-side). TANPA "Belum lengkap" (K2/B4). Badge "x/y" muncul saat pencarian/filter aktif.
- Tabel (`DataTable.tsx`): header kolom BEKU (label + nomor kolom), kolom No BEKU (kiri), kolom aksi BEKU di kanan (≥700px); SEMUA latar sel OPAK (tak ada `transparent`); zebra halus; baris terkunci `--locked-row` + garis emas di tepi kiri; bayangan di tepi kolom beku hanya setelah tabel digeser; tinggi baris 58px; font data 14,4px; aksi baris 36×36 (detail, riwayat [≥700px saja], kunci, hapus). Lebar kolom tetap dikunci (`table-layout:fixed` + `colgroup`).
- **"+ Tambah baris" = SATU kontrol** (`AddRowBar.tsx`): menempel di bawah kartu tabel/kartu, di LUAR area geser, tanpa FAB. Hilang saat pencarian atau filter ≠ Semua. Keadaan kosong tetap memakai satu tombol "Tambah Baris Pertama" (bar tidak ikut tampil). Prop `onAddEmptyRow` dihapus dari `DataTable`. `canAdd` tetap `true`.
- Kartu (`EntryCard.tsx`): judul = kolom utama (`tentang` untuk A.1–A.4, `uraian` untuk A.5/A.6) + kolom lain + aksi + tag Terkunci. Tombol Edit (pensil) digantikan tombol Detail; tombol Riwayat per baris ditambahkan (≥700px).
- **Panel detail baris (BARU, `RowDetailPanel.tsx`)**: panel samping (≥700px) / sheet bawah (HP): form semua kolom, riwayat baris itu (10 terbaru + "Lihat semua riwayat" → `HistoryDrawer` baris tsb), kunci/buka kunci baris. Memakai handler YANG SAMA dengan `CardEditModal` (simpan per kolom yang berubah lewat `handleUpdateCell`; kunci lewat `handleToggleRowLock`). Terkunci (baris atau buku) → baca-saja. Aksesibilitas: `role="dialog"` + `aria-modal`, fokus masuk, Tab terkurung, Escape menutup, fokus kembali ke pemicu.
- Keadaan kosong / memuat (skeleton mengikuti tampilan) / error ("Coba lagi") / tidak ditemukan (`StateBlock.tsx`).
- Animasi (`EnterFx.tsx`): masuk HANYA saat pindah buku/tahun/tampilan/filter (`key` memuat buku+tahun+tampilan+filter, TIDAK memuat kata kunci); kelas animasi dilepas ±1 dtk setelah selesai sehingga baris yang muncul belakangan tidak ikut beranimasi. Tambah/hapus/edit/kunci/ketik/ganti tema tidak memutar ulang. Baris baru disorot sekali (±1,6 dtk) dan digulir ke dalam pandangan. `prefers-reduced-motion` dihormati (aturan global).
- `app/app/_components/`: ditulis ulang `DataTable`, `EntryCard`, `EditableCell` (logika identik; latar opak lewat CSS, hover lewat `:hover`, kolom No berupa lencana), `HighlightedText` (`<mark class="rg-mark">`, `--highlight`), `SkeletonRow`, `SkeletonCard`, `format.ts` (+ `cellDisplay`). BARU: `BookHeader`, `BookStats`, `BookToolbar`, `AddRowBar`, `StateBlock`, `EnterFx`, `RowDetailPanel`. DIHAPUS: `CardEditModal.tsx`, `SubHeader.tsx`, `ActionBtn.tsx` (lihat `DIHAPUS.txt`). `FieldRow`, `Section`, `SettingsInfoRow`, `YearButton` (Pengaturan) tidak disentuh.
- BARU `lib/overview.ts` (K12) — parser tanggal K3 (ISO `yyyy-mm-dd`, `dd-mm-yyyy`, `dd/mm/yyyy`; sel berisi beberapa tanggal → yang PERTAMA; tanggal mustahil mis. 31/02 ditolak; tanpa regex lookbehind demi Safari lama), `pickPrimaryDateColumn` (kolom `date` pertama), `countEntriesByMonth`, `currentMonthIndex`. Fase 6 memperluasnya.
- BARU `lib/bookView.ts` — fungsi murni: `buildOriginalIndexMap`/`originalIndexOf` (K1), `isEffectivelyLocked`, `filterByLock`, `countLockedRows`, `pickTitleColumn`, `bookColorVar`, `entriesForRow`, `formatRelativeTime`.
- `components/layout/Header.tsx` — Topbar: hapus tombol cari, baris cari, state `searchOpen`, chip TA (kini di header halaman buku). `searchQuery/setSearchQuery/filteredCount/totalCount/setSearchCounts` tetap di AppContext dan tetap dipakai halaman.
- `app/globals.css` — hapus `.rg-ta` dan `.rg-searchrow`; reset tombol (`:where`, spesifisitas 0) diperluas ke `.rg-ct` dan `.rg-sheet`; tambah blok "Halaman buku (Fase 4)" (kelas `rg-*`). Lantai font 12px (label kapital mikro) / 13px (lainnya), rem. z-index TIDAK ditulis di CSS.
- `constants/z-index.ts` — menambah `TABLE_FROZEN 4`, `TABLE_HEAD 5`, `TABLE_CORNER 8` (lapisan di dalam kotak geser tabel yang ber-`isolation:isolate`; dikirim ke CSS lewat variabel inline).

### Tes (total 100 → 215; tes lama TIDAK diubah, kecuali 2 kasus di `Header.test.tsx` — lihat bawah)
- BARU: `lib/overview.test.ts` 17, `lib/bookView.test.ts` 18 (termasuk K1), `lib/book.guard.test.ts` 11 (penjaga sumber: K1, satu bar tambah, sel opak, z-index terpusat, lantai font K11, tanpa "Belum lengkap", Topbar tanpa cari), `app/app/_components/DataTable.test.tsx` 18 (+`EntryCard`), `RowDetailPanel.test.tsx` 10, `Book.parts.test.tsx` 16 (Stats/Toolbar/Header/AddRowBar/EnterFx), `app/app/page.test.tsx` 25 (perakitan halaman dengan hook di-mock: K1 end-to-end, satu bar tambah, filter, Ctrl+K, panel detail, hapus, cetak, reset saat pindah buku).
- `components/layout/Header.test.tsx`: 2 kasus pencarian lama (tombol/baris cari) DIGANTI dengan 2 kasus "pencarian sudah pindah" dan 1 asersi chip TA disesuaikan — akibat langsung dari penghapusan cari/chip TA di Topbar (butir asumsi 3). Jumlah kasus tetap 9.
- Batasan jsdom: `onAnimationEnd` tidak terpicu di jsdom (tak ada `AnimationEvent`), sehingga pelepasan kelas animasi diuji di browser sungguhan, bukan di vitest.

### Kenapa / keputusan
- **K1:** kunci tersimpan `{bookId}__{indeksAsli}` (`hooks/useLock.ts`) dan riwayat memakai `ri` yang sama; membaca/menulis kunci dengan posisi di hasil filter membuat kunci "bocor" ke baris lain. Peta `_id → indeks` dihitung sekali dan identik dengan `rows.findIndex(r => r._id === row._id)` (dikunci tes).
- Asumsi bawaan 1–8 (HANDOFF-FASE-4 bagian 6) dipakai apa adanya. Tambahan asumsi (semua masuk BACKLOG-FINAL B5/B17+): (a) pencarian dan filter DIRESET saat pindah buku (mengikuti prototype); (b) nomor kolom tetap di bawah label header (fungsi lama, bukan dihapus mengikuti prototype); (c) chip filter dan tombol pemilih Tabel/Kartu setinggi 44px (prototype 36px; spec F: kontrol 44px); (d) kartu ringkasan tampil di semua lebar, hanya grafik yang ≥700px; (e) entri bertanggal terbaca tetapi di luar tahun TA dilaporkan terpisah ("N entri bertanggal di luar tahun {TA}") agar jumlah grafik + catatan = total entri; (f) `PrintModal` menerima `filtered={baris yang tampil}` dan `isFiltering={pencarian ATAU filter aktif}`; (g) baris yang redup (`opacity .75`) saat kunci buku aktif diganti gaya terkunci seragam (semua baris terkunci tampil emas); (h) "Lihat semua riwayat" di panel menutup panel lalu membuka `HistoryDrawer` baris itu.
- Perilaku warisan yang SENGAJA tidak diubah: `handleUpdateCell` menelan error (toast) sehingga `RowDetailPanel` menutup meski simpan gagal (sama seperti `CardEditModal` lama) → B17; klik ganda "Tambah baris" menambah dua baris → B18.
- B12 (Topbar sempit): setelah tombol cari hilang, breadcrumb di 360px = 115px dan tidak terpotong (diukur di browser, harness mock).

### Identifier yang sengaja tetap
`brViewMode`, event `buregdes:openPrint`/`buregdes:openExport`, kunci `brTheme/brSidebar/brTextSize/brDesaProfile`, `BottomNav.tsx`, semua berkas E1 (18/18 OK).

## Fase 5 — Modal (Lock + keypad PIN, Export, Print + pratinjau kertas, History, Confirm, Toast di atas)

### Apa yang berubah
- **Hanya presentasi (E2).** Alur, validasi, handler, dan pesan galat TIDAK diubah — dibuktikan dengan perbandingan blok kode terhadap basis Fase 4: `handleSubmit` LockModal identik; seluruh state + handler ExportModal identik; `isRowShifted`/`formatRelative`/`groupByDay`/`truncate` HistoryDrawer identik; props `ConfirmDialog` identik. Satu-satunya fungsi yang hilang: `handleKey` (Escape) di LockModal — kini ditangani hook dialog bersama. Kontrak props semua modal di `app/app/page.tsx` tidak berubah (berkas itu tidak disentuh).
- BARU `components/ui/ModalShell.tsx` — kerangka bersama semua modal: latar `.rg-ov.ct` + sheet `.rg-sheet`; `role="dialog"|"alertdialog"`, `aria-modal`, `aria-labelledby`/`aria-describedby`; lapisan z-index dari `constants/z-index.ts` (`overlay` 40/50, `drawer` 60/61, `dialog` 1000). Latar menutup dialog HANYA bila tekan DAN lepas terjadi di latar (menyeret seleksi teks dari isian ke luar sheet tidak lagi menutup).
- BARU `components/ui/useDialogA11y.ts` — pola `RowDetailPanel` untuk semua modal: fokus masuk (`[data-autofocus]` diutamakan, tanpa menggulir isi), Tab/Shift+Tab terkurung (juga bila fokus sempat lepas), Escape menutup (lewat ref), fokus kembali ke pemicu, dan fokus dipindah ulang saat langkah/panel berganti (`refocusKey`).
- BARU `components/ui/PinKeypad.tsx` — keypad angka + titik indikator, HANYA di langkah PIN. Titik = jumlah digit (minimal 4, sampai 6); tombol Hapus; tombol mata (tampil/sembunyi angka) di sel kiri-bawah; **tanpa kirim otomatis** — pengiriman hanya lewat tombol konfirmasi atau Enter. Papan ketik fisik tetap bekerja: isian sungguhan tak terlihat (`inputMode="none"` supaya papan ketik layar tidak muncul) + penangan angka/Backspace saat fokus di tombol keypad.
- `LockModal.tsx` — semua 6 mode dan langkah (`pin|confirm|master|newpin`) tetap. Langkah PIN memakai `PinKeypad`; langkah master password tetap isian teks (maks 50) + tombol mata. Label tombol konfirmasi memakai teks LAMA (`Lanjut` / `Konfirmasi & Simpan` / `Buka Kunci`); nonaktif sampai ≥4 angka pada langkah PIN (pesan "PIN minimal 4 angka" / "Masukkan PIN terlebih dahulu" tetap tercapai lewat Enter di papan ketik fisik).
- `ExportModal.tsx` — sheet/dialog; menu 5 pilihan bergaya `.rg-op`; kepala dengan ikon/tombol kembali + `kode · TA {year}`; konfirmasi dua langkah Restore tetap (pilih file → pratinjau → tombol "Ya, Timpa & Restore" terpisah, bernada emas); peringatan tetap menegaskan "menimpa data tabel TA {year}". Semua hex inline (`#34D399`, `#F87171`, dst.) → token.
- `PrintModal.tsx` — sheet/dialog + **pratinjau kertas A4 portrait kecil (BARU)** yang mengikuti cakupan Semua/Terfilter (judul buku, `TA {year}`, jumlah baris, lencana "Data Terfilter", maks. 5 garis baris; di layar pendek ≤700px tinggi diringkas ke 3 baris agar tombol Cetak terjangkau). **Tahun cetak = `year` aktif** (bukan `desaInfo.tahun`; spec G7). HTML cetak: HANYA warna → indigo (`th` `#4338ca`/`#3730a3`, lencana lingkup `#eef0ff`/`#4338ca`/`#c7cbff`, zebra `#f6f7fc`, garis `#d9dcee`) + tahun; selebihnya identik. PDF (`lib/exportPDF.ts`) tetap navy (batas E2).
- `HistoryDrawer.tsx` — sheet/dialog (lapisan 60/61), judul hari + butir riwayat (kolom, nilai baru, "Baris ke-N", pengguna, waktu relatif, penanda "posisi bergeser"). Warna avatar dari token (`--book-a1/a2/a6` + `--brand-gradient`) menggantikan 6 hex.
- `ConfirmDialog.tsx` — sheet/dialog sempit, `role="alertdialog"`, tombol aksi `--danger`; fokus awal di **Batal** (Enter tidak langsung menghapus); spinner dari CSS (tanpa `<style>` inline).
- `Toast.tsx` (K8) — **di ATAS**, tepat 8px di bawah Topbar (`top: calc(68px + safe-area)`), tengah; **tanpa tombol X**; `pointer-events: none` pada pembungkus dan kartu; durasi per panggilan (`duration ?? 3000`) dan antrean "+N" tetap (sumber data tetap `toastQueue`; `dismissToast` tidak dipakai komponen); animasi masuk tidak berulang untuk toast yang sama (`key` = id); garis sisa waktu 3px yang dimulai ulang bersama timer AppContext; `role="status"` untuk success/info, `role="alert"` untuk error/warning; pembungkus live-region selalu terpasang. Tidak menutupi "+ Tambah baris" (di dasar kartu tabel).
- `app/globals.css` — token baru (blok bersama, sama di semua tema): `--on-brand` `#FFFFFF`, `--on-bright` `#0B1020`, `--paper` `#FFFFFF`, `--paper-ink` `#1B1E33`, `--paper-mute` `#6B7090`, `--paper-line` `#D9DCEE`, `--paper-head` `#4338CA`; blok "Modal (Fase 5)" di akhir berkas (`.rg-ov.ct`, `.rg-mh/.rg-mic`, `.rg-op`, `.rg-ir`, `.rg-note`, `.rg-pin/.rg-dots/.rg-kp`, `.rg-pp/.rg-paper`, `.rg-hi`, `.rg-toast*`, varian `.rg-cta.dg/.gd/.ok`, `.rg-ghost.wn`). Varian tengah di ≥700px (radius 26px, animasi `rg-pop`); keypad 56px (48px bila tinggi layar ≤700px); z-index TIDAK ditulis di CSS; lantai font 12px (label kapital mikro) / 13px; `prefers-reduced-motion` global tetap berlaku.

### Tes (total 215 → 317; tes lama TIDAK diubah)
- BARU: `components/ui/PinKeypad.test.tsx` 9, `LockModal.test.tsx` 22 (6 mode, semua langkah, pesan galat identik, tanpa kirim otomatis, maks 6 digit, master teks maks 50), `Toast.test.tsx` 9, `ConfirmDialog.test.tsx` 7, `ModalShell.test.tsx` 10 (fokus, Tab terkurung, Escape, fokus kembali, seret-keluar tidak menutup, lapisan Z), `HistoryDrawer.test.tsx` 9, `ExportModal.test.tsx` 14 (semua panel + konfirmasi dua langkah), `PrintModal.test.tsx` 14 (tahun = `year`, pratinjau mengikuti cakupan, HTML cetak indigo, escape XSS tetap), `lib/modal.guard.test.ts` 8 (tanpa hex/z-index/fontSize literal di TSX modal; K8; CSS tanpa z-index dan font <12px).
- Tes modal meniru pola pemasangan `page.tsx` (modal SELALU terpasang: `open=false` lalu `true`) karena langkah awal LockModal dan cakupan awal PrintModal direset lewat perubahan kunci `open|mode` / `open|isFiltering` (warisan; B30).

### Kenapa / keputusan (asumsi bawaan HANDOFF-FASE-5 bagian 6, butir 1–8, dipakai apa adanya) + tambahan (→ B5/B28+)
- (a) Tombol "Batal" TIDAK ada di LockModal (X + Escape + klik latar) supaya modal PIN + keypad muat di layar 360×640. (b) Toast: kartu mengikuti tema (`--bg-card`), TIDAK terbalik seperti prototype, demi kontras ikon di dua tema (B28). (c) Animasi goyang saat PIN salah (prototype) tidak dibuat — butuh sinyal dari `handleSubmit` (B29). (d) Escape kini menutup juga Export/Print/History (sebelumnya hanya Lock/Confirm). (e) Deskripsi cakupan "Hasil Filter Saja" → "Hanya baris yang sedang tampil (sesuai pencarian/filter)" (semantik Fase 4). (f) Perubahan kecil perilaku: latar tidak menutup dialog bila tekan di dalam sheet lalu lepas di latar.
- Verifikasi visual memakai harness MOCK (Chromium, tanpa Firebase sungguhan): lihat laporan fase. Belum diuji di perangkat nyata (B2/B24/B34).

### Identifier yang sengaja tetap
Event `buregdes:openPrint`/`buregdes:openExport`, `brTheme/brViewMode/brUser/br_unlocked`, path RTDB, env var, `package.json#name`; nama berkas/ekspor `HistoryDrawer`; kontrak props modal; semua berkas E1 (18/18 OK).

## Fase 6 — Beranda & Pengaturan bertab (rute Beranda, `useOverview`, grafik semua buku, aktivitas terbaru, Teks Besar)

### Apa yang berubah
- **Rute Beranda (J3).** `constants/routes.ts` + `ROUTES.BERANDA = '/app/beranda'`; BARU `app/app/beranda/page.tsx`. Setelah login → Beranda (`app/login/page.tsx`: HANYA tujuan `router.replace`); `/app` tetap halaman buku dan bisa dibuka langsung; `app/page.tsx` tetap redirect ke `/login`. Sidebar: item **Beranda** (ikon rumah, `.rg-nv`) di atas kisi buku, `aria-current="page"` di rutenya — di Beranda tidak ada buku maupun Pengaturan yang bertanda aktif; Cetak/Export dari Beranda tetap memakai `requestDialog` (K7, tidak diubah). Topbar: judul "Beranda" (tanpa tooltip judul buku).
- **Beranda (G3), semua baca-saja.** Sapaan sesuai jam (pagi <11, siang <15, sore <18, selain itu malam) + tanggal panjang `id-ID` + nama pengguna + "{Desa X} · Tahun Anggaran {TA}" (nama desa dari Info Desa tersimpan; kosong → hanya "Tahun Anggaran"); kartu **Total entri** dan **Terkunci**; grafik "Jumlah entri per bulan · semua buku" (Jan–Des, angka di atas batang, bulan berjalan emas HANYA bila tahun yang dilihat = tahun sekarang, keterangan terpisah "N entri tanpa tanggal terbaca" / "N entri bertanggal di luar tahun {TA}"); 6 ubin buku (ikon/warna buku, kode, nama singkat, jumlah entri, "N terkunci" bila >0; mengetuk = `setActiveBook` + ke `/app`); linimasa "Aktivitas terbaru" (maks. 5). **TANPA tombol aksi cepat dan TANPA "progres kelengkapan"/"Data lengkap %"** (K2/B4 — dikunci tes penjaga). Keadaan memuat (kartu/ubin "–", kerangka grafik & aktivitas), galat (peringatan `role=alert`, tanpa toast), tahun kosong (grafik nol).
- **`useOverview` (K13, B11).** BARU `hooks/useOverview.tsx`: `OverviewProvider` + `useOverview()` memegang SATU `onValue` ke `data/{tahun}/tableData` (bukan akar RTDB), dipasang di `app/app/layout.tsx` (`AuthedShell` → `OverviewProvider` → `ShellFrame`), dilepas saat unmount/ganti tahun; melayani Sidebar (`bookCounts`) DAN Beranda (`tableData`). Hasil tahun lain tidak pernah tampil sebagai milik tahun aktif; balasan telat dari listener lama diabaikan. `hooks/useBookCounts.ts` tinggal bagian murni (`BookCounts`, `countRowsByBook`; tes lama utuh) — hook `useBookCounts` Fase 3 DILEBUR (tidak ada listener kedua di path itu).
- **Aktivitas terbaru (K13).** BARU `hooks/useRecentActivity.ts`: SATU `get()` ke `history` saat Beranda dibuka (bukan listener), diratakan dan diurut `ts` menurun (`lib/overview.pickRecentActivities`), ambil 5; entri tanpa `ts` valid dilewati; gagal/kosong → keadaan kosong tanpa toast. `hooks/useHistory.ts` (E1) tidak dipakai/diubah. Teks: "**{pengguna}** mengubah **{kolom}**" + "{kode} {nama singkat} · {waktu relatif}".
- **`lib/overview.ts` diperluas (murni, +tes):** `parseBookRows`/`parseTableData` (pola `useBookData`, jumlah = `countRowsByBook`), `aggregateMonthly` (jumlah `countEntriesByMonth` tiap buku; kolom `date` pertama, K3; invarian `sum(bulan)+otherYear+unreadable=total`; buku tanpa kolom tanggal dilaporkan), `lockedCountsByBook` + `LOCKABLE_BOOK_IDS` (A.1–A.4; definisi "Terkunci" Fase 4), `greetingForHour`, `formatLongDate`, `pickRecentActivities`.
- **Pengaturan bertab (G7).** `app/app/settings/page.tsx` ditulis ulang di atas komponen BARU `SettingsTabs` (WAI-ARIA tabs: `tablist/tab/tabpanel`, roving tabindex, panah ←→ (dan ↑↓ untuk tab vertikal ≥900px), Home/End, aktivasi otomatis; semua panel selalu terpasang, yang nonaktif `hidden`), `SettingsProfileCard` (inisial, nama, alamat, provinsi, chip TA / jumlah entri / 6 buku — dari Info Desa TERSIMPAN), `SettingsProfilePanel` (pratinjau header langsung dari draft; 4 kolom desa/kecamatan/kabupaten/provinsi; catatan "tahun anggaran mengikuti pilihan TA di sidebar"; "Simpan Perubahan" nonaktif/"Tersimpan" sampai ada perubahan; lencana Lengkap/Belum lengkap), `SettingsSecurityPanel` (PIN Kunci Buku: "Belum ada PIN" / "PIN aktif — buku tidak terkunci" / "Buku sedang terkunci"; Master Password: teks status lama; tombol memicu LockModal mode `set|change` dan `master|change-master`; catatan kunci hanya A.1–A.4), `SettingsAppearancePanel` (tema 3 kartu bergambar Terang/Gelap/Otomatis lewat `useThemeMode`+`writeThemeMode`; ukuran teks Normal/Besar lewat `useTextSize`+`writeTextSize`; `ThemeToggle` Topbar tetap), `SettingsAboutPanel` (logo, nama, tagline, versi `APP_VERSION`, stack, deploy). Tab aktif tidak disimpan (mulai di Profil Desa) dan pindah tab tidak menghilangkan draft.
- **Dihapus dari UI:** kolom "Tahun (untuk header)" dan kartu "Tahun Aktif" (tahun dipilih di sidebar). `desaInfo.tahun` TETAP di tipe/RTDB/backup dan nilai tersimpannya dibawa apa adanya lewat draft saat menyimpan (C1) — diuji. **LOGIKA IDENTIK:** draft + penyesuaian state saat render (guard `!dirty`), `handleSaveDesa` (validasi nama desa, toast, `log.error`), state/pemicu LockModal; LockModal tetap SELALU terpasang dengan `open` berubah (B30). Placeholder hardcode "Karang Sengon/Klabang/Bondowoso" diganti netral ("Nama desa/kecamatan/kabupaten/provinsi", B9).
- `hooks/useSettings.ts`: `isDesaComplete` tidak lagi mensyaratkan `tahun` (kolomnya hilang dari UI sehingga status "belum lengkap" akan salah selamanya) — perubahan logika kecil di berkas non-E1, diberi tes.
- `FieldRow.tsx` (kontrak props sama) dan `SettingsInfoRow.tsx` ditulis ulang dengan kelas CSS + rem (tanpa gaya inline px). `InfoRow` di `ExportModal` tetap TERPISAH (tidak digabung).
- **Teks Besar (G6/J9/K11).** Semua komponen Fase 6 memakai rem; pemilih Normal/Besar di tab Tampilan; `html[data-text-size="large"]` (112,5%, Fase 1) menskalakan seluruhnya. Audit sisa satuan px: lihat "Hal yang dilaporkan" di bawah.
- `app/globals.css`: blok "Beranda & Pengaturan (Fase 6)" di AKHIR berkas (ikut dipindai tes penjaga: tanpa deklarasi `z-index`, tanpa font <12px, semua ukuran teks rem): `.rg-hero/.rg-hdt/.rg-hsub`, `.rg-hg/.rg-hch`, `.rg-tiles/.rg-tl` (2 kolom di HP, 3 kolom ≥700px), `.rg-hmt/.rg-hsk(-w)`, `.rg-sgrid/.rg-sl/.rg-pf/.rg-av2/.rg-pfx/.rg-chs`, `.rg-stabs/.rg-stab` (4 kolom di HP, kolom vertikal ≥900px), `.rg-spn/.rg-sps/.rg-sh2/.rg-bdg/.rg-fgrid/.rg-pvw`, `.rg-srow/.rg-sic/.rg-sx/.rg-sd`, `.rg-thg/.rg-thc/.rg-thp/.rg-ck/.rg-aa`, `.rg-abt/.rg-sir`. Di layar ≤479px label bulan grafik Beranda memakai huruf awal (J F M A M J J A S O N D) supaya 12 label tidak saling menempel (terutama Teks Besar).

### Tes (total 317 → 469, 26 → 36 berkas; tes lama TIDAK diubah kecuali 2 pengecualian di bawah)
- BARU: `lib/overview.home.test.ts` 20 (parser, agregasi semua buku, terkunci, sapaan, aktivitas), `hooks/useOverview.test.tsx` 10 (SATU `onValue`, dilepas saat unmount/ganti tahun, tanpa data tahun lama, banyak konsumen berbagi listener), `hooks/useRecentActivity.test.tsx` 5 (satu `get()` ke `history`, 5 terbaru, gagal/kosong), `hooks/useSettings.test.ts` 7, `app/app/beranda/page.test.tsx` 31, `app/app/_components/Home.parts.test.tsx` 9, `app/app/settings/page.test.tsx` 34, `app/app/_components/Settings.parts.test.tsx` 7, `app/login/page.test.tsx` 5 (login → `/app/beranda`, bukan `/app`), `lib/home.guard.test.ts` 16 (tanpa aksi cepat/progres, satu listener, hook baca-saja, tanpa kolom/kartu tahun, tanpa nama desa hardcode, tanpa hex/zIndex/fontSize literal, CSS Fase 6, WAI-ARIA tabs); + kasus tambahan di `Sidebar.test.tsx` (+6) dan `Header.test.tsx` (+2).
- **Pengecualian (tes lama yang menguji perilaku yang diminta fase ini, DIGANTI, bukan dihapus diam-diam):** (1) `components/layout/Sidebar.test.tsx` "TIDAK ada item Beranda…" → "ada item Beranda … dan TIDAK membawa Anotasi & layar demo"; (2) `lib/shell.guard.test.ts` "Beranda belum ada…" → "Beranda ada: ROUTES.BERANDA, item Sidebar, judul Topbar, tujuan login". Selebihnya hanya penambahan.
- Uji mutasi: tiga pelanggaran sengaja (z-index/font 11px di CSS Fase 6, tombol "Tambah baris" di Beranda, "Tahun Aktif" di Pengaturan) ditangkap `home.guard.test.ts`, lalu dikembalikan.

### Kenapa / keputusan (asumsi bawaan HANDOFF-FASE-6 bagian 6 dipakai apa adanya) + tambahan (→ B39+)
- (a) Label bulan huruf awal di ≤479px (B41). (b) Ubin 2 kolom di HP / 3 kolom ≥700px (B42). (c) Aktivitas memakai SATU `get()` pada seluruh `history` (B39). (d) `now` Beranda dibuat di `useState` (aman karena `AppShell` menahan isi halaman sampai auth siap — tidak ada SSR isi Beranda; B40). (e) `OverviewProvider` tidak membuat ulang listener bila `bookIds` hanya berganti identitas array. (f) `SettingsTabs` merender semua panel (nonaktif `hidden`) agar `aria-controls` valid dan draft tidak hilang. (g) Beranda memanggil `useLock(activeYear)` SEKALI (B38). (h) Verifikasi visual memakai harness MOCK (Chromium, tanpa Firebase sungguhan).

### Verifikasi B36 (Toast vs Topbar saat Teks Besar) — SELESAI, tanpa perubahan kode
Terukur di browser (360/390/768/1280 × Normal/Besar × Beranda/Pengaturan//app, 24 kombinasi): tinggi Topbar tetap **60px** (konten 44px + `min-height:60px` tidak melebar), Toast tepat di **68px** (celah 8px) di 8 kombinasi Pengaturan. Variabel tinggi Topbar bersama tidak diperlukan.

### Hal yang dilaporkan (di luar lingkup Fase 6, tidak diubah)
- Audit satuan px: `fontSize:` inline tersisa — `components/ui/DateInputWithToggle.tsx:123` (14px; B19), `components/layout/BottomNav.tsx:101` (10px; kode mati); `app/app/layout.tsx:115` sudah `0.875rem`. CSS `font-size: …px` tersisa di 6 kelas LAMA yang TIDAK dipakai kode mana pun (`.font-mono-num`, `.br-input`, `.br-btn-primary`, `.br-btn-ghost`, `.br-toast`, `.cell-editing`) → CSS mati (B44).
- `app/login/page.tsx` memakai `<style jsx>` (warisan; React memperingatkan atribut `jsx` non-boolean di tes) — tidak disentuh (B45).

### Identifier yang sengaja tetap
Event `buregdes:openPrint`/`buregdes:openExport`, `brTheme/brViewMode/brUser/br_unlocked/brTextSize/brSidebar/brDesaProfile`, path RTDB, env var, `package.json#name`; kontrak props semua modal dan `app/app/page.tsx` (tidak disentuh); semua berkas E1 (18/18 OK).

## Fase 7 — Finalisasi (kompatibilitas data, QA visual, versi final, BACKLOG-FINAL)

### Apa yang berubah
- **B1 — warna bar browser ikut tema.** `lib/theme.ts`: `THEME_COLOR_LIGHT` `#F3F4FA`, `THEME_COLOR_DARK` `#080A16`, `themeColorFor(resolved)` (murni), `syncThemeColor(resolved)`; dipanggil dari `applyThemeMode`, dari skrip inline `THEME_INIT_SCRIPT` (jalan sebelum render pertama; bila meta belum ada ia mengulang saat `DOMContentLoaded`), dan dari perubahan tema sistem saat mode `auto`. Terukur di browser: setelah hidrasi Next menambahkan `<meta name="theme-color">` KEDUA ke `<head>` (nilai statis) — maka SEMUA salinan diperbarui, dan BARU `components/layout/ThemeColorSync.tsx` (dipasang di `app/layout.tsx`, tidak merender apa pun) menyamakannya sekali lagi tepat setelah hidrasi; tanpa itu pemuatan awal tema Terang meninggalkan salinan kedua `#080A16`. Nilai statis `app/layout.tsx` dan `manifest.json` (`#080A16`) tetap sebagai bawaan sebelum JS jalan.
- **B3 — versi final.** `package.json` 2.0.0; fallback `APP_VERSION` di `hooks/useSettings.ts` `'1.1.0'` → `'2.0.0'` (dijaga tes agar tak menyimpang dari `package.json`); entri v2.0.0 di `README.md` (satu-satunya tambahan README); judul CHANGELOG tanpa "(dalam pengerjaan)".
- **B17 — simpan GAGAL tidak menutup editor.** `app/app/page.tsx` `handleUpdateCell`: setelah toast error, `throw err`. `EditableCell` dan `RowDetailPanel` sudah menangkapnya dan menjaga editor/panel tetap terbuka (draft tidak hilang); tidak ada pemanggil lain. **Jalur sukses tidak berubah** (dikunci tes yang lulus pada kode Fase 6 maupun Fase 7). Perubahan logika kecil bertanda "default rekomendasi" B17.
- **B18 — penjaga klik ganda "+ Tambah baris"** (`useRef`, dilepas di `finally` sehingga bisa dicoba lagi setelah gagal) — `app/app/page.tsx`.
- **B19 — `DateInputWithToggle`**: isian 48px + tombol toggle 44×44 di panel/modal; isian 44px + toggle 36×36 (= tombol aksi baris) di sel tabel; font memakai rem (mengikuti Teks Besar). Logika tidak berubah (dikunci tes baru).
- **B22 — riwayat per baris via `rowUid`.** `lib/bookView.ts` `entriesForRow`: bila entri DAN baris sama-sama punya `rowUid`, dicocokkan lewat `rowUid` (tahan penghapusan baris lain yang menggeser posisi); selain itu tetap lewat posisi (data lama). Dipakai panel detail dan laci riwayat per baris (`page.tsx`).
- **B25 — pemilih tema 44×44.** `app/globals.css`: `.rg-seg:not(.v)` tanpa padding dan tanpa border (garis tepi dipindah ke inset-shadow agar tombol penuh 44px TANPA menambah tinggi kontainer), tombol `min-width: 44px`, pil aktif tetap terinset 3px. Varian `.v` (Tabel/Kartu) tidak berubah. **Terukur: tombol 44×44, Topbar tetap 60px (Toast dirancang tepat di 68px, B36) dan tidak meluap di 360/390/768/1280.**
- **B27 — kerangka "memuat".** BARU `app/app/_components/BookSkeleton.tsx` (`BookStatsSkeleton`, `BookToolbarSkeleton`): memakai kelas dan TEKS yang sama dengan aslinya tetapi transparan di atas blok kelabu (`.rg-skt`) sehingga tinggi/lebarnya identik; `aria-hidden`, tanpa kontrol. **Terukur: daftar tidak bergeser (0px) di 360/390/768/1280 × Normal/Besar.**
- **B31 — HTML cetak** (`components/ui/PrintModal.tsx`): `-webkit-print-color-adjust: exact; print-color-adjust: exact` pada `th`, zebra `tr.alt td`, dan `.badge-scope` — header indigo ikut tercetak walau "Background graphics" browser mati.
- **B33 — `ExportModal` tidak bisa ditutup saat Restore SEDANG MENULIS** (panel Restore + `loading` + berkas lolos pratinjau): X, latar, Escape tertahan; X dan "Kembali" nonaktif (`.rg-ib:disabled`). Memeriksa berkas (belum menulis) dan ekspor lain tetap bisa ditutup seperti sebelumnya.
- **B8 — kontras Gelap.** Token baru `--on-accent` (Terang `#FFFFFF`, Gelap `#080A16`): glif putih di atas `--accent` `#8B8DFF` hanya 2,86:1 (kini 6,9:1) — `.rg-op.on .ic` dan `.rg-ck` (centang kartu tema/ukuran teks).
- **B44 — CSS mati dihapus** dari `app/globals.css` (−102 baris): `.font-mono-num`, `.br-input`, `.br-btn-primary`, `.br-btn-ghost`, `.br-toast`, `.cell-editing` (grep memastikan tak ada TSX/HTML/JS yang memakainya); dijaga `lib/final.guard.test.ts`.
- Tidak berubah: semua berkas E1 (18/18 OK), path RTDB, format backup, kontrak props modal, kunci localStorage lama.

### Tes (total 469 → 600, 36 → 41 berkas; tes lama TIDAK diubah — hanya penambahan kasus, satu-satunya baris lama yang berubah adalah impor `APP_VERSION` di `hooks/useSettings.test.ts`)
- Ditambah ke berkas lama: `app/app/page.test.tsx` +11 (B17 sukses/gagal inline & panel, B18, B27, B22), `lib/theme.test.ts` +11 (B1), `lib/bookView.test.ts` +5 (B22), `lib/backupRestore.test.ts` +15 (bentuk backup produksi sintetis; versi, info desa, kunci baris), `components/ui/ExportModal.test.tsx` +9 (B33; kunci baris pada Restore), `components/ui/PrintModal.test.tsx` +2 (B31), `hooks/useSettings.test.ts` +2 (B3).
- BARU: `lib/final.guard.test.ts` 30 (B44 CSS mati, B25, B1 konsistensi warna, B3, B8 kontras, hanya CHANGELOG.md + README.md sebagai .md, tanpa berkas alat uji, identitas I.5), `components/ui/DateInputWithToggle.test.tsx` 9 (B19), `lib/backupRestore.restore.test.ts` 29 (`restoreJSON` dengan RTDB tiruan berstatus: hanya menulis `tableData/{buku}`, kunci baris buku yang dipulihkan, dan `desaInfo`; tidak menyentuh history/sheetLocks/masterHash; seluruh lapisan pertahanan), `components/layout/ThemeColorSync.test.tsx` 4 (B1, salinan meta kedua), `app/login/page.session.test.tsx` 4 (layar "Lanjutkan"/"Ganti Akun" + prefill — tes login lama me-mock `loadSession → null` sehingga cabang ini belum teruji).
- Bukti sebab-akibat: tes B17/B18/B33 dijalankan lebih dulu pada kode Fase 6 (jalur sukses lulus; jalur gagal/klik-ganda/penutupan gagal) lalu pada kode baru (semua lulus).

### Uji kompatibilitas data lama (bagian I)
- **I.1** `_meta.source: "BuRegDes Next"` v1 dan `"Registra Desa"` v1 lolos; versi lebih baru ditolak (tes Fase 2) + kasus bentuk backup produksi (sintetis).
- **I.2** Berkas backup asli (hanya dibaca; Firebase di-mock, tanpa tulis): `valid: true`, tanpa isu, pratinjau = isi berkas — A1 10, A2 5, A3 1, A4 27, A5 10, A6 180 baris (233) dan 192/192 kunci baris sah; `restoreJSON` menulis tepat 8 operasi: `data/2026/tableData/A1…A6`, satu `update` pada `data/2026/lockedRows` (192 kunci), dan `desaInfo`. Diuji juga end-to-end di browser terhadap RTDB tiruan (lihat "Verifikasi sebelum deploy").
- **I.4** berkas E1 18/18 OK (`sha256sum -c`). **I.5** `brTheme` `dark`/`light`/`auto` dihormati, tanpa nilai → Gelap, `brViewMode`/`brUser` tidak dihapus (diuji di browser); layar "Lanjutkan" teruji; `manifest.id`/`start_url` `/` dan cache `registra-v21` dijaga tes. **I.3/I.6 (data nyata, perangkat)** → daftar uji pemilik di bawah.

### QA visual (harness mock + Playwright; 390 dan 1280 × Terang dan Gelap, dibandingkan dengan `registra-desa-prototype.html`)
Login, Beranda, buku (tabel, kartu, memuat, kosong, galat), panel detail, modal Export (+ pratinjau Restore), Cetak, laci Riwayat, keypad PIN, dialog hapus, Pengaturan (4 tab), laci Sidebar HP: tata letak, warna, dan hierarki cocok. Selisih yang disengaja (keputusan terdokumentasi): tanpa kartu "Data lengkap %"/chip "Belum lengkap" (K2), ubin Beranda 2 kolom di HP (B42), grafik dengan catatan "tanpa tanggal terbaca". Audit otomatis di semua layar: tanpa overflow horizontal, tanpa teks <12px, tanpa galat konsol. Target sentuh <44px yang tersisa: tombol aksi baris 36×36 (sesuai spec F), "Ciutkan sidebar" 36px (khusus desktop), kotak cari 42px di kontainer 44px.

### Kinerja tabel (B23) — diukur, tidak dibangun virtualisasi
Build produksi, data sintetis, Chromium; throttle CPU 4× ≈ HP kelas menengah. 180 baris (= buku terbesar produksi, A6): render 0,23–0,30 dtk (1×) / 0,86–0,93 dtk (4×), gulir 60fps (1×); tabel 4×: median 33ms/frame. 600 baris: 0,8–0,9 dtk (1×) / 3,1–3,8 dtk (4×); tabel 4× gulir ±12fps. Kesimpulan: aman untuk ukuran data sekarang; tinjau virtualisasi bila ada buku >±400 baris di perangkat lambat.

### Disposisi BACKLOG-FINAL (B1–B46)
- **Dikerjakan:** B1, B3, B8 (kontras `--on-accent`; reduced-motion global diperiksa: animasi kerangka mati), B17, B18, B19, B22, B25, B27, B31, B33, B44. Tercatat sudah selesai sebelumnya: B9, B11, B12, B36.
- **K2/B4 SELESAI — tidak dibangun:** chip/filter "Belum lengkap" dan kartu "Data lengkap %" tidak ada (tanpa isian wajib); tes penjaga tetap.
- **Diukur/diperiksa, tanpa perubahan:** B23 (angka di atas), B28 (Toast di atas, kartu mengikuti tema — terlihat benar di Terang dan Gelap), B35 (judul panjang dipotong sesuai desain; cek dengan font asli), B37 (teks keypad 16:1; batas tombol tipis sengaja), B15, B16.
- **Dibiarkan sesuai default:** B13 (opsi a: K9 apa adanya — tiap desa memakai origin sendiri; RISIKO: perangkat yang dipakai bergantian untuk beberapa desa di satu origin menampilkan desa terakhir di layar login), B20, B21, B26, B29, B30, B32, B38, B41, B42, B45, B46.
- **Masuk daftar uji pemilik:** B2, B6, B7, B10, B14, B24, B34, B39, B40, B43 (lihat di bawah).

### Batasan dan temuan pada rilis 2.0.0 (riwayat — status terkini ada di "Rilis 2.0.1" paling bawah)
> **Pembaruan Fase 8:** butir kunci bergeser, "+ Tambah baris" saat terkunci, serta selisih ubin Beranda, ikon Export, dan pratinjau Cetak sudah ditangani (lihat "Fase 8"). Teks di bawah dibiarkan sebagai catatan riwayat.

- **Kunci baris berbasis INDEKS baris (warisan v1.x, hook E1) — menghapus baris di atas baris terkunci menggeser nomor baris tetapi kunci tidak ikut:** terukur pada RTDB tiruan (hapus No. 3 → kunci yang tadinya di baris ke-5 kini menempel di baris tetangganya). Baris terkunci sendiri tidak bisa dihapus. Perbaikan butuh pergeseran kunci saat hapus (di luar E1) — belum dikerjakan; usulan rilis 2.0.1.
- **"+ Tambah baris" tetap aktif saat buku A.1–A.4 terkunci global** (sama dengan prototype; sel dan panel memang terkunci). Mohon dipastikan ini sesuai kebiasaan v1.x.
- **Selisih tampilan terhadap prototype yang disengaja:** kartu "Data lengkap %" dan chip "Belum lengkap" tidak ada (K2 — dibatalkan pemilik); ubin Beranda 3 kolom ≥700px dan 2 kolom di HP (B42; prototype `auto-fill`); kontrol 44px (prototype 36–40px); font minimal 12px (prototype ada 9–11px); relock tanpa sheet konfirmasi; modal Cetak memakai pratinjau kertas A4 mini dan blok Kop Surat (Fase 5, disetujui; prototype menampilkan tabel mini); ikon pilihan modal Export berwarna per jenis.
- **Antrean Toast:** setelah toast error, toast sukses saat mencoba lagi baru tampil setelah toast error selesai (3 dtk bawaan) — perilaku Fase 5, tidak diubah.
- Lint: 1 warning bawaan (`no-page-custom-font`, `app/layout.tsx`) — mengganti cara memuat font berisiko mengubah pemuatan font di seluruh aplikasi.
- `package-lock.json` kini memuat Next 16.4.5 dan nomor versi root 2.0.1 (sebelumnya nomor root lama).
- `public/icons/icon-1024.png` (ada di zip ikon) tidak dimasukkan ke repo — arsip, tidak dirujuk manifest.

### Tindak lanjut setelah tinjauan pemilik (sebelum deploy)
- **README:** judul menjadi "Registra Desa" (+ catatan "sebelumnya bernama BuRegDes Next"); riwayat versi lama tidak diubah.
- **Restore memulihkan kunci baris** (`lib/backupRestore.ts`): kunci `data/{tahun}/lockedRows` (`{buku}__{indeks}` = true) milik buku yang dipulihkan. Kunci LAMA pada buku-buku itu diganti kunci backup (backup = snapshot); kunci buku lain tidak disentuh; ditulis dengan `update()` berpatch per-kunci (tidak menimpa perubahan kunci buku lain yang bersamaan). Kunci yang menunjuk buku/baris yang tidak ada di file dilewati dengan peringatan berhitung. Gagal menulis kunci TIDAK membatalkan data buku yang sudah tertulis — hasil melaporkan `lockedRowsFailed` dan pesan UI meminta kunci dipasang ulang manual. `ValidationResult.lockedCount` (opsional) membuat pratinjau Restore menampilkan baris "Kunci Baris — N dipulihkan"; pesan hasil menambahkan "N kunci baris dipulihkan." (tanpa kunci, tampilan dan pesan persis seperti sebelumnya).
- **Lapisan pertahanan `restoreJSON` diperketat:** (1) berkas yang tidak `valid` — isu level error APA PUN, termasuk versi lebih baru, atau tak ada buku yang bisa dipulihkan — ditolak seluruhnya SEBELUM menulis apa pun (sama dengan keputusan tombol konfirmasi UI; sebelumnya hanya bila error DAN tak ada buku); (2) `_meta.version` harus bilangan bulat ≥ 1 (0, negatif, pecahan → error); (3) tahun target harus 4 digit; (4) `desaInfo` hanya diterima bila semua nilainya primitif (objek/array bersarang → peringatan, tidak ditulis). Tidak ada perubahan format backup, path RTDB, maupun berkas E1.
- **Kesamaan prototype (CSS saja):** blok judul halaman buku di HP setinggi 80px dengan isi di tengah dan h1 maks. 2 baris (sebelumnya seluruh isi halaman buku ±31px lebih rapat di 390px); hero Beranda memakai ukuran yang sama di semua lebar (sebelumnya diperbesar di ≥700px: padding 26/28/24 dan h1 2,4rem → kini 22/20/20 dan 2rem, teks .9rem); judul seksi Beranda 1,05rem; teks isian tebal 800 .95rem; label navigasi Sidebar .88rem; label tombol Cetak/Export Sidebar .75rem. Dijaga `lib/final.guard.test.ts`.

### Verifikasi sebelum deploy 2.0.0 (harness; TIDAK menggantikan uji pemilik)
- **Hook asli di atas RTDB tiruan di memori** (semantik inti RTDB: array padat, `null` menghapus, `push` berurutan, `runTransaction`, `limitToLast`, `.info/connected`; hanya `useAuth` yang di-mock) — dijalankan di Chromium: 68 cek skenario lulus pada build dev (sebelum penyesuaian CSS akhir) dan pada build PRODUKSI dari kode final, tanpa error/peringatan konsol (termasuk hidrasi); pengecekan B1/B8/B17/B18/B19/B25/B27/B33 di harness mock juga diulang pada kode final. Cakupan: Beranda (total, terkunci, aktivitas), tambah/edit inline/edit panel/hapus baris, riwayat tertulis dan tampil, kunci baris dan kunci buku dengan PIN (PIN salah ditolak), pencarian + filter, Pengaturan (Info Desa tersimpan; `tahun` tidak berubah), ganti tahun (data 2027 terpisah dari 2026), unduh Excel dan PDF, unduh Backup JSON, kegagalan tulis (toast, editor tetap terbuka, bisa coba lagi), alur HP 390px (kartu, panel, laci Sidebar, Restore sheet), Teks Besar tanpa overflow.
- **Restore berkas produksi asli** ke RTDB tiruan (hanya di memori): tiap sel dari 233 baris, 192 kunci baris, dan `desaInfo` identik dengan berkas; UI buku A.6 menampilkan 180 baris dengan 167 terkunci.
- **Kesamaan prototype:** 12 layar × 390/1280 × Terang/Gelap dari data yang identik dengan prototype dibandingkan lewat peta selisih piksel dan pengukuran gaya terhitung (font, padding, radius, warna) untuk semua kelas berpasangan; semua selisih yang tersisa adalah keputusan terdokumentasi (lihat "Batasan dan temuan").

## Fase 8 — Penyelarasan & perbaikan lanjutan (kunci bergeser, tambah baris saat terkunci, selisih prototype, rilis 2.0.1)

### Apa yang berubah
- **WP-A1 · Kunci baris ikut bergeser saat baris dihapus (D1).** `deleteRow` (hook E1, tidak diubah) memadatkan array baris, tetapi peta `data/{tahun}/lockedRows` (`{buku}__{indeks}`) tidak ikut — kunci `A1__4` menempel pada baris tetangga. Berkas baru `lib/lockShift.ts`: `shiftLocksAfterDelete` / `needsLockShift` (murni) dan `applyLockShiftAfterDelete` (satu `runTransaction` pada `data/{tahun}/lockedRows`). `handleDeleteConfirm` (`app/app/page.tsx`) memanggilnya SESUDAH `deleteRow` sukses: kunci baris yang dihapus dibuang, kunci indeks lebih besar turun satu, kunci indeks lebih kecil dan kunci buku lain/bentuk kunci asing tidak disentuh, hasil kosong → `null` (seperti `toggleRowLock`). Indeks yang dipakai = POSISI baris di daftar penuh (sama dengan indeks kunci), bukan angka `_id` mentah — sama pada data normal, lebih benar bila ada celah. Gagal menggeser → baris tetap terhapus, toast peringatan "Baris dihapus, tetapi kunci baris gagal disesuaikan — periksa kunci baris" (5 dtk) dan `log.error`. Path RTDB dan format kunci tidak berubah.
- **WP-A2 · "+ Tambah baris" saat A.1–A.4 terkunci global (D2: nonaktifkan).** `AddRowBar` mendapat prop `disabled` (+ `title` "Buka kunci untuk menambah baris"); bar tabel, bar kartu, dan "Tambah Baris Pertama" (kelas baru `rg-addfirst` agar `.rg-btn` lain tidak berubah) nonaktif saat `isBookLocked`; `handleAddEmptyRow` punya penjaga cadangan. Hanya gaya redup — ukuran dan tata letak tetap. Kunci per-baris, A.5/A.6, dan perilaku saat pencarian aktif tidak berubah.
- **WP-B1 · Ubin Beranda (D3 opsi c).** ≥700px: `repeat(auto-fill, minmax(200px, 1fr))` (4 kolom di 1280px, 3 di 768/1024px); HP tetap 2 kolom.
- **WP-B2 · Warna ikon modal Export (D5).** Excel/PDF/Backup memakai ubin indigo seragam (seperti prototype); hanya Restore tetap amber. Nada `.ic.ok`/`.ic.dg` dihapus dari `ExportModal` dan CSS.
- **WP-B3 · Pratinjau kertas modal Cetak (D4 opsi b, hibrida).** Struktur Fase 5 dipertahankan (kop, judul, kode/TA, lencana filter, maks. 5 baris, jumlah baris); judul buku, header kolom (No + kolom judul) dan 3 baris pertama cakupan kini TEKS NYATA (`pickTitleColumn`), dirender sebagai teks React (bukan `innerHTML`), font ≥12px; sisa (hingga 5) tetap garis penanda; 0 baris → "Tidak ada baris". **Revisi atas permintaan pemilik (judul terpotong):** judul diberi lebar penuh kertas dan dibungkus maks. 2 baris (CSS `line-clamp`, teks lengkap tetap di DOM, kata tanpa spasi dipecah `overflow-wrap: anywhere`); kolom tanggal dihapus dari pratinjau (tanggal tetap ada di dokumen cetak). Terukur di 360/390/1280px dengan judul 100+ karakter dan kata tanpa spasi: ≤2 baris, tanpa overflow horizontal, footer kertas tetap terlihat. Pratinjau mengikuti cakupan (Semua Baris ↔ Hasil Filter). HTML cetak tidak berubah.
- **WP-B4 · Mikro-paritas (D8) — hanya yang selisihnya nyata dan aman:**
  - **T1** lapisan gelap modal `.rg-ov`: alfa .55 → .6 lewat token baru `--overlay-modal` (prototype memakai .6 untuk modal dan .55 untuk scrim laci; `--overlay-bg` dan scrim laci Sidebar tidak berubah).
  - **T2** `.rg-note` di panel Pengaturan: netral (teks sekunder, tanpa garis tepi aksen, padding 12px 14px, radius 14px, ikon beraksen) — hanya di `.rg-spn`; `.rg-note` di modal/grafik tidak berubah. Kontras teks terukur 7,4:1 di Gelap dan Terang.
  - **T3** presence di HP ≤479px: maks. 3 avatar (sebelumnya 2; "+N" tersembunyi di HP, daftar lengkap tetap di popover). Terukur di 360/390/430px: Topbar tetap 60px, tanpa overflow horizontal, judul tidak terpotong.
- **WP-C (K2 kelengkapan data): tidak dibangun** — slot D6 kosong → default, lalu ditegaskan pemilik: tidak diperlukan (aplikasi tidak butuh semua kolom wajib terisi). Kartu "Data lengkap %" dan chip "Belum lengkap" tetap tidak ada.
- **WP-E · Upgrade Next.js 16.3.0 → 16.4.5 (permintaan pemilik, rilis stable terbaru per 2026-11-09; 16.4.5 rilis 2026-11-03).** `npm install next@16.4.5 eslint-config-next@16.4.5 --save-exact` — hanya `package.json` (2 baris) dan `package-lock.json` yang berubah: 15 paket (keluarga `next`/`@next/*`, `eslint-config-next`, `sharp` 0.35.3 → 0.35.5, `@swc/helpers`, `fastq`; nomor versi root lockfile ikut menjadi 2.0.1); tidak ada paket ditambah/dihapus; `next.config.ts` dan kode aplikasi TIDAK berubah; React (19.2.4) tidak diubah (peer Next `^19.0.0`; runtime App Router memakai React bawaan Next: 19.3.0-canary 20261002, sebelumnya 20260731). `npm audit`: advisory untuk `next` (13: 5 critical, 2 high, 5 moderate, 1 low; versi terdampak ≥16.0.0 hingga ≤16.4.0 — mis. RCE tanpa autentikasi pada Image Optimization API dan `use cache`, DoS Server Actions, SSRF Image Optimization) dan `sharp` (2 high) **hilang seluruhnya**; jumlah paket bertemuan 28 → 26 (critical 3 → 2, high 11 → 10; sisanya paket lain: alat dev/uji dan dependensi transitif Firebase/jsPDF/xlsx — di luar lingkup perubahan ini). Node minimum tetap `>=20.9.0`. **Ini mengubah berkas E1 `package-lock.json` (dan dependensi di `package.json`) — atas permintaan eksplisit pemilik.**
- **WP-D · Rilis.** Versi 2.0.1 di `package.json` dan fallback `APP_VERSION` (`hooks/useSettings.ts`); README entri v2.0.1; CHANGELOG ini. `public/sw.js` tidak diubah (strategi Network First — CSS/JS baru langsung terambil; cache tetap `registra-v21`).

### Tes (total 600 → 673, 41 → 43 berkas)
Setiap perubahan diawali tes yang GAGAL pada kode Fase 7 (WP-A1: 4 dari 5 tes halaman + impor `lockShift`; WP-A2: 6; WP-B2: 6; WP-B1: 1; WP-B3: 9; WP-B4: T1 2, T2 2, T3 1; versi: 5), lalu kode. Penambahan: `lib/lockShift.test.ts` +21 (baru), `app/app/_components/AddRowBar.test.tsx` +5 (baru), `app/app/page.test.tsx` +13, `components/ui/ExportModal.test.tsx` +6, `components/ui/PrintModal.test.tsx` +11, `lib/final.guard.test.ts` +17. **Tes lama TIDAK diubah, kecuali kasus versi yang memang menguji perilaku yang diubah (dilaporkan):** `hooks/useSettings.test.ts` (2 baris: judul dan nilai versi 2.0.0 → 2.0.1) dan `lib/final.guard.test.ts` (3 baris: judul, nilai versi, dan "Registra Desa 2.0.1" di judul CHANGELOG). `page.test.tsx`, `ExportModal.test.tsx`, `PrintModal.test.tsx` hanya ditambah (di `page.test.tsx` ada `vi.mock('@/lib/lockShift')` yang berlaku untuk seluruh berkas agar tes hapus lama tidak menyentuh Firebase).

### Disposisi keputusan pemilik (slot kosong → default HANDOFF-FASE-8 bagian 6)
D1 dikerjakan · D2 nonaktifkan · D3 opsi (c) · D4 opsi (b) · D5 samakan prototype · D6 tidak dibangun (ditegaskan pemilik) · D7 2.0.1 — belum dideploy, jadi upgrade Next dan perbaikan judul pratinjau masuk 2.0.1 tanpa menaikkan versi (bila 2.0.1 sudah terlanjur dideploy, rilis ini dinomori 2.0.2: ubah `version` di `package.json`, `hooks/useSettings.ts`, README, CHANGELOG) · D8 dikerjakan (T1–T3).

### Hal yang dilaporkan (tidak diubah / tidak diselidiki)
- Menghapus baris lalu menggeser kunci adalah DUA langkah (jendela milidetik antara keduanya). Bila peramban ditutup/offline tepat di antaranya, kunci bisa belum bergeser — periksa kunci baris (ikon gembok) setelah hapus yang menampilkan peringatan. Alternatif transaksi tunggal pada `data/{tahun}` ditolak (mengunduh seluruh tahun).
- Sisa temuan `npm audit` (26 paket, di luar `next`/`sharp`) tidak diubah: berasal dari alat dev/uji (vitest, vite, typescript-eslint, dll.) dan dependensi transitif (Firebase, jsPDF, `xlsx`). Memperbaikinya = pekerjaan terpisah.
- Harness H-MOCK lama `q7c.py` (B17 toast "Perubahan tersimpan" dan klik `.rg-ov.ct` saat Restore) gagal dengan hasil IDENTIK pada kode Fase 7 dan Fase 8 (17–18 cek lulus; penyebab belum diselidiki) — bukan regresi Fase 8. Skenario setara (kegagalan tulis, Restore) dicakup H-RTDB q8b/q8c, yang lulus.

### Verifikasi Fase 8 (harness; TIDAK menggantikan uji pemilik)
- Ekstrak bersih zip repo: `npm ci` → lint (0 error + 1 warning bawaan) → 673 tes lulus (43 berkas) → `npm run build` (Next 16.4.5 Turbopack, env Firebase dummy, 6 rute, tanpa peringatan baru).
- Hook asli di atas RTDB tiruan, build PRODUKSI **Next 16.4.5**, konsol bersih: `q8a` 18 cek (S6 diperluas: kunci mengikuti baris yang sama, `A1__4` → `A1__3`, hapus baris terakhir dan baris pertama; pada kode Fase 7 empat cek S6 itu GAGAL), `q8b` 23 (S7 diperluas: tombol tambah nonaktif saat terkunci, aktif lagi setelah PIN), `q8c` 18, `q8d` 18, `q8t` 24 (T1–T3, kolom ubin 390/768/1024/1280, isi pratinjau Cetak), `q8pv` 4 (judul panjang di pratinjau Cetak, 360/390/1280px) — 0 gagal. H-MOCK: `q7a` 16, `q7d` 2, `q7h` 7 lulus.
- Paritas prototype (`compare_shots.py`, 48 pasang tangkapan): selisih rata-rata **15,91** (batas ≤ 18,29).

### Identifier dan perilaku yang sengaja tetap
Berkas E1 (17 dari 18 checksum cocok — satu-satunya yang berubah `package-lock.json`, atas permintaan upgrade Next), path RTDB, format backup, kunci localStorage, dependensi selain `next`/`eslint-config-next`, `package.json#name`; kontrol 44px dan font ≥12px, relock tanpa sheet, laci Sidebar `inert`, antrean Toast, lint 1 warning (`no-page-custom-font`), B13/B20/B21/B26/B29/B30/B32/B38/B41/B45/B46.

## Rilis 2.0.1 — batasan, checklist deploy, uji pemilik

### Batasan dan temuan yang diketahui
- **Kunci baris berbasis INDEKS (warisan v1.x, hook E1):** sejak 2.0.1 hanya penghapusan baris yang menyesuaikan kunci (aplikasi tidak punya fitur sisip/urut). Penyesuaian terpisah dari penghapusan (lihat "Hal yang dilaporkan", Fase 8).
- **Selisih tampilan terhadap prototype yang disengaja:** kartu "Data lengkap %" dan chip "Belum lengkap" tidak ada (K2); kontrol 44px (prototype 36–40px); font minimal 12px (prototype ada 9–11px); relock tanpa sheet konfirmasi; modal Cetak memakai pratinjau kertas A4 mini + blok Kop Surat (Fase 5, disetujui) dengan isi teks nyata hanya 3 baris pertama; presence HP maks. 3 avatar.
- **Antrean Toast:** setelah toast error, toast sukses saat mencoba lagi baru tampil setelah toast error selesai (3 dtk bawaan) — perilaku Fase 5.
- Lint: 1 warning bawaan (`no-page-custom-font`, `app/layout.tsx`) — mengganti cara memuat font berisiko mengubah pemuatan font di seluruh aplikasi.
- `package-lock.json` (E1) masih bernomor versi root lama; `npm ci` tetap lolos.
- `public/icons/icon-1024.png` (ada di zip ikon) tidak dimasukkan ke repo — arsip, tidak dirujuk manifest.

### Checklist deploy GitHub → Vercel (bagian K)
Pilih SATU jalur sesuai status produksi Anda:
- **A. Produksi masih v1.x / 2.0.0 belum pernah di-deploy:** satu rilis 2.0.1 (nama branch di bawah).
- **B. 2.0.0 sudah ada di Vercel:** pakai langkah yang sama; commit-nya menjadi pembaruan PATCH (lihat pesan commit B).

```bash
# 1. branch baru (jangan langsung ke main)
git checkout -b redesain-registra-desa          # jalur B: git checkout -b fase-8-penyelarasan
# 2. timpa isi repo dengan registra-desa-repo-FASE8.zip (hapus berkas lama yang tidak ada lagi), tanpa .git/node_modules/.env.local
unzip registra-desa-repo-FASE8.zip -d /tmp/rd && rsync -a --delete --exclude .git --exclude node_modules --exclude .next --exclude '.env*' /tmp/rd/registra-desa/ ./
git status        # tinjau: berkas E1 tidak boleh muncul sebagai berubah — KECUALI package-lock.json (Next 16.4.5; memang berubah)
# 3. verifikasi lokal (butuh .env.local berisi NEXT_PUBLIC_FIREBASE_* — dummy cukup untuk build)
npm ci && npm run lint && npm run test && npm run build && npm run dev
# 4. commit + push → Vercel membuat Preview Deployment otomatis
git add -A
git commit -m "feat: redesain UI + rebrand Registra Desa 2.0.1 (tanpa perubahan data)"          # jalur A
# git commit -m "fix: kunci baris ikut bergeser saat hapus; tambah baris nonaktif saat terkunci; penyelarasan UI (2.0.1)"   # jalur B
git push -u origin HEAD
```
5. Vercel → Settings → Environment Variables: `NEXT_PUBLIC_FIREBASE_{API_KEY,AUTH_DOMAIN,DATABASE_URL,PROJECT_ID,STORAGE_BUCKET,MESSAGING_SENDER_ID,APP_ID}` terisi untuk lingkungan **Preview** (bukan hanya Production).
5b. Vercel → Settings → General → **Node.js Version**: 20.x atau lebih baru (disarankan 22.x) — Next 16.4.5 mensyaratkan Node ≥ 20.9.0 (sama seperti 16.3.0).
6. Firebase Console → Authentication → Settings → **Authorized domains**: tambahkan domain Preview Vercel (tanpa ini login Preview gagal `auth/unauthorized-domain`; `localhost` sudah diizinkan).
7. **Preview memakai database yang SAMA dengan produksi — semua uji tulis = data nyata.** Sebelum uji tulis APA PUN: Export → Backup JSON dari produksi; uji tulis hanya di tahun uji kosong (mis. TA 2099) atau proyek staging; JANGAN uji Restore di tahun berjalan.
8. Setelah QA lulus: merge ke `main` → Vercel deploy Production otomatis.
9. Pascadeploy: buka produksi di jendela baru + hard refresh; versi di Sidebar/Pengaturan = 2.0.1; DevTools → Application → Manifest & Service Worker (cache `registra-v21` aktif, `buregdes-v20` terhapus). Pengguna iOS: hapus PWA lama lalu "Tambahkan ke Layar Utama" lagi (ikon + gaya bar status).
10. Rollback: Vercel → Deployments → deployment sebelumnya → Promote/Instant Rollback, atau `git revert`. Data aman karena tidak ada perubahan skema.

### Hanya bisa diuji pemilik (perangkat / Firebase / font nyata — TIDAK diklaim lulus)
- **Kunci bergeser saat hapus (BARU, Firebase nyata, tahun uji/staging):** kunci beberapa baris (mis. baris 2 dan 5), hapus baris 1 → kunci pindah ke baris yang SAMA (kini No. 1 dan 4) di dua perangkat; hapus baris di bawah semua kunci → kunci tetap; coba saat sinyal buruk (peringatan "periksa kunci baris" bila gagal). Terverifikasi hanya di RTDB tiruan.
- **Tambah baris saat terkunci (BARU):** kunci buku dengan PIN → tombol "Tambah baris" redup/tak bisa diklik; buka dengan PIN → aktif lagi (A.1–A.4; A.5/A.6 selalu aktif).
- **Upgrade Next 16.4.5 (BARU):** di Preview, buka login, Beranda, satu buku, Pengaturan; logo di Sidebar/login tampil (memakai `next/image`); konsol browser (DevTools) tanpa galat/peringatan hydration; tambah/edit/hapus baris di tahun uji; di perangkat yang sudah memasang PWA, tutup-buka aplikasi (atau hapus-pasang ulang bila tampilan lama menempel).
- **Presence HP (BARU):** 360/390px dengan ≥3 pengguna online di perangkat nyata + font asli — 3 avatar, Topbar tidak terhimpit.
- **B2 iPhone:** hapus PWA lama, pasang ulang; cek ikon, `statusBarStyle: black`, splash; DevTools → Manifest/Service Worker; uji ikon maskable di maskable.app.
- **B6/K5 Firebase staging/produksi:** `/app`, `/app/beranda`, `/app/settings` — angka kisi buku Sidebar = jumlah baris sebenarnya; grafik Beranda; aktivitas terbaru; simpan Info Desa (nilai `desaInfo.tahun` di RTDB tidak berubah); tambah/edit/hapus baris, kunci baris/buku, PIN 4–6 angka + master, riwayat, presence "online" (dua perangkat).
- **Restore dengan data nyata:** di tahun uji/staging — pratinjau = isi berkas (jumlah baris dan jumlah kunci baris) → konfirmasi → jumlah baris dan kunci sama dengan berkas.
- **B14 font asli** (Bricolage Grotesque, Plus Jakarta Sans, JetBrains Mono): cek lebar teks label kisi buku, wordmark, Topbar 360px, pratinjau kertas Cetak (judul terpanjang; teks nyata 12px).
- **B24 Safari/iOS:** kolom beku `position: sticky` di tabel `table-layout: fixed`, pemilih tanggal, kerangka memuat. **B34:** keypad PIN (ketukan cepat, `inputMode="none"`).
- **B1 bar browser:** Android Chrome/iOS Safari — warna bar mengikuti Terang/Gelap dan, di mode Otomatis, ikut saat tema sistem berganti.
- **B10:** `offline.html` + Service Worker pada build final (DevTools → Offline → buka rute; lencana).
- **B39/B43/B32/B38 (ukuran dan jumlah unduhan):** DevTools → Network (WS frames)/Firebase Usage — unduhan `history` saat Beranda dibuka, jumlah listener, jalur `data/{tahun}/tableData`. Jangan ubah desain tanpa angka.
- Cetak/PDF/Excel di perangkat + printer nyata (B31: uji dengan "Background graphics" browser mati).


---

# Riwayat BuRegDes Next v1.x (perbaikan audit; digabung ke 2.1.0)

Skema versi: [Semantic Versioning](https://semver.org/lang/id/). Sumber kebenaran
nomor versi = `package.json`.

### v1.4.0 — 2026-12 — Nomor terbaca di HP, kunci semua baris, sub-nomor (a, b, c)

- **Kolom No terpotong di HP** ("200" tampil "2…"): lebar kolom 52px terlalu sempit untuk
  3 digit (butuh ±53px). Kolom No kini 76px, rata tengah, padding sempit, dan tidak pernah
  dipotong "…" — cukup untuk "1000aa".
- **Kunci Semua Baris** (Pengaturan → Keamanan): mengunci setiap baris di semua buku A.1–A.6
  untuk tahun aktif dalam satu operasi atomik; baris lama tanpa `rowUid` diberi `rowUid`
  dulu; kunci lama berbasis posisi dibersihkan. Tidak perlu mengunci satu per satu.
- **Sub-nomor (200a, 200b, …)**: tombol "Tambah baris sub-nomor" di toolbar buku → isi nomor
  (mis. 200) → baris `200a` disisipkan tepat di bawah kelompok nomor 200; berikutnya `200b`,
  dst. (a–z). Label baris lain tidak berubah. Menghapus baris tetap menomori ulang: sub-nomor
  ikut nomor utamanya (hapus No. 1 → `2`/`2a` menjadi `1`/`1a`); bila baris utama dihapus,
  sub-nomor pertama naik menjadi baris utama. Urutan: 200 < 200a < 200b < 201.
  Baris biasa berikutnya memakai angka utama terbesar + 1 (bukan jumlah baris).

### v1.3.0 — 2026-12 — Audit menyeluruh: integritas data, riwayat, keamanan dependensi, PWA

**Integritas data & kunci**
- **Kunci baris kini berdasar `rowUid`** (bukan posisi). Sebelumnya menghapus satu
  baris menggeser semua kunci di bawahnya (kunci “pindah” ke baris lain), dan
  mengunci dari tampilan hasil pencarian bisa mengunci baris yang salah. Kunci lama
  dimigrasikan otomatis sekali jalan. Penulisan per-kunci (tidak lagi baca-ubah-tulis
  seluruh peta) sehingga dua perangkat tak saling menimpa. PIN/master/skema login
  **tidak diubah**.
- **Edit sel bersifat atomik per baris** (transaksi + verifikasi `rowUid`) — edit ke
  baris yang sudah bergeser/terhapus di perangkat lain ditolak dengan pesan jelas,
  bukan menimpa baris lain.
- Backfill `rowUid` untuk data lama dilakukan atomik (transaksi seluruh array).
- **Restore backup**: wajib tahun yang sama, otomatis mengunduh backup pengaman
  sebelum menimpa, ditulis dalam SATU `update` atomik (tidak ada keadaan setengah
  jadi), `desaInfo` disanitasi.
- Tulis saat offline: bila server belum mengakui dalam 8 dtk, pengguna diberi tahu
  “belum terkirim” dan ada peringatan sebelum menutup tab.

**Riwayat / audit**
- Jalur baru `audit/{tahun}/{buku}` + `auditRow/{tahun}/{buku}/{rowUid}`: mencatat
  edit (nilai lama → baru), tambah, hapus (dengan salinan baris → bisa **Dipulihkan**),
  dan restore backup. Riwayat per tahun & per baris yang benar (sebelumnya memilih
  60 entri dari indeks baris tertinggi dan tidak dipisah per tahun).
- `/history` lama tetap dibaca (read-only, ditandai “riwayat lama”).

**Keamanan & rantai pasok**
- Upgrade Next.js 16.5.3 (menutup advisory critical/high), Firebase 12.19, jspdf-autotable 5.
- `xlsx` (SheetJS 0.18.5, advisory high tanpa perbaikan di npm) diganti
  `write-excel-file`; sel teks diberi format Text (cegah injeksi rumus).
- Header keamanan: nosniff, Referrer-Policy, Permissions-Policy, CSP minimal yang
  ditegakkan (frame-ancestors/base-uri/object-src/form-action) + CSP penuh mode
  **Report-Only**.
- Font di-host sendiri (tanpa Google Fonts).
- CI GitHub Actions (tsc, eslint, vitest, build) + Dependabot.

**UX / PWA / aksesibilitas**
- Login tidak lagi menampilkan nama desa hardcode (cache lokal → env `NEXT_PUBLIC_DESA_*`).
- Modal Export/Cetak bisa dibuka dari halaman mana pun dan pada semua kondisi
  (memuat/kosong/gagal); tidak lagi lewat `window` event.
- Buku & tahun aktif diingat antar sesi.
- Export Excel “semua buku” mengambil data sekali saat dipakai (sebelumnya 6 listener
  permanen); kartu tidak lagi O(n²).
- Service Worker v21: `offline.html` hanya untuk navigasi, hanya cache respons 200
  same-origin, batas jumlah entri.
- Dialog: focus trap, Escape, role/aria; tombol ikon berlabel; font ≥ 11px;
  `prefers-reduced-motion`; zoom tidak lagi dikunci di offline.html.
- `error.tsx` / `global-error.tsx`; satu `AuthProvider` (satu listener auth).

**Tidak diubah (disengaja)**: hash PIN/master sederhana, sesi unlock di localStorage,
skema simpan sandi terenkripsi + “Lanjutkan”, `database.rules.json`.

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