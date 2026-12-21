'use client'
// ─────────────────────────────────────────────
// Registra Desa — Login & sesi tersimpan (redesain Fase 3, spec G1)
// · ≥900px: layar terbelah — panel merek gradien (logo, wordmark, tagline,
//   3 poin keunggulan) + form. <900px: panel merek di atas, kartu melayang.
// · Alur login dan "Lanjutkan / Ganti Akun" TIDAK berubah (useAuth,
//   loadSession, getSavedPassword, prefill, redirect — semua identik).
// · Tombol tema Terang/Gelap di pojok (ThemeToggle: ikon mengikuti tema
//   HASIL resolusi, jadi benar juga untuk mode Otomatis).
// · Nama desa (K9): TIDAK hardcode dan TIDAK membaca RTDB — halaman ini
//   tampil sebelum terautentikasi dan aturan RTDB menolak baca. Dibaca dari
//   profil desa yang disimpan shell di perangkat setelah pernah masuk
//   (lib/desaProfile.ts, kunci `brDesaProfile`). Perangkat yang belum pernah
//   masuk tampil netral: tanpa baris desa, hak cipta "Registra Desa".
// · Garis 4-warna di atas layar DIHAPUS.
// ─────────────────────────────────────────────

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Eye, EyeOff, LogIn, ArrowRight, RefreshCw, Loader2, Check } from 'lucide-react'
import { useAuth } from '@/hooks/useAuth'
import { useStoredDesaProfile } from '@/hooks/useDesaProfile'
import { loadSession, getSavedPassword } from '@/lib/session'
import { APP_VERSION } from '@/hooks/useSettings'
import { ROUTES } from '@/constants/routes'
import { Logo, Wordmark } from '@/components/brand/Logo'
import { ThemeToggle } from '@/components/layout/ThemeToggle'
import { formatNamaDesa, formatWilayah } from '@/lib/desaProfile'

const KEUNGGULAN = [
  '6 buku register A.1–A.6 dalam satu tempat',
  'Riwayat perubahan & kunci PIN',
  'Cetak, Excel, PDF, dan backup',
]

