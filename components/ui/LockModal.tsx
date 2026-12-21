'use client'
// ─────────────────────────────────────────────
// Registra Desa — LockModal (Fase 5: tampilan sheet + keypad PIN)
//
// Mode:
//   'set'           → set PIN baru (belum ada PIN)
//   'unlock'        → masukkan PIN untuk buka kunci
//   'change'        → ganti PIN (butuh master password dulu)
//   'master'        → set master password (belum ada)
//   'change-master' → ganti master password (verifikasi lama → set baru)
//   'relock'        → dikunci langsung (page.tsx tidak merender modal ini)
//
// Fase 5 HANYA mengubah tampilan: seluruh alur, validasi, dan pesan galat
// (handleSubmit, aturan PIN 4–6 angka, master password 4–50 karakter)
// IDENTIK dengan sebelumnya. Baru: langkah PIN memakai keypad angka
// (PinKeypad) dengan tombol konfirmasi wajib — TIDAK ada kirim otomatis
// pada angka ke-4. Langkah master password tetap isian teks + tombol mata.
// ─────────────────────────────────────────────

import { useState, useEffect, useId, useRef, useCallback } from 'react'
import { Lock, Unlock, KeyRound, ShieldCheck, Eye, EyeOff, X } from 'lucide-react'
import { ModalShell } from './ModalShell'
import { PinKeypad } from './PinKeypad'

export type LockModalMode = 'set' | 'unlock' | 'change' | 'master' | 'change-master' | 'relock'

interface LockModalProps {
  open:          boolean
  mode:          LockModalMode
  onClose:       () => void
  onSetPin:      (pin: string) => Promise<void>
  onUnlock:      (pin: string) => boolean
  onVerifyMaster:(pwd: string) => Promise<boolean>
  onSetMaster:   (pwd: string) => Promise<void>
}

