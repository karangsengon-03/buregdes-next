'use client'
// ─────────────────────────────────────────────
// Registra Desa — Sidebar (redesain Fase 3)
// · ≥900px: sidebar PERMANEN (272px) yang bisa diciutkan jadi rel ikon
//   78px (kunci localStorage `brSidebar`, lewat useSidebarCollapsed /
//   writeSidebarCollapsed dari lib/theme.ts).
// · <900px: laci dari kiri dengan hamburger di Header; Escape / klik latar
//   menutup; scroll body dikunci HANYA saat laci terbuka.
// · Isi: logo + wordmark + versi · kartu desa (nama desa, kecamatan,
//   kabupaten + pemilih TA — satu-satunya tempat mengganti tahun) · kisi
//   buku 2 kolom (ikon berwarna, nama singkat, kode, jumlah entri) ·
//   Cetak & Export/Backup berdampingan · footer tetap: Pengaturan,
//   kartu pengguna, Keluar.
// · Item "Beranda" (Fase 6) di atas kisi buku; aktif di ROUTES.BERANDA —
//   saat itu tidak ada buku maupun Pengaturan yang bertanda aktif.
// · "Anotasi & layar demo" milik prototype TIDAK dibawa.
//
// Gaya: kelas `rg-*` di app/globals.css (bagian "Shell Fase 3"); z-index
// dari constants/z-index.ts lewat style inline.
// Cetak / Export: custom event `buregdes:openPrint|openExport` (nama
// identifier lama dipertahankan) bila sudah di /app; dari halaman lain
// (K7) permintaan disimpan di AppContext lalu berpindah ke /app.
// ─────────────────────────────────────────────

import { useEffect, useRef } from 'react'
import { useRouter, usePathname } from 'next/navigation'
import {
  X, BookOpen, LogOut, Settings, ChevronDown, ChevronsLeft,
  Printer, FileSpreadsheet, House,
} from 'lucide-react'
import { useApp }      from '@/contexts/AppContext'
import { useAuth }     from '@/hooks/useAuth'
import { useStoredDesaProfile } from '@/hooks/useDesaProfile'
import { useMediaQuery } from '@/hooks/useViewPrefs'
import { BOOKS, YEARS } from '@/constants/books'
import { APP_VERSION } from '@/hooks/useSettings'
import { Z } from '@/constants/z-index'
import { ROUTES } from '@/constants/routes'
import { Logo, Wordmark } from '@/components/brand/Logo'
import { formatNamaDesa, formatWilayah } from '@/lib/desaProfile'
import type { BookCounts } from '@/hooks/useBookCounts'
import type { AppDialogKind } from '@/contexts/AppContext'

interface SidebarProps {
  open: boolean
  onClose: () => void
  /** Jumlah entri per buku (tahun aktif). null = belum dimuat → tampil "–". */
  bookCounts: BookCounts | null
}

/** id buku ('A1') → variabel warna buku ('--book-a1'). */
const bookColor = (id: string) => `var(--book-${id.toLowerCase()})`

