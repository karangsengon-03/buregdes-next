'use client'
// ─────────────────────────────────────────────
// Registra Desa — App Layout (redesain Fase 3; Fase 6: OverviewProvider)
// Shell: baris [Sidebar | kolom (Header/Topbar + main)].
//  · ≥900px sidebar permanen; <900px laci (state `sidebarOpen` di sini).
//  · Garis 4-warna di atas header DIHAPUS (tidak ada di desain baru).
// Navigasi utama sengaja hanya lewat Sidebar/hamburger —
// components/layout/BottomNav.tsx sengaja tidak dipakai di sini
// (lihat komentar "STATUS: TIDAK DIPAKAI" di file itu sendiri).
//
// Hook baca-saja yang dipasang di shell terautentikasi:
//  - DesaProfileSync : menyalin desaInfo → localStorage (K9, lib/desaProfile.ts)
//  - OverviewProvider: SATU listener `data/{tahun}/tableData` (K13/B11, Fase 6)
//                      untuk Sidebar (jumlah per buku) dan Beranda (grafik/ubin);
//                      menggantikan useBookCounts Fase 3.
// ─────────────────────────────────────────────

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/hooks/useAuth'
import { OverviewProvider, useOverview } from '@/hooks/useOverview'
import { useDesaProfileSync } from '@/hooks/useDesaProfile'
import { useMediaQuery } from '@/hooks/useViewPrefs'
import { AppProvider, useApp } from '@/contexts/AppContext'
import { Sidebar }   from '@/components/layout/Sidebar'
import { Header }    from '@/components/layout/Header'
import { Toast }     from '@/components/ui/Toast'
import { BOOKS } from '@/constants/books'
import { ROUTES } from '@/constants/routes'

const BOOK_IDS = BOOKS.map(b => b.id)

/** Dirender HANYA saat terautentikasi (aturan RTDB menolak baca sebelum login). */
function DesaProfileSync() {
  useDesaProfileSync()
  return null
}

function ShellFrame({ children }: { children: React.ReactNode }) {
  const { bookCounts } = useOverview()
  const isDrawer = useMediaQuery('(max-width: 899px)')
  const [sidebarOpen, setSidebarOpen] = useState(false)

  // Layar melebar jadi ≥900px (mis. rotasi tablet): laci yang masih "terbuka"
  // ditutup supaya tidak muncul lagi saat menyempit. Pola "sesuaikan state
  // saat render" resmi React (bukan setState di dalam effect).
  const [prevDrawer, setPrevDrawer] = useState(isDrawer)
  if (prevDrawer !== isDrawer) {
    setPrevDrawer(isDrawer)
    if (!isDrawer) setSidebarOpen(false)
  }

  return (
    <div className="rg-shell">
      <DesaProfileSync />

      <Sidebar
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        bookCounts={bookCounts}
      />

      <div className="rg-col">
        <Header onMenuClick={() => setSidebarOpen(true)} />

        {/* Content — flex: 1, overflow hidden — tabel scroll sendiri */}
        <main className="rg-main">
          {children}
        </main>
      </div>

      <Toast />
    </div>
  )
}

function AuthedShell({ children }: { children: React.ReactNode }) {
  const { activeYear } = useApp()
  return (
    <OverviewProvider year={activeYear} bookIds={BOOK_IDS}>
      <ShellFrame>{children}</ShellFrame>
    </OverviewProvider>
  )
}

function AppShell({ children }: { children: React.ReactNode }) {
  const { status } = useAuth()
  const router     = useRouter()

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
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>Memuat…</p>
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </div>
    )
  }

  if (status !== 'authenticated') return null // hanya sesaat sebelum unmount, semua status lain sudah ditangani di atas

  return <AuthedShell>{children}</AuthedShell>
}

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <AppProvider>
      <AppShell>{children}</AppShell>
    </AppProvider>
  )
}
