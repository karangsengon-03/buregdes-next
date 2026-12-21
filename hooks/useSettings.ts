// ─────────────────────────────────────────────
// BuRegDes Next — useSettings hook (Session 6, Fixed)
// Bundle state pengaturan aplikasi:
// - Info Desa (via useDesaInfo)
// - Tahun aktif (via useApp)
// - App version / about
// ─────────────────────────────────────────────

import { useApp }      from '@/contexts/AppContext'
import { useDesaInfo } from '@/hooks/useDesaInfo'
import { YEARS }       from '@/constants/books'

// package.json "version" adalah SATU-SATUNYA sumber kebenaran untuk versi
// aplikasi — lihat next.config.ts (di sana version dibaca dari package.json
// dan disuntikkan sebagai env var ini saat build). JANGAN hardcode angka
// versi di sini atau di tempat lain manapun; ubah package.json lalu build
// ulang. Fallback '1.3.0' HANYA untuk kasus dev-server sangat awal sebelum
// next.config.ts sempat jalan sekali — di production/build normal env var
// ini selalu terisi dari package.json.
export const APP_VERSION = process.env.NEXT_PUBLIC_APP_VERSION || '1.3.0'
export const APP_NAME    = 'BuRegDes Next'
export const APP_DESC    = 'Buku Register Administrasi Desa Digital'

// Gunakan YEARS dari constants (string[]) agar konsisten dengan activeYear: string
export function getAvailableYears(): string[] {
  return YEARS
}

export interface UseSettingsReturn {
  // Info desa
  desaInfo:        ReturnType<typeof useDesaInfo>['desaInfo']
  desaStatus:      ReturnType<typeof useDesaInfo>['status']
  updateDesaInfo:  ReturnType<typeof useDesaInfo>['updateDesaInfo']
  isDesaComplete:  boolean

  // Tahun aktif — string sesuai AppContext
  activeYear:      string
  availableYears:  string[]
  setActiveYear:   (year: string) => void

  // Online status
  isOnline:        boolean

  // Toast helper
  showToast:       ReturnType<typeof useApp>['showToast']
}

export function useSettings(): UseSettingsReturn {
  const { activeYear, setActiveYear, isOnline, showToast } = useApp()
  const { desaInfo, status: desaStatus, updateDesaInfo }   = useDesaInfo()

  const isDesaComplete = Boolean(
    desaInfo.desa &&
    desaInfo.kecamatan &&
    desaInfo.kabupaten &&
    desaInfo.provinsi &&
    desaInfo.tahun
  )

  return {
    desaInfo,
    desaStatus,
    updateDesaInfo,
    isDesaComplete,
    activeYear,
    availableYears: getAvailableYears(),
    setActiveYear,
    isOnline,
    showToast,
  }
}