export function LockModal({
  open, mode,
  onClose, onSetPin, onUnlock, onVerifyMaster, onSetMaster,
}: LockModalProps) {
  const [step,       setStep]       = useState<'pin' | 'confirm' | 'master' | 'newpin'>('pin')
  const [pinVal,     setPinVal]     = useState('')
  const [confirmVal, setConfirmVal] = useState('')
  const [pwdVal,     setPwdVal]     = useState('')
  const [showPin,    setShowPin]    = useState(false)
  const [showPwd,    setShowPwd]    = useState(false)
  const [error,      setError]      = useState('')
  const [loading,    setLoading]    = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const titleId = useId()


  // Fase audit 2026-08: sebelumnya "reset state setiap modal dibuka"
  // dilakukan lewat useEffect dengan dependency [open, mode] — di-flag
  // ESLint set-state-in-effect (derivasi dari props yang sudah tersedia
  // saat render). Komponen ini SELALU mounted (page.tsx merender
  // <LockModal open={lockOpen} .../> secara permanen, bukan conditional
  // {lockOpen && <LockModal/>}), jadi pola key-based remount tidak cocok
  // di sini — dipakai pola resmi "adjust state during rendering"
  // (react.dev/learn/you-might-not-need-an-effect#adjusting-some-state-
  // when-a-prop-changes): bandingkan open+mode dengan nilai render
  // sebelumnya LANGSUNG saat render.
  const [prevOpenMode, setPrevOpenMode] = useState(`${open}|${mode}`)
  const openModeKey = `${open}|${mode}`
  if (openModeKey !== prevOpenMode) {
    setPrevOpenMode(openModeKey)
    if (open) {
      setStep(
        mode === 'change' ? 'master'
        : mode === 'change-master' ? 'master'
        : mode === 'master' ? 'pin'
        : 'pin'
      )
      setPinVal(''); setConfirmVal(''); setPwdVal('')
      setShowPin(false); setShowPwd(false)
      setError(''); setLoading(false)
    }
  }

  // Fokus input tetap lewat effect — ini genuinely perlu menunggu commit
  // ke DOM dulu (ref baru terisi setelah render), bukan derivasi state.
  useEffect(() => {
    if (!open) return
    const t = setTimeout(() => inputRef.current?.focus(), 80)
    return () => clearTimeout(t)
  }, [open, mode])

  // ── Submit logic per mode/step ─────────────
  const handleSubmit = useCallback(async () => {
    setError('')

    // --- Mode: set PIN baru ---
    if (mode === 'set') {
      if (step === 'pin') {
        if (pinVal.length < 4) { setError('PIN minimal 4 angka'); return }
        if (!/^\d+$/.test(pinVal)) { setError('PIN hanya boleh angka'); return }
        setStep('confirm')
        setConfirmVal('')
        setTimeout(() => inputRef.current?.focus(), 50)
        return
      }
      if (step === 'confirm') {
        if (confirmVal !== pinVal) { setError('PIN tidak cocok, coba lagi'); setConfirmVal(''); return }
        setLoading(true)
        try { await onSetPin(pinVal); onClose() }
        catch { setError('Gagal menyimpan PIN') }
        finally { setLoading(false) }
        return
      }
    }

    // --- Mode: unlock ---
    if (mode === 'unlock') {
      if (pinVal.length < 4) { setError('Masukkan PIN terlebih dahulu'); return }
      const ok = onUnlock(pinVal)
      if (ok) { onClose() }
      else    { setError('PIN salah'); setPinVal('') }
      return
    }

    // --- Mode: change PIN (butuh master dulu) ---
    if (mode === 'change') {
      if (step === 'master') {
        if (!pwdVal) { setError('Masukkan master password'); return }
        setLoading(true)
        const ok = await onVerifyMaster(pwdVal)
        setLoading(false)
        if (!ok) { setError('Master password salah'); setPwdVal(''); return }
        setStep('newpin'); setPinVal(''); setError('')
        setTimeout(() => inputRef.current?.focus(), 50)
        return
      }
      if (step === 'newpin') {
        if (step === 'newpin' && confirmVal === '') {
          // Belum konfirmasi
          if (pinVal.length < 4) { setError('PIN minimal 4 angka'); return }
          if (!/^\d+$/.test(pinVal)) { setError('PIN hanya boleh angka'); return }
          setStep('confirm')
          setTimeout(() => inputRef.current?.focus(), 50)
          return
        }
      }
      if (step === 'confirm') {
        if (confirmVal !== pinVal) { setError('PIN tidak cocok'); setConfirmVal(''); return }
        setLoading(true)
        try { await onSetPin(pinVal); onClose() }
        catch { setError('Gagal menyimpan PIN') }
        finally { setLoading(false) }
        return
      }
    }

    // --- Mode: set master password ---
    if (mode === 'master') {
      if (step === 'pin') {
        if (pwdVal.length < 4) { setError('Master password minimal 4 karakter'); return }
        setStep('confirm'); setConfirmVal('')
        setTimeout(() => inputRef.current?.focus(), 50)
        return
      }
      if (step === 'confirm') {
        if (confirmVal !== pwdVal) { setError('Password tidak cocok'); setConfirmVal(''); return }
        setLoading(true)
        try { await onSetMaster(pwdVal); onClose() }
        catch { setError('Gagal menyimpan master password') }
        finally { setLoading(false) }
        return
      }
    }

    // --- Mode: ganti master password (verifikasi lama → set baru) ---
    if (mode === 'change-master') {
      if (step === 'master') {
        if (!pwdVal) { setError('Masukkan master password lama'); return }
        setLoading(true)
        const ok = await onVerifyMaster(pwdVal)
        setLoading(false)
        if (!ok) { setError('Master password salah'); setPwdVal(''); return }
        setStep('pin'); setPwdVal(''); setConfirmVal(''); setError('')
        setTimeout(() => inputRef.current?.focus(), 50)
        return
      }
      if (step === 'pin') {
        if (pwdVal.length < 4) { setError('Master password baru minimal 4 karakter'); return }
        setStep('confirm'); setConfirmVal('')
        setTimeout(() => inputRef.current?.focus(), 50)
        return
      }
      if (step === 'confirm') {
        if (confirmVal !== pwdVal) { setError('Password tidak cocok'); setConfirmVal(''); return }
        setLoading(true)
        try { await onSetMaster(pwdVal); onClose() }
        catch { setError('Gagal menyimpan master password') }
        finally { setLoading(false) }
        return
      }
    }
  }, [mode, step, pinVal, confirmVal, pwdVal, onSetPin, onUnlock, onVerifyMaster, onSetMaster, onClose])

  if (!open) return null

  // ── Konfigurasi tampilan per mode/step ──────
  const cfg = {
    set: {
      tone:  '',
      icon:  <Lock size={22} aria-hidden="true" />,
      title: step === 'confirm' ? 'Konfirmasi PIN' : 'Buat PIN Baru',
      desc:  step === 'confirm'
        ? 'Masukkan ulang PIN untuk konfirmasi.'
        : 'Buat PIN 4–6 angka. Berlaku untuk mengunci semua buku.',
    },
    unlock: {
      tone:  'ok',
      icon:  <Unlock size={22} aria-hidden="true" />,
      title: 'Masukkan PIN',
      desc:  'Masukkan PIN untuk membuka kunci semua buku di sesi ini.',
    },
    change: {
      tone:  'wn',
      icon:  <KeyRound size={22} aria-hidden="true" />,
      title: step === 'master' ? 'Verifikasi Master Password'
           : step === 'newpin' || step === 'pin' ? 'PIN Baru'
           : 'Konfirmasi PIN Baru',
      desc:  step === 'master'
        ? 'Masukkan master password untuk mengganti PIN.'
        : step === 'newpin' || step === 'pin'
        ? 'Buat PIN baru 4–6 angka.'
        : 'Masukkan ulang PIN baru untuk konfirmasi.',
    },
    master: {
      tone:  'wn',
      icon:  <ShieldCheck size={22} aria-hidden="true" />,
      title: step === 'confirm' ? 'Konfirmasi Master Password' : 'Set Master Password',
      desc:  step === 'confirm'
        ? 'Masukkan ulang master password untuk konfirmasi.'
        : 'Master password digunakan untuk mengganti PIN jika lupa. Simpan dengan aman.',
    },
    'change-master': {
      tone:  'wn',
      icon:  <ShieldCheck size={22} aria-hidden="true" />,
      title: step === 'master' ? 'Verifikasi Master Lama'
           : step === 'pin'    ? 'Master Password Baru'
           :                     'Konfirmasi Master Baru',
      desc:  step === 'master'
        ? 'Masukkan master password lama untuk verifikasi.'
        : step === 'pin'
        ? 'Buat master password baru (minimal 4 karakter).'
        : 'Masukkan ulang master password baru untuk konfirmasi.',
    },
    'relock': {
      tone:  'wn',
      icon:  <Lock size={22} aria-hidden="true" />,
      title: 'Mengunci...',
      desc:  '',
    },
  }[mode]

  if (!cfg) return null

  const isPasswordField = mode === 'master' || mode === 'change-master' || (mode === 'change' && step === 'master')
  const isMasterStep    = (mode === 'change' && step === 'master') || (mode === 'change-master' && step === 'master')

  const inputValue = (isMasterStep || (mode === 'change-master' && (step === 'pin' || step === 'confirm'))) ? (step === 'confirm' ? confirmVal : pwdVal)
    : mode === 'master' ? (step === 'confirm' ? confirmVal : pwdVal)
    : step === 'confirm' ? confirmVal
    : (mode === 'change' && step === 'master') ? pwdVal
    : pinVal

  const setInputValue = (v: string) => {
    if (mode === 'change-master') {
      if (step === 'confirm') setConfirmVal(v)
      else setPwdVal(v)
      return
    }
    if (isMasterStep) { setPwdVal(v); return }
    if (mode === 'master') {
      if (step === 'confirm') setConfirmVal(v)
      else setPwdVal(v)
      return
    }
    if (step === 'confirm') { setConfirmVal(v); return }
    // PIN: angka saja
    if (!/^\d*$/.test(v)) return
    setPinVal(v)
  }

  const isPinStep = !isPasswordField
  const ctaDisabled = loading || (isPinStep ? inputValue.length < 4 : !inputValue)
  const ctaLabel = loading ? 'Menyimpan...'
    : mode === 'unlock' ? 'Buka Kunci'
    : step === 'confirm' ? 'Konfirmasi & Simpan'
    : 'Lanjut'

  return (
    <ModalShell onClose={onClose} titleId={titleId} layer="dialog" refocusKey={`${mode}|${step}`}>
      <div className="rg-mh">
        <span className={`rg-mic ${cfg.tone}`}>{cfg.icon}</span>
        <div className="tx">
          <h2 id={titleId}>{cfg.title}</h2>
          {cfg.desc && <p className="sub">{cfg.desc}</p>}
        </div>
        <button type="button" className="rg-ib" onClick={onClose} aria-label="Tutup">
          <X size={20} aria-hidden="true" />
        </button>
      </div>

      <div className="rg-mb">
        {isPinStep ? (
          <PinKeypad
            value={inputValue}
            onChange={setInputValue}
            onEnter={handleSubmit}
            inputRef={inputRef}
            show={showPin}
            onToggleShow={() => setShowPin(v => !v)}
            label="PIN (angka)"
            invalid={!!error}
          />
        ) : (
          <div className="rg-pw">
            <input
              ref={inputRef}
              data-autofocus
              className="rg-in"
              type={showPwd ? 'text' : 'password'}
              inputMode="text"
              value={inputValue}
              onChange={e => setInputValue(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') handleSubmit() }}
              placeholder="Master password..."
              aria-label="Master password"
              aria-invalid={!!error || undefined}
              maxLength={50}
              style={error ? { borderColor: 'var(--danger)' } : undefined}
            />
            <button
              type="button" className="rg-ib" onClick={() => setShowPwd(v => !v)}
              aria-pressed={showPwd} aria-label={showPwd ? 'Sembunyikan password' : 'Tampilkan password'}
            >
              {showPwd ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
            </button>
          </div>
        )}

        {error && <p className="rg-err" role="alert">{error}</p>}

        <button type="button" className="rg-cta" style={{ marginTop: 14 }} onClick={handleSubmit} disabled={ctaDisabled}>
          {ctaLabel}
        </button>

        {/* Petunjuk lupa PIN (hanya saat mode unlock) */}
        {mode === 'unlock' && (
          <p className="rg-fine">Lupa PIN? Hubungi admin untuk reset via master password.</p>
        )}
      </div>
    </ModalShell>
  )
}