export function Sidebar({ open, onClose, bookCounts }: SidebarProps) {
  const {
    activeBook, setActiveBook, activeYear, setActiveYear,
    sidebarCollapsed, setSidebarCollapsed, requestDialog,
  } = useApp()
  const { user, logout } = useAuth()
  const profile  = useStoredDesaProfile()
  const router   = useRouter()
  const pathname = usePathname()
  const isDrawer = useMediaQuery('(max-width: 899px)')
  const closeRef = useRef<HTMLButtonElement>(null)

  const drawerOpen = open && isDrawer

  // Tutup dengan Escape (hanya relevan untuk laci HP)
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && drawerOpen) onClose()
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [drawerOpen, onClose])

  // Cegah scroll body HANYA saat laci terbuka (<900px)
  useEffect(() => {
    document.body.style.overflow = drawerOpen ? 'hidden' : ''
    return () => { document.body.style.overflow = '' }
  }, [drawerOpen])

  // Fokus ke tombol tutup saat laci terbuka (pembaca layar/keyboard)
  useEffect(() => {
    if (drawerOpen) closeRef.current?.focus()
  }, [drawerOpen])

  const handleSelectBook = (book: typeof BOOKS[0]) => {
    setActiveBook(book)
    // Kalau sedang di halaman selain /app, kembali ke /app
    if (pathname !== ROUTES.APP) router.push(ROUTES.APP)
    onClose()
  }

  const handleBeranda = () => {
    router.push(ROUTES.BERANDA)
    onClose()
  }

  const handleSettings = () => {
    router.push(ROUTES.SETTINGS)
    onClose()
  }

  const handleLogout = async () => {
    onClose()
    await logout()
    router.replace(ROUTES.LOGIN)
  }

  // K7: sudah di /app → listener lama di AppPage; dari halaman lain →
  // simpan permintaan di AppContext lalu pindah ke /app (AppPage membukanya saat mount).
  const handleOpenDialog = (kind: AppDialogKind) => {
    if (pathname === ROUTES.APP) {
      window.dispatchEvent(new CustomEvent(kind === 'print' ? 'buregdes:openPrint' : 'buregdes:openExport'))
    } else {
      requestDialog(kind)
      router.push(ROUTES.APP)
    }
    onClose()
  }

  const isSettings = pathname === ROUTES.SETTINGS
  const isBeranda  = pathname === ROUTES.BERANDA
  const namaDesa   = formatNamaDesa(profile.desa)
  const wilayah    = formatWilayah(profile)
  const userName   = user?.displayName ?? user?.email?.split('@')[0] ?? '—'
  const userInit   = (userName[0] ?? '?').toUpperCase()

  const yearOptions = YEARS.map(y => <option key={y} value={y}>{y}</option>)

  return (
    <>
      {/* Latar laci (hanya tampil <900px, lihat CSS) */}
      <div
        className="rg-backdrop"
        data-open={drawerOpen ? 'true' : 'false'}
        onClick={onClose}
        aria-hidden="true"
        style={{ zIndex: Z.OVERLAY_BACKDROP }}
      />

      <aside
        id="rg-sidebar"
        className={`rg-side${drawerOpen ? ' open' : ''}${sidebarCollapsed ? ' c' : ''}`}
        aria-label="Navigasi utama"
        inert={isDrawer && !open}
        style={{ zIndex: Z.OVERLAY_PANEL }}
      >
        {/* ── Merek ── */}
        <div className="rg-nb">
          <Logo size={40} decorative />
          <div className="rg-bn">
            <b className="rg-wm"><Wordmark /></b>
            <small>v{APP_VERSION}</small>
          </div>
          {/* ≥900px: ciutkan / lebarkan */}
          <button
            type="button"
            className="rg-clbtn"
            onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
            aria-label={sidebarCollapsed ? 'Lebarkan sidebar' : 'Ciutkan sidebar'}
            aria-expanded={!sidebarCollapsed}
            aria-controls="rg-sidebar"
            title={sidebarCollapsed ? 'Lebarkan sidebar' : 'Ciutkan sidebar'}
          >
            <ChevronsLeft size={16} aria-hidden="true" />
          </button>
          {/* <900px: tutup laci */}
          <button
            ref={closeRef}
            type="button"
            className="rg-xbtn"
            onClick={onClose}
            aria-label="Tutup sidebar"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        {/* ── Kartu desa + pemilih TA (satu-satunya tempat mengganti tahun) ── */}
        <div className="rg-dc">
          <small>DESA</small>
          <b>{namaDesa || 'Info desa'}</b>
          <p>{wilayah || 'Atur di Pengaturan'}</p>
          <label className="rg-yr2">
            <span>TA</span>
            <select
              value={activeYear}
              onChange={e => setActiveYear(e.target.value)}
              aria-label="Tahun anggaran"
            >
              {yearOptions}
            </select>
            <ChevronDown size={14} aria-hidden="true" />
          </label>
        </div>

        {/* Rel ikon: kartu desa disembunyikan, jadi tahun tetap bisa diganti di sini */}
        <label className="rg-yr-mini" title="Tahun anggaran">
          <select
            value={activeYear}
            onChange={e => setActiveYear(e.target.value)}
            aria-label="Tahun anggaran (ringkas)"
          >
            {yearOptions}
          </select>
        </label>

        {/* ── Buku + dokumen ── */}
        <nav className="rg-ns" aria-label="Buku register dan dokumen">
          <button
            type="button"
            className={`rg-nv${isBeranda ? ' on' : ''}`}
            onClick={handleBeranda}
            aria-current={isBeranda ? 'page' : undefined}
            title="Beranda"
          >
            <span className="rg-ni"><House size={18} aria-hidden="true" /></span>
            <span className="rg-t1">Beranda</span>
          </button>

          <h4>Buku Register</h4>
          <div className="rg-g6">
            {BOOKS.map(book => {
              const isActive = activeBook.id === book.id && !isSettings && !isBeranda
              const count    = bookCounts ? bookCounts[book.id] : undefined
              const name     = book.shortName ?? book.judul
              return (
                <button
                  key={book.id}
                  type="button"
                  className={`rg-b6${isActive ? ' on' : ''}`}
                  style={{ ['--bc' as string]: bookColor(book.id) }}
                  onClick={() => handleSelectBook(book)}
                  aria-current={isActive ? 'page' : undefined}
                  aria-label={`${book.kode} ${book.judul}${count !== undefined ? `, ${count} entri` : ''}`}
                  title={book.judul}
                >
                  <span className="rg-r1">
                    <span className="rg-bk" aria-hidden="true">
                      <BookOpen size={15} />
                    </span>
                    <span className="rg-n6">{count ?? '–'}</span>
                  </span>
                  <span className="rg-tx">
                    <b>{name}</b>
                    <small>{book.kode}</small>
                  </span>
                </button>
              )
            })}
          </div>

          <h4>Dokumen &amp; Data</h4>
          <div className="rg-ac">
            <button
              type="button"
              onClick={() => handleOpenDialog('print')}
              aria-label="Cetak buku aktif"
              title="Cetak"
            >
              <Printer size={20} aria-hidden="true" />
              <span>Cetak</span>
            </button>
            <button
              type="button"
              onClick={() => handleOpenDialog('export')}
              aria-label="Export dan backup data"
              title="Export / Backup"
            >
              <FileSpreadsheet size={20} aria-hidden="true" />
              <span>Export / Backup</span>
            </button>
          </div>
        </nav>

        {/* ── Footer tetap: Pengaturan + pengguna + Keluar ── */}
        <div className="rg-ft">
          <button
            type="button"
            className={`rg-nv${isSettings ? ' on' : ''}`}
            onClick={handleSettings}
            aria-current={isSettings ? 'page' : undefined}
            title="Pengaturan"
          >
            <span className="rg-ni"><Settings size={18} aria-hidden="true" /></span>
            <span className="rg-t1">Pengaturan</span>
          </button>

          <div className="rg-nu">
            <span className="rg-av rg-av-lg" aria-hidden="true">{userInit}</span>
            <div className="rg-tx">
              <b>{userName}</b>
              <small>{user?.email ?? ''}</small>
            </div>
            <button
              type="button"
              className="rg-out"
              onClick={handleLogout}
              aria-label="Keluar"
              title="Keluar"
            >
              <LogOut size={18} aria-hidden="true" />
            </button>
          </div>
        </div>
      </aside>
    </>
  )
}
