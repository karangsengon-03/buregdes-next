'use client'
// ─────────────────────────────────────────────
// Registra Desa — Header = Topbar (redesain Fase 3; disesuaikan Fase 4 dan 6)
// Isi: hamburger (<900px) · breadcrumb "desa / halaman" · indikator
// Offline · avatar presence "N online" (usePresence, read-only) · pemilih
// tema Terang/Gelap (ThemeToggle).
//
// Fase 4: pencarian PINDAH ke halaman buku (kotak cari + Ctrl+K + filter di
// app/app/page.tsx), jadi tombol cari, baris cari, dan state `searchOpen`
// dihapus dari sini; begitu pula chip "TA {tahun}" (header halaman buku
// kini menampilkan "TA · N entri" dan judul lengkap buku). Nilai pencarian
// tetap lewat AppContext (searchQuery/setSearchQuery/filteredCount/
// totalCount) — kontrak konteks tidak berubah.
//
// Nama desa: dari profil desa tersimpan di perangkat (lib/desaProfile.ts,
// K9) — TIDAK ada nama desa hardcode; kosong → segmen desa dilewati.
// Fase 6: judul breadcrumb "Beranda" di ROUTES.BERANDA (selain itu: "Pengaturan"
// atau buku aktif).
// Indikator Offline memakai isOnline dari AppContext (listener
// .info/connected yang sama; listener ganda milik Header lama dihapus).
// ─────────────────────────────────────────────

import { useEffect, useState } from 'react'
import { usePathname } from 'next/navigation'
import { Menu, WifiOff } from 'lucide-react'
import { useApp }       from '@/contexts/AppContext'
import { usePresence }  from '@/hooks/usePresence'
import { useStoredDesaProfile } from '@/hooks/useDesaProfile'
import { ThemeToggle }  from '@/components/layout/ThemeToggle'
import { formatNamaDesa } from '@/lib/desaProfile'
import { Z } from '@/constants/z-index'
import { ROUTES } from '@/constants/routes'

interface HeaderProps {
  onMenuClick: () => void
}

// Warna avatar deterministik — palet selaras warna merek (tanpa hijau: hijau
// hanya untuk titik status online).
const AVATAR_COLORS = ['#4F46E5', '#9333EA', '#0EA5E9', '#D97706', '#06B6D4', '#EC4899', '#7C3AED', '#E11D48']
function avatarColor(uid: string) {
  let h = 0
  for (let i = 0; i < uid.length; i++) h = uid.charCodeAt(i) + ((h << 5) - h)
  return AVATAR_COLORS[Math.abs(h) % AVATAR_COLORS.length]
}
function initials(name: string) {
  return name.split(/\s+/).slice(0, 2).map(w => w[0]?.toUpperCase() ?? '').join('')
}

export function Header({ onMenuClick }: HeaderProps) {
  const { activeBook, isOnline } = useApp()
  const pathname   = usePathname()
  const isSettings = pathname === ROUTES.SETTINGS
  const isBeranda  = pathname === ROUTES.BERANDA
  const profile    = useStoredDesaProfile()
  const { onlineUsers, myUid } = usePresence()

  const [presenceOpen, setPresenceOpen] = useState(false)

  const namaDesa = formatNamaDesa(profile.desa)
  const isBookPage = !isSettings && !isBeranda
  const title    = isBeranda ? 'Beranda'
    : isSettings ? 'Pengaturan'
    : `${activeBook.kode} · ${activeBook.shortName ?? activeBook.judul}`

  // Escape menutup daftar "siapa online"
  useEffect(() => {
    if (!presenceOpen) return
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setPresenceOpen(false) }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [presenceOpen])

  return (
    <header className={`rg-topwrap${isOnline ? '' : ' off'}`} style={{ zIndex: Z.HEADER }}>
      <div className="rg-top">
        {/* Hamburger — hanya <900px (di ≥900px sidebar permanen) */}
        <button
          type="button"
          className="rg-ib rg-hb"
          onClick={onMenuClick}
          aria-label="Buka menu"
          aria-controls="rg-sidebar"
        >
          <Menu size={22} aria-hidden="true" />
        </button>

        {/* Breadcrumb: desa / halaman */}
        <nav className="rg-crumb" aria-label="Lokasi halaman">
          {namaDesa && (
            <>
              <span className="rg-crumb-desa">{namaDesa}</span>
              <i aria-hidden="true">/</i>
            </>
          )}
          <b title={isBookPage ? activeBook.judul : undefined}>{title}</b>
        </nav>

        <div className="rg-sp" />

        {/* Offline */}
        {!isOnline && (
          <span className="rg-pill" role="status" aria-label="Offline">
            <WifiOff size={14} aria-hidden="true" />
            <span className="rg-pill-t">Offline</span>
          </span>
        )}

        {/* Presence: avatar + "N online" */}
        {onlineUsers.length > 0 && (
          <div style={{ position: 'relative' }}>
            <button
              type="button"
              className="rg-pres"
              onClick={() => setPresenceOpen(v => !v)}
              aria-label={`${onlineUsers.length} pengguna online — lihat daftar`}
              aria-expanded={presenceOpen}
              aria-haspopup="true"
              title="Lihat siapa yang online"
            >
              <span style={{ display: 'flex' }}>
                {onlineUsers.slice(0, 3).map(u => (
                  <span key={u.uid} className="rg-av" style={{ background: avatarColor(u.uid) }}>
                    {initials(u.name)}
                  </span>
                ))}
                {onlineUsers.length > 3 && (
                  <span className="rg-av rg-av-more">+{onlineUsers.length - 3}</span>
                )}
              </span>
              <span className="rg-t3">
                <i className="rg-dot" aria-hidden="true" />
                {onlineUsers.length} online
              </span>
            </button>

            {presenceOpen && (
              <>
                <div
                  onClick={() => setPresenceOpen(false)}
                  aria-hidden="true"
                  style={{ position: 'fixed', inset: 0, zIndex: Z.OVERLAY_BACKDROP }}
                />
                <div className="rg-pop" role="dialog" aria-label="Sedang online" style={{ zIndex: Z.OVERLAY_PANEL }}>
                  <small>SEDANG ONLINE</small>
                  {onlineUsers.map(u => (
                    <div key={u.uid}>
                      <span className="rg-av" style={{ background: avatarColor(u.uid) }}>{initials(u.name)}</span>
                      <span style={{ flex: 1, minWidth: 0 }}>
                        {u.name}
                        {u.uid === myUid && <em className="rg-me"> (saya)</em>}
                      </span>
                      <i className="rg-dot" aria-hidden="true" />
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        )}

        <ThemeToggle />
      </div>
    </header>
  )
}
