# Onboarding desa baru & daftar periksa konsol Firebase

## 1. Buat project Firebase
1. Buat project baru → aktifkan **Realtime Database** (region terdekat) dan **Authentication → Email/Password**.
2. Buat akun pengguna secara manual (Authentication → Users → Add user). **Matikan pendaftaran mandiri** (lihat §3).
3. Salin UID tiap akun yang boleh akses.
4. Rules RTDB: tempel isi `database.rules.json` lalu ganti UID whitelist dengan UID desa tersebut.

## 2. Deploy
1. Buat project Vercel baru dari repo ini.
2. Isi env var sesuai `.env.example` (7 `NEXT_PUBLIC_FIREBASE_*`).
3. Opsional tapi disarankan: `NEXT_PUBLIC_DESA_NAMA`, `NEXT_PUBLIC_DESA_KECAMATAN`, `NEXT_PUBLIC_DESA_KABUPATEN`
   → nama desa tampil di layar login pada perangkat yang belum pernah login. Setelah login pertama,
   nama diambil dari database dan di-cache di perangkat.
4. Login pertama → Pengaturan → isi data desa, set PIN & master password.

## 3. Daftar periksa konsol Firebase (tindakan pemilik project — tidak bisa dilakukan lewat kode)
- [ ] **Authentication → Settings → User actions**: matikan *Enable create (sign-up)* — mencegah orang luar
      membuat akun lewat API key publik.
- [ ] **Google Cloud Console → APIs & Services → Credentials → Browser key**: batasi *HTTP referrers*
      ke domain aplikasi (dan `localhost` bila perlu), dan batasi API ke Identity Toolkit + Realtime Database.
- [ ] **Authentication → Settings → Authorized domains**: hanya domain produksi (+ localhost).
- [ ] **App Check** (reCAPTCHA v3/Enterprise) untuk Realtime Database + Auth — mengurangi penyalahgunaan API key.
- [ ] **Realtime Database → Backups** (atau jadwalkan ekspor rutin) — di luar tombol Backup JSON di aplikasi.
- [ ] **Alert anggaran/kuota** di Google Cloud Billing.
- [ ] Rules di konsol identik dengan `database.rules.json` di repo (whitelist UID).
- [ ] GitHub: aktifkan **branch protection** untuk `main` (wajib CI hijau + review) — pengaturan ini hanya bisa
      diubah pemilik repo.

## 4. Catatan operasional
- Restore JSON hanya menerima backup tahun yang sama dan otomatis mengunduh backup pengaman dulu.
- Riwayat baru ada di `audit/{tahun}/{buku}`; `/history` lama tetap terbaca (read-only).