export default function LoginPage() {
  const router  = useRouter()
  const { status, error, isLoading, login, lanjut, gantiAkun } = useAuth()
  const profile  = useStoredDesaProfile()
  const namaDesa = formatNamaDesa(profile.desa)
  const wilayah  = formatWilayah(profile)

  const [email,    setEmail]    = useState('')
  const [password, setPassword] = useState('')
  const [showPwd,  setShowPwd]  = useState(false)
  // mounted: murni pertanyaan "apakah kode ini jalan di client" — bisa
  // dihitung langsung lewat lazy initializer, tidak perlu useEffect.
  const [mounted]  = useState(() => typeof window !== 'undefined')

  // Redirect jika sudah authenticated — Fase 6 (J3): tujuan = Beranda.
  // Rute buku lama (/app) tetap bisa dibuka langsung.
  useEffect(() => {
    if (status === 'authenticated') {
      router.replace(ROUTES.BERANDA)
    }
  }, [status, router])

  // Prefill email + password saat form tampil
  //
  // Fase audit 2026-08: di-flag ESLint set-state-in-effect, TAPI ini
  // pola "fetching data" yang diakui resmi React sebagai valid use case
  // untuk Effect (react.dev/learn/you-might-not-need-an-effect#fetching-data):
  // data (session localStorage + password terdekripsi via Web Crypto,
  // keduanya async & dari sistem eksternal) perlu tetap sinkron SELAMA
  // form ini terlihat (status==='form'), bukan derivasi dari props/state
  // React yang sudah tersedia saat render. Cleanup lewat `cancelled`
  // sudah diterapkan sesuai rekomendasi resmi untuk mencegah race
  // condition (respons telat menimpa state setelah effect di-cleanup).
  useEffect(() => {
    if (status !== 'form') return
    let cancelled = false
    const session = loadSession()
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (session?.email) setEmail(session.email)
    if (session) {
      // getSavedPassword sekarang async (mendekripsi via Web Crypto)
      getSavedPassword(session).then(saved => {
        if (!cancelled && saved) setPassword(saved)
      })
    }
    return () => { cancelled = true }
  }, [status])

  const handleLogin = async () => {
    if (!email.trim() || !password) return
    await login(email.trim(), password)
  }

  const handleKeyDown = (e: React.KeyboardEvent, field: 'email'|'password') => {
    if (e.key !== 'Enter') return
    if (field === 'email') {
      document.getElementById('inp-password')?.focus()
    } else {
      handleLogin()
    }
  }

  const session = loadSession()

  if (!mounted || status === 'loading') {
    return (
      <div style={{
        minHeight: '100dvh',
        background: 'var(--bg-app)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>
        <div style={{
          width: 36, height: 36, borderRadius: '50%',
          border: '3px solid var(--accent-border)',
          borderTopColor: 'var(--accent)',
          animation: 'spin 0.8s linear infinite',
        }} />
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </div>
    )
  }

  const copyright = namaDesa
    ? `© ${new Date().getFullYear()} Pemerintah ${namaDesa}`
    : `© ${new Date().getFullYear()} Registra Desa`

  return (
    <div className="lg">
      {/* Tema Terang/Gelap di pojok */}
      <div className="lg-theme">
        <ThemeToggle />
      </div>

      {/* ── PANEL MEREK ─────────────────── */}
      <div className="lg-brand">
        <Logo size={72} ring />
        <h1><Wordmark onBrand /></h1>
        <p>Buku Register Administrasi Desa — rapi, aman, dan bisa dikerjakan bersama.</p>
        {namaDesa && (
          <p className="lg-desa">
            {namaDesa}
            {wilayah && <><br /><span>{wilayah}</span></>}
          </p>
        )}
        <span className="lg-ver">{`v${APP_VERSION}`}</span>
        <ul>
          {KEUNGGULAN.map(t => (
            <li key={t}><i><Check size={14} aria-hidden="true" /></i>{t}</li>
          ))}
        </ul>
      </div>

      {/* ── KARTU ─────────────────── */}
      <div className="lg-form">
        <div className="lg-wrap">

          {/* ── SESSION CARD ─────────────────── */}
          {status === 'session' && session && (
            <div className="lg-card animate-fade-up">
              <h2>Selamat datang kembali</h2>

              <div className="session-banner">
                <div className="session-banner-avatar">
                  {(session.username?.[0] || 'U').toUpperCase()}
                </div>
                <div className="session-banner-info">
                  <div className="session-banner-name">{session.username || '—'}</div>
                  <div className="session-banner-email">{session.email || '—'}</div>
                </div>
              </div>

              <button
                type="button"
                className="lg-cta"
                onClick={lanjut}
                disabled={isLoading}
              >
                {isLoading ? (
                  <span className="btn-inner"><Loader2 size={16} className="spin-icon" /> Masuk...</span>
                ) : (
                  <span className="btn-inner">Lanjutkan <ArrowRight size={16} /></span>
                )}
              </button>

              <button type="button" className="lg-ghost" onClick={gantiAkun}>
                <span className="btn-inner"><RefreshCw size={14} /> Ganti Akun</span>
              </button>

              <p className="login-copy">{copyright}</p>
            </div>
          )}

          {/* ── LOGIN FORM CARD ───────────────── */}
          {status === 'form' && (
            <div className="lg-card animate-fade-up">
              <h2>Masuk</h2>
              <p className="lg-sub">Gunakan akun perangkat desa</p>

              {/* Form */}
              <div className="form-group">
                <label className="form-label" htmlFor="inp-email">Email</label>
                <input
                  id="inp-email"
                  type="email"
                  className="lg-input"
                  placeholder="email@desa.id"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  onKeyDown={e => handleKeyDown(e, 'email')}
                  autoComplete="email"
                  inputMode="email"
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="inp-password">Password</label>
                <div className="input-wrap">
                  <input
                    id="inp-password"
                    type={showPwd ? 'text' : 'password'}
                    className="lg-input"
                    placeholder="••••••••"
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    onKeyDown={e => handleKeyDown(e, 'password')}
                    autoComplete="current-password"
                    style={{ paddingRight: '52px' }}
                  />
                  <button
                    type="button"
                    className="btn-eye"
                    onClick={() => setShowPwd(p => !p)}
                    tabIndex={-1}
                    aria-label={showPwd ? 'Sembunyikan password' : 'Tampilkan password'}
                    title={showPwd ? 'Sembunyikan' : 'Tampilkan'}
                  >
                    {showPwd ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>

              {/* Error */}
              {error && (
                <div className="err-box animate-fade-in" role="alert">
                  {error}
                </div>
              )}

              <button
                type="button"
                className="lg-cta"
                onClick={handleLogin}
                disabled={isLoading || !email.trim() || !password}
              >
                {isLoading ? (
                  <span className="btn-inner"><Loader2 size={16} className="spin-icon" /> Memproses...</span>
                ) : (
                  <span className="btn-inner"><LogIn size={16} /> Masuk</span>
                )}
              </button>

              <p className="login-hint">Hubungi admin desa untuk mendapatkan akun</p>
              <p className="login-copy">{copyright}</p>
            </div>
          )}

        </div>
      </div>

      {/* Login page CSS */}
      <style jsx>{`
        .lg {
          display: grid;
          grid-template-columns: 1fr;
          min-height: 100dvh;
          position: relative;
          background: transparent;
        }
        .lg-theme {
          position: absolute;
          top: 12px;
          right: 14px;
          z-index: 5;
        }

        /* Panel merek (gradien) */
        .lg-brand {
          position: relative;
          overflow: hidden;
          background: var(--brand-gradient);
          color: #fff;
          padding: 40px 24px 84px;
          border-radius: 0 0 36px 36px;
        }
        .lg-brand::before {
          content: '';
          position: absolute;
          inset: 0;
          background:
            radial-gradient(circle at 92% 6%, rgba(255,255,255,0.3), transparent 44%),
            radial-gradient(circle at 0% 105%, rgba(224,163,42,0.38), transparent 50%);
        }
        .lg-brand::after {
          content: '';
          position: absolute;
          inset: 0;
          background-image: radial-gradient(rgba(255,255,255,0.2) 1px, transparent 1.6px);
          background-size: 22px 22px;
          -webkit-mask-image: linear-gradient(130deg, transparent 40%, #000);
          mask-image: linear-gradient(130deg, transparent 40%, #000);
        }
        .lg-brand > :global(*) { position: relative; z-index: 1; }
        .lg-brand h1 {
          font: 800 2rem/1.1 var(--font-display);
          margin: 20px 0 8px;
          letter-spacing: -0.02em;
        }
        .lg-brand p {
          margin: 0;
          opacity: 0.88;
          font-size: 0.9375rem;
          max-width: 380px;
        }
        .lg-brand .lg-desa {
          margin-top: 14px;
          font-weight: 700;
          opacity: 1;
        }
        .lg-brand .lg-desa span { font-weight: 500; opacity: 0.88; }
        .lg-ver {
          display: block;
          margin-top: 10px;
          font: 600 0.75rem var(--font-mono);
          opacity: 0.8;
          letter-spacing: 0.04em;
        }
        .lg-brand ul {
          list-style: none;
          padding: 0;
          margin: 24px 0 0;
          display: none;
          gap: 12px;
        }
        .lg-brand li {
          display: flex;
          gap: 10px;
          align-items: center;
          font-size: 0.9375rem;
          font-weight: 600;
        }
        .lg-brand li i {
          width: 26px; height: 26px;
          border-radius: 50%;
          background: rgba(255,255,255,0.2);
          display: grid;
          place-items: center;
          flex-shrink: 0;
        }

        /* Kartu */
        .lg-form {
          display: grid;
          place-items: center;
          padding: 0 16px 28px;
          margin-top: -50px;
          position: relative;
          z-index: 2;
        }
        .lg-wrap { width: 100%; max-width: 410px; }
        .lg-card {
          background: var(--bg-card);
          border: 1px solid var(--border);
          border-radius: var(--radius-xl);
          padding: 24px 20px 20px;
          box-shadow: 0 30px 70px -24px rgba(10, 10, 60, 0.5);
          display: flex;
          flex-direction: column;
        }
        .lg-card h2 {
          margin: 0 0 4px;
          font: 800 1.45rem var(--font-display);
          color: var(--text-primary);
        }
        .lg-sub {
          margin: 0 0 18px;
          color: var(--text-muted);
          font-size: 0.875rem;
        }

        /* Banner sesi tersimpan */
        .session-banner {
          display: flex;
          align-items: center;
          gap: 12px;
          background: var(--accent-subtle);
          border-radius: var(--radius-md);
          padding: 14px;
          margin: 16px 0;
        }
        .session-banner-avatar {
          width: 46px; height: 46px;
          border-radius: 50%;
          background: var(--brand-gradient);
          color: #fff;
          display: flex;
          align-items: center;
          justify-content: center;
          font: 800 1rem var(--font-display);
          flex-shrink: 0;
        }
        .session-banner-info { flex: 1; min-width: 0; }
        .session-banner-name {
          font-size: 0.9375rem;
          font-weight: 700;
          color: var(--text-primary);
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }
        .session-banner-email {
          font: 500 0.8125rem var(--font-mono);
          color: var(--text-muted);
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        /* Form */
        .form-group { margin-bottom: 14px; }
        .form-label {
          display: block;
          font-size: 0.75rem;
          font-weight: 800;
          color: var(--text-muted);
          margin-bottom: 6px;
          text-transform: uppercase;
          letter-spacing: 0.07em;
        }
        .input-wrap { position: relative; }
        .lg-input {
          width: 100%;
          height: 48px;
          padding: 0 14px;
          border-radius: var(--radius-md);
          border: 1.5px solid var(--border-input);
          background: var(--bg-input);
          color: var(--text-primary);
          font: 500 0.9375rem var(--font-sans);
          outline: none;
          transition: border-color 0.2s, box-shadow 0.2s, background 0.2s;
        }
        .lg-input::placeholder { color: var(--text-muted); }
        .lg-input:focus {
          border-color: var(--border-focus);
          background: var(--bg-card);
          box-shadow: 0 0 0 4px var(--accent-subtle);
        }
        .btn-eye {
          position: absolute;
          right: 2px;
          top: 2px;
          width: 44px;
          height: 44px;
          background: none;
          border: none;
          border-radius: var(--radius-sm);
          color: var(--text-muted);
          cursor: pointer;
          display: grid;
          place-items: center;
          transition: color var(--transition-fast), background var(--transition-fast);
        }
        .btn-eye:hover { color: var(--accent); background: var(--accent-subtle); }

        /* Error */
        .err-box {
          background: var(--danger-subtle);
          border: 1px solid var(--danger-border);
          border-radius: var(--radius-sm);
          padding: 10px 14px;
          font-size: 0.8125rem;
          color: var(--danger);
          margin-bottom: 14px;
        }

        /* Tombol: utama 52px (gradien merek + teks putih di kedua tema), sekunder 48px */
        .lg-cta {
          width: 100%;
          height: 52px;
          border: none;
          border-radius: var(--radius-md);
          background: var(--brand-gradient);
          color: #fff;
          font: 800 0.9375rem var(--font-sans);
          cursor: pointer;
          box-shadow: 0 12px 24px -12px #5B3FEA, inset 0 1px 0 rgba(255,255,255,0.25);
          transition: filter 0.2s, transform 0.1s;
        }
        .lg-cta:hover:not(:disabled) { filter: brightness(1.08); }
        .lg-cta:active:not(:disabled) { transform: scale(0.98); }
        .lg-cta:disabled {
          background: var(--surface-3);
          color: var(--text-muted);
          box-shadow: none;
          cursor: not-allowed;
        }
        .lg-ghost {
          width: 100%;
          height: 48px;
          margin-top: 10px;
          background: transparent;
          color: var(--text-secondary);
          border: 1.5px solid var(--border);
          border-radius: var(--radius-md);
          font: 700 0.875rem var(--font-sans);
          cursor: pointer;
          transition: background 0.2s, border-color 0.2s, color 0.2s;
        }
        .lg-ghost:hover {
          background: var(--bg-hover);
          border-color: var(--accent);
          color: var(--text-primary);
        }
        .btn-inner {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
        }
        .spin-icon { animation: spin 1s linear infinite; }

        /* Hint & copy */
        .login-hint {
          text-align: center;
          font-size: 0.8125rem;
          color: var(--text-muted);
          margin-top: 14px;
        }
        .login-copy {
          text-align: center;
          font-size: 0.8125rem;
          color: var(--text-muted);
          margin-top: 6px;
          opacity: 0.8;
        }

        /* Animasi masuk — hanya saat layar login tampil */
        .animate-fade-up { animation: fadeUp 0.4s cubic-bezier(0.2, 0.8, 0.2, 1); }
        .animate-fade-in { animation: fadeIn 0.25s ease-out; }
        @keyframes fadeUp {
          from { opacity: 0; transform: translateY(12px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        @keyframes fadeIn {
          from { opacity: 0; }
          to   { opacity: 1; }
        }
        @keyframes spin {
          to { transform: rotate(360deg); }
        }

        /* ≥900px: layar terbelah */
        @media (min-width: 900px) {
          .lg { grid-template-columns: 1.1fr 1fr; }
          .lg-brand {
            border-radius: 0;
            padding: 60px 56px;
            display: flex;
            flex-direction: column;
            justify-content: center;
          }
          .lg-brand h1 { font-size: 2.8rem; }
          .lg-brand ul { display: grid; }
          .lg-form { margin: 0; padding: 30px; }
          .lg-card { padding: 28px 26px 22px; }
        }
      `}</style>
    </div>
  )
}
