// ─────────────────────────────────────────────
// Registra Desa — lib/desaProfile.ts
// Profil desa UNTUK TAMPILAN SAJA (keputusan K9, Fase 3).
//
// Masalah: layar login tampil SEBELUM pengguna terautentikasi, sedangkan
// aturan RTDB (database.rules.json) mewajibkan `auth != null` untuk semua
// pembacaan — jadi `desaInfo` tidak bisa dibaca di login. Kode lama
// menutupinya dengan nama desa hardcode (dilarang oleh K9).
//
// Solusi: setelah pengguna masuk, shell menyalin {desa, kecamatan,
// kabupaten} dari `desaInfo` ke localStorage perangkat (kunci BARU
// `brDesaProfile`); login membacanya. Perangkat yang belum pernah masuk
// tampil netral (tanpa nama desa).
//
// Batasan (aturan mutlak C1/C2):
// - HANYA tampilan. Tidak menyentuh RTDB, `desaInfo`, atau `useDesaInfo`;
//   sumber kebenaran data tetap RTDB.
// - Modul MURNI (tanpa React) supaya mudah diuji; hook-nya ada di
//   hooks/useDesaProfile.ts.
// ─────────────────────────────────────────────

export const DESA_PROFILE_KEY = 'brDesaProfile'

export interface DesaProfile {
  desa: string
  kecamatan: string
  kabupaten: string
}

/** Nilai kosong yang STABIL (satu objek) — aman untuk useSyncExternalStore. */
export const EMPTY_DESA_PROFILE: DesaProfile = Object.freeze({
  desa: '',
  kecamatan: '',
  kabupaten: '',
})

const str = (v: unknown): string => (typeof v === 'string' ? v.trim() : '')

/** Toleran: menerima objek apa pun; kolom bukan-string menjadi ''. */
export function parseDesaProfile(raw: unknown): DesaProfile {
  if (!raw || typeof raw !== 'object') return EMPTY_DESA_PROFILE
  const o = raw as Record<string, unknown>
  const profile = { desa: str(o.desa), kecamatan: str(o.kecamatan), kabupaten: str(o.kabupaten) }
  return isEmptyProfile(profile) ? EMPTY_DESA_PROFILE : profile
}

export function isEmptyProfile(p: DesaProfile): boolean {
  return !p.desa && !p.kecamatan && !p.kabupaten
}

/** "Karang Sengon" → "Desa Karang Sengon"; "Desa X" tetap; kosong → ''. */
export function formatNamaDesa(desa: string): string {
  const d = desa.trim()
  if (!d) return ''
  return d.toLowerCase().startsWith('desa ') ? d : `Desa ${d}`
}

/** "Kec. A · Kab. B" — bagian yang kosong dilewati; semua kosong → ''. */
export function formatWilayah(p: DesaProfile): string {
  const parts: string[] = []
  if (p.kecamatan) parts.push(`Kec. ${p.kecamatan}`)
  if (p.kabupaten) parts.push(`Kab. ${p.kabupaten}`)
  return parts.join(' · ')
}

// ── Akses localStorage yang aman + cache referensi stabil ───

let cachedRaw: string | null | undefined
let cachedProfile: DesaProfile = EMPTY_DESA_PROFILE

function readRaw(): string | null {
  if (typeof window === 'undefined') return null
  try {
    return window.localStorage.getItem(DESA_PROFILE_KEY)
  } catch {
    return null
  }
}

/**
 * Profil tersimpan. Objek yang dikembalikan SAMA (===) selama isi
 * localStorage tidak berubah — syarat getSnapshot useSyncExternalStore.
 * Data rusak / bukan JSON → profil kosong (tidak melempar).
 */
export function readDesaProfile(): DesaProfile {
  const raw = readRaw()
  if (raw === cachedRaw) return cachedProfile
  cachedRaw = raw
  if (!raw) {
    cachedProfile = EMPTY_DESA_PROFILE
    return cachedProfile
  }
  try {
    cachedProfile = parseDesaProfile(JSON.parse(raw))
  } catch {
    cachedProfile = EMPTY_DESA_PROFILE
  }
  return cachedProfile
}

type Listener = () => void
const listeners = new Set<Listener>()
const emit = () => listeners.forEach((l) => l())

/**
 * Simpan profil (dipanggil shell setelah `desaInfo` selesai dimuat).
 * Tidak menulis bila isinya sama (hemat tulis + tanpa render ulang).
 * Profil kosong menghapus kunci — dipakai bila desaInfo memang kosong.
 */
export function writeDesaProfile(input: DesaProfile): void {
  if (typeof window === 'undefined') return
  const next = parseDesaProfile(input)
  const current = readDesaProfile()
  if (
    next.desa === current.desa &&
    next.kecamatan === current.kecamatan &&
    next.kabupaten === current.kabupaten
  ) {
    return
  }
  try {
    if (isEmptyProfile(next)) window.localStorage.removeItem(DESA_PROFILE_KEY)
    else window.localStorage.setItem(DESA_PROFILE_KEY, JSON.stringify(next))
  } catch {
    // Mode privat / kuota penuh: profil tetap tampil untuk sesi ini dari
    // RTDB, hanya tidak tersimpan untuk layar login berikutnya.
  }
  emit()
}

/** Langganan perubahan (tulisan modul ini + localStorage dari tab lain). */
export function subscribeDesaProfile(listener: Listener): () => void {
  listeners.add(listener)
  if (typeof window === 'undefined') {
    return () => {
      listeners.delete(listener)
    }
  }
  const onStorage = (e: StorageEvent) => {
    if (e.key !== null && e.key !== DESA_PROFILE_KEY) return
    listener()
  }
  window.addEventListener('storage', onStorage)
  return () => {
    listeners.delete(listener)
    window.removeEventListener('storage', onStorage)
  }
}
