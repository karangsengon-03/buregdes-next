'use client'
// Error boundary tingkat segmen: error render di halaman tidak lagi
// menampilkan layar putih, melainkan pesan + tombol coba lagi.
import { useEffect } from 'react'
import { createLogger } from '@/lib/logger'

const log = createLogger('ErrorBoundary')

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { log.error('Error render tak tertangani', error) }, [error])
  return (
    <div role="alert" style={{
      minHeight: '100dvh', display: 'flex', flexDirection: 'column',
      alignItems: 'center', justifyContent: 'center', gap: 12, padding: 24,
      background: 'var(--bg-base, #0A1628)', color: 'var(--text-primary, #fff)', textAlign: 'center',
    }}>
      <h1 style={{ fontSize: 18, margin: 0 }}>Terjadi kesalahan</h1>
      <p style={{ fontSize: 14, margin: 0, color: 'var(--text-secondary, #aab)' }}>
        Data Anda aman. Coba muat ulang tampilan ini.
      </p>
      <div style={{ display: 'flex', gap: 8 }}>
        <button onClick={reset} style={{ padding: '9px 18px', borderRadius: 10, border: 'none', background: 'var(--accent, #3B82F6)', color: '#fff', fontWeight: 700, fontSize: 14, cursor: 'pointer' }}>
          Coba lagi
        </button>
        <button onClick={() => window.location.reload()} style={{ padding: '9px 18px', borderRadius: 10, border: '1px solid var(--border, #345)', background: 'transparent', color: 'inherit', fontWeight: 600, fontSize: 14, cursor: 'pointer' }}>
          Muat ulang halaman
        </button>
      </div>
    </div>
  )
}
