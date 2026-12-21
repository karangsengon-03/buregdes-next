'use client'
// ─────────────────────────────────────────────
// Registra Desa — useDesaProfile (BARU, Fase 3 — K9)
// Dua hook, keduanya HANYA untuk tampilan:
//
// - useStoredDesaProfile(): membaca profil desa dari localStorage perangkat
//   (lib/desaProfile.ts). Tanpa RTDB, jadi aman dipakai di layar login
//   (belum terautentikasi) dan di Sidebar/Header (satu sumber untuk semua).
// - useDesaProfileSync(): dipasang SEKALI di shell terautentikasi. Memakai
//   useDesaInfo (E1, hanya dibaca — tidak diubah) lalu menyalin hasilnya
//   ke localStorage setelah data benar-benar dimuat, sehingga login
//   berikutnya bisa menampilkan nama desa tanpa membaca RTDB.
//   Perubahan di Pengaturan ikut tersalin karena useDesaInfo memakai
//   listener onValue. Selama 'loading'/'error' tidak menulis apa pun
//   (nilai bawaan kosong tidak boleh menimpa profil yang sudah tersimpan).
// ─────────────────────────────────────────────

import { useEffect, useSyncExternalStore } from 'react'
import { useDesaInfo } from '@/hooks/useDesaInfo'
import {
  EMPTY_DESA_PROFILE,
  readDesaProfile,
  subscribeDesaProfile,
  writeDesaProfile,
  type DesaProfile,
} from '@/lib/desaProfile'

export function useStoredDesaProfile(): DesaProfile {
  return useSyncExternalStore(subscribeDesaProfile, readDesaProfile, () => EMPTY_DESA_PROFILE)
}

export function useDesaProfileSync(): void {
  const { desaInfo, status } = useDesaInfo()
  const { desa, kecamatan, kabupaten } = desaInfo

  useEffect(() => {
    if (status !== 'ready') return
    writeDesaProfile({ desa, kecamatan, kabupaten })
  }, [status, desa, kecamatan, kabupaten])
}
