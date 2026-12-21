'use client'
// ─────────────────────────────────────────────
// BuRegDes Next — useAuth Hook
// ─────────────────────────────────────────────

import { createContext, createElement, useContext, useState, useEffect } from 'react'
import type { ReactNode } from 'react'
import {
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  User,
  setPersistence,
  browserLocalPersistence,
} from 'firebase/auth'
import { auth } from '@/lib/firebase'
import { saveSession, loadSession, getSavedPassword } from '@/lib/session'
import { createLogger } from '@/lib/logger'

const log = createLogger('useAuth')

export type AuthStatus = 'loading' | 'session' | 'form' | 'authenticated'

interface AuthError {
  code: string
  message: string
}

function friendlyError(code: string): string {
  const map: Record<string, string> = {
    'auth/user-not-found':         'Email atau password salah!',
    'auth/wrong-password':         'Email atau password salah!',
    'auth/invalid-credential':     'Email atau password salah!',
    'auth/too-many-requests':      'Terlalu banyak percobaan, coba lagi nanti.',
    'auth/network-request-failed': 'Gagal terhubung. Periksa koneksi internet.',
    'auth/invalid-email':          'Format email tidak valid.',
  }
  return map[code] || 'Gagal masuk. Silakan coba lagi.'
}

function useAuthState() {
  const [user, setUser]         = useState<User | null>(null)
  const [status, setStatus]     = useState<AuthStatus>('loading')
  const [error, setError]       = useState<string>('')
  const [isLoading, setIsLoading] = useState(false)

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (firebaseUser) => {
      if (firebaseUser) {
        const session = loadSession()
        const username = firebaseUser.displayName || session?.username || firebaseUser.email!.split('@')[0]
        // Tidak menyimpan password baru di sini (tanpa argumen ke-2)
        // — hanya memperbarui email/username, jadi tidak perlu await.
        void saveSession({ email: firebaseUser.email!, username })
        setUser(firebaseUser)
        setStatus('authenticated')
      } else {
        const session = loadSession()
        if (session) {
          setStatus('session')
        } else {
          setStatus('form')
        }
      }
    })
    return () => unsub()
  }, [])

  const login = async (email: string, password: string) => {
    setError('')
    setIsLoading(true)
    try {
      await setPersistence(auth, browserLocalPersistence)
      const cred = await signInWithEmailAndPassword(auth, email, password)
      const username = cred.user.displayName || email.split('@')[0]
      await saveSession({ email, username }, password)
    } catch (e: unknown) {
      const err = e as AuthError
      setError(friendlyError(err.code))
    } finally {
      setIsLoading(false)
    }
  }

  const lanjut = async () => {
    const session = loadSession()
    if (!session) { setStatus('form'); return }

    // Jika Firebase user masih aktif
    if (auth.currentUser) {
      setStatus('authenticated')
      return
    }

    // Coba auto-login dengan saved credentials
    // (getSavedPassword sekarang async — mendekripsi via Web Crypto —
    // jadi WAJIB di-await; sebelumnya baris ini mengirim Promise object
    // sebagai password ke Firebase, yang selalu gagal login diam-diam.)
    const savedPwd = await getSavedPassword(session)
    if (session.email && savedPwd) {
      setIsLoading(true)
      try {
        await setPersistence(auth, browserLocalPersistence)
        const cred = await signInWithEmailAndPassword(auth, session.email, savedPwd)
        const username = cred.user.displayName || session.username || session.email.split('@')[0]
        await saveSession({ email: session.email, username }, savedPwd)
      } catch (err) {
        log.warn('Auto-login gagal, tampilkan form', err)
        setStatus('form')
      } finally {
        setIsLoading(false)
      }
      return
    }

    // Tidak ada saved pwd → tampilkan form
    setStatus('form')
  }

  const gantiAkun = () => {
    setError('')
    setStatus('form')
  }

  const logout = async () => {
    await signOut(auth)
    // Session sengaja tidak dihapus — untuk "Lanjutkan" setelah logout
    setUser(null)
    setStatus('session')
  }

  return { user, status, error, isLoading, login, lanjut, gantiAkun, logout }
}

// ── Satu instance untuk seluruh aplikasi ──────────────────────────
// Sebelumnya setiap pemanggil useAuth() (AppShell, Sidebar, login,
// usePresence) membuat listener onAuthStateChanged + state sendiri.
// Sekarang state dipegang AuthProvider (dipasang sekali di root layout).
type AuthValue = ReturnType<typeof useAuthState>

const AuthContext = createContext<AuthValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const value = useAuthState()
  return createElement(AuthContext.Provider, { value }, children)
}

export function useAuth(): AuthValue {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth harus dipakai di dalam <AuthProvider>')
  return ctx
}
