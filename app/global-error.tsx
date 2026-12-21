'use client'
// Error boundary terakhir (error di root layout). Harus membawa <html>/<body> sendiri.
import { useEffect } from 'react'
import { createLogger } from '@/lib/logger'

const log = createLogger('GlobalError')

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { log.error('Error root tak tertangani', error) }, [error])
  return (
    <html lang="id">
      <body style={{ margin: 0, fontFamily: 'system-ui, sans-serif', background: '#0A1628', color: '#fff' }}>
        <div role="alert" style={{ minHeight: '100dvh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 12, padding: 24, textAlign: 'center' }}>
          <h1 style={{ fontSize: 18, margin: 0 }}>Terjadi kesalahan</h1>
          <p style={{ fontSize: 14, margin: 0, opacity: 0.8 }}>Data Anda aman. Muat ulang aplikasi.</p>
          <button onClick={reset} style={{ padding: '9px 18px', borderRadius: 10, border: 'none', background: '#3B82F6', color: '#fff', fontWeight: 700, fontSize: 14, cursor: 'pointer' }}>
            Coba lagi
          </button>
        </div>
      </body>
    </html>
  )
}
