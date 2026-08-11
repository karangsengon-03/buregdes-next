'use client'
// ─────────────────────────────────────────────
// BuRegDes Next — App Layout (Session 13)
// Navigasi utama sengaja hanya lewat Sidebar hamburger —
// components/layout/BottomNav.tsx sengaja tidak dipakai di sini
// (lihat komentar "STATUS: TIDAK DIPAKAI" di file itu sendiri).
// ─────────────────────────────────────────────

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/hooks/useAuth'
import { AppProvider } from '@/contexts/AppContext'
import { Sidebar }   from '@/components/layout/Sidebar'
import { Header }    from '@/components/layout/Header'
import { Toast }     from '@/components/ui/Toast'
import { ROUTES } from '@/constants/routes'

function AppShell({ children }: { children: React.ReactNode }) {
  const { status } = useAuth()
  const router     = useRouter()
  const [sidebarOpen, setSidebarOpen] = useState(false)

  useEffect(() => {
    if (status === 'form' || status === 'session') {
      router.replace(ROUTES.LOGIN)
    }
  }, [status, router])

  // Fase audit 2026-08: sebelumnya status 'form'/'session' langsung
  // render null (blank) selama sepersekian detik sebelum useEffect di
  // atas sempat redirect (useEffect selalu jalan SETELAH render
  // pertama, bukan sebelumnya). Bukan bug keamanan (children tidak
  // pernah ikut ter-render), tapi tetap terlihat sebagai flash blank
  // screen. Sekarang ditampilkan loading spinner yang sama seperti
  // status 'loading', sampai redirect benar-benar terjadi.
  if (status === 'loading' || status === 'form' || status === 'session') {
    return (
      <div style={{
        minHeight: '100dvh', background: 'var(--bg-app)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        flexDirection: 'column', gap: '12px',
      }}>
        <div style={{
          width: 28, height: 28, borderRadius: '50%',
          border: '2.5px solid var(--accent)', borderTopColor: 'transparent',
          animation: 'spin 0.8s linear infinite',
        }} />
        <p style={{ color: 'var(--text-secondary)', fontSize: 14 }}>Memuat…</p>
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </div>
    )
  }

  if (status !== 'authenticated') return null // hanya sesaat sebelum unmount, semua status lain sudah ditangani di atas

  return (
    <div style={{
      display: 'flex', flexDirection: 'column',
      height: '100dvh', overflow: 'hidden',
      background: 'var(--bg-app)',
    }}>
      {/* Stripe top */}
      <div style={{
        height: 4, flexShrink: 0,
        background: 'linear-gradient(90deg, #F59E0B, #EF4444, #10B981, #3B82F6)',
      }} />

      {/* Header */}
      <Header onMenuClick={() => setSidebarOpen(true)} />

      {/* Content — flex: 1, overflow hidden — tabel scroll sendiri */}
      <main style={{ flex: 1, overflow: 'hidden', background: 'var(--bg-app)', display: 'flex', flexDirection: 'column' }}>
        {children}
      </main>

      {/* Sidebar */}
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      {/* Toast */}
      <Toast />
    </div>
  )
}

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <AppProvider>
      <AppShell>{children}</AppShell>
    </AppProvider>
  )
}
