// ─────────────────────────────────────────────
// BuRegDes Next — Session Utility
// Mirror logika auth.js lama (localStorage brUser)
//
// Fase audit 2026-08: penyimpanan password untuk auto-login/
// prefill DIPERTAHANKAN (fitur ini sengaja dipakai — hanya 2
// perangkat desa yang mengelola, jadi tidak perlu ketik ulang
// tiap buka app). Yang diperbaiki hanya CARA menyimpannya:
// sebelumnya btoa() — itu cuma Base64, siapa pun buka DevTools
// bisa langsung atob() dan dapat password asli. Sekarang dipakai
// AES-GCM (Web Crypto API) dengan kunci yang dibuat & disimpan
// di IndexedDB device itu sendiri sebagai CryptoKey
// non-extractable — kunci ini TIDAK BISA diekspor jadi string
// atau disalin ke perangkat lain. Praktis: kalau isi localStorage
// disalin ke device lain, ciphertext itu tidak bisa dibaca di
// sana karena kuncinya tidak ikut. Di device asalnya sendiri,
// semuanya tetap transparan — tidak ada langkah tambahan yang
// terasa oleh user, auto-login & prefill tetap jalan seperti
// biasa.
//
// clearSession() TETAP sengaja no-op (logout tidak menghapus
// session) — ini juga permintaan eksplisit agar "Lanjutkan"
// tetap bisa dipakai di perangkat itu setelah logout.
// ─────────────────────────────────────────────

import { SessionData } from '@/types'
import { createLogger } from '@/lib/logger'

const log = createLogger('session')

const KEY    = 'brUser'
const DB_NAME  = 'buregdes-keystore'
const DB_STORE = 'keys'
const KEY_ID   = 'session-key'

// ── IndexedDB key storage ──────────────────────
// CryptoKey non-extractable disimpan di IndexedDB, BUKAN sebagai
// string di localStorage — ini yang membuat kunci tidak bisa
// disalin/dibaca lewat DevTools seperti data localStorage biasa.

function openKeyDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1)
    req.onupgradeneeded = () => {
      req.result.createObjectStore(DB_STORE)
    }
    req.onsuccess = () => resolve(req.result)
    req.onerror   = () => reject(req.error)
  })
}

async function getOrCreateKey(): Promise<CryptoKey> {
  const dbConn = await openKeyDb()

  const existing = await new Promise<CryptoKey | undefined>((resolve, reject) => {
    const tx = dbConn.transaction(DB_STORE, 'readonly')
    const req = tx.objectStore(DB_STORE).get(KEY_ID)
    req.onsuccess = () => resolve(req.result as CryptoKey | undefined)
    req.onerror   = () => reject(req.error)
  })
  if (existing) return existing

  const key = await crypto.subtle.generateKey(
    { name: 'AES-GCM', length: 256 },
    false, // non-extractable — tidak bisa diekspor jadi string
    ['encrypt', 'decrypt']
  )

  await new Promise<void>((resolve, reject) => {
    const tx = dbConn.transaction(DB_STORE, 'readwrite')
    tx.objectStore(DB_STORE).put(key, KEY_ID)
    tx.oncomplete = () => resolve()
    tx.onerror    = () => reject(tx.error)
  })

  return key
}

async function encryptPwd(plain: string): Promise<string> {
  const key = await getOrCreateKey()
  const iv  = crypto.getRandomValues(new Uint8Array(12))
  const enc = new TextEncoder().encode(plain)
  const cipher = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, enc)

  // Simpan iv + ciphertext sebagai satu string base64 (base64 di sini
  // hanya untuk encoding transport, BUKAN "keamanan" — keamanannya
  // dari AES-GCM + kunci non-extractable di atas)
  const combined = new Uint8Array(iv.length + cipher.byteLength)
  combined.set(iv, 0)
  combined.set(new Uint8Array(cipher), iv.length)
  return btoa(String.fromCharCode(...combined))
}

async function decryptPwd(stored: string): Promise<string> {
  const key = await getOrCreateKey()
  const combined = Uint8Array.from(atob(stored), c => c.charCodeAt(0))
  const iv     = combined.slice(0, 12)
  const cipher = combined.slice(12)
  const plainBuf = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, cipher)
  return new TextDecoder().decode(plainBuf)
}

export async function saveSession(
  data: Partial<SessionData> & { email: string; username: string },
  password?: string
): Promise<void> {
  const existing = loadSession()
  const payload: SessionData = {
    email:    data.email,
    username: data.username,
    savedPwd: existing?.savedPwd,
  }
  if (password) {
    try {
      payload.savedPwd = await encryptPwd(password)
    } catch (err) {
      // Kalau enkripsi gagal (mis. browser lama tanpa IndexedDB),
      // jangan simpan password sama sekali — lebih baik user
      // ketik ulang daripada tersimpan tanpa proteksi.
      log.error('Gagal mengenkripsi password, tidak disimpan', err)
      payload.savedPwd = undefined
    }
  }
  localStorage.setItem(KEY, JSON.stringify(payload))
}

export function loadSession(): SessionData | null {
  if (typeof window === 'undefined') return null
  try {
    const raw = localStorage.getItem(KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

export async function getSavedPassword(session: SessionData | null): Promise<string> {
  if (!session?.savedPwd) return ''
  try {
    return await decryptPwd(session.savedPwd)
  } catch (err) {
    log.warn('Gagal mendekripsi password tersimpan', err)
    return ''
  }
}

export function clearSession(): void {
  // JANGAN hapus session — supaya setelah logout masih bisa "Lanjutkan"
  // Ini sengaja tidak melakukan apa-apa, konsisten dengan auth.js lama
  // dan permintaan eksplisit untuk mempertahankan perilaku ini.
}

export function getTheme(): 'dark' | 'light' {
  if (typeof window === 'undefined') return 'dark'
  return (localStorage.getItem('brTheme') as 'dark' | 'light') || 'dark'
}

export function setTheme(theme: 'dark' | 'light'): void {
  localStorage.setItem('brTheme', theme)
}

// ── Label desa untuk layar login (sebelum autentikasi) ─────────────
// Rules RTDB menolak baca `desaInfo` sebelum login, jadi layar login TIDAK
// bisa membaca nama desa dari database. Sumber yang dipakai (berurutan):
//   1. cache localStorage yang ditulis setelah login pertama (rememberDesaLabel)
//   2. env build NEXT_PUBLIC_DESA_NAMA / _KECAMATAN / _KABUPATEN (isi di Vercel,
//      satu deployment per desa)
//   3. kosong → UI menampilkan teks netral
export interface DesaLabel { desa: string; kecamatan: string; kabupaten: string }

const DESA_KEY = 'brDesaLabel'

export function getDesaLabel(): DesaLabel {
  const fromEnv: DesaLabel = {
    desa:      process.env.NEXT_PUBLIC_DESA_NAMA      ?? '',
    kecamatan: process.env.NEXT_PUBLIC_DESA_KECAMATAN ?? '',
    kabupaten: process.env.NEXT_PUBLIC_DESA_KABUPATEN ?? '',
  }
  if (typeof window === 'undefined') return fromEnv
  try {
    const raw = localStorage.getItem(DESA_KEY)
    if (raw) {
      const c = JSON.parse(raw) as Partial<DesaLabel>
      if (c.desa) {
        return {
          desa:      String(c.desa),
          kecamatan: String(c.kecamatan ?? ''),
          kabupaten: String(c.kabupaten ?? ''),
        }
      }
    }
  } catch { /* cache rusak → pakai env */ }
  return fromEnv
}

export function rememberDesaLabel(label: DesaLabel): void {
  if (typeof window === 'undefined' || !label.desa) return
  try {
    localStorage.setItem(DESA_KEY, JSON.stringify({
      desa: label.desa, kecamatan: label.kecamatan, kabupaten: label.kabupaten,
    }))
  } catch { /* abaikan */ }
}
