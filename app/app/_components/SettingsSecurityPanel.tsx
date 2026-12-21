'use client'
// ─────────────────────────────────────────────
// Registra Desa — app/app/_components/SettingsSecurityPanel.tsx (BARU, Fase 6)
// Tab "Keamanan": PIN Kunci Buku dan Master Password. Status memakai logika
// YANG SUDAH ADA (useLock): "Belum ada PIN" / "PIN aktif — buku tidak
// terkunci" / "Buku sedang terkunci"; master "Sudah diset — dipakai jika
// lupa PIN" / "Belum diset — direkomendasikan". Tombol hanya memanggil
// callback halaman (openChangePIN / openMasterSetup → mode LockModal yang
// tepat); komponen ini tidak menyentuh kunci/RTDB.
// ─────────────────────────────────────────────

import { Info, KeyRound, Lock, LockKeyhole, ShieldCheck } from 'lucide-react'
import { SettingsHeading } from './SettingsTabs'

interface SettingsSecurityPanelProps {
  hasPin:         boolean
  hasMasterHash:  boolean
  isGlobalLocked: boolean
  onChangePin:    () => void
  onMaster:       () => void
  /** v2.1: kunci SEMUA baris semua buku pada tahun aktif (membuka ConfirmDialog di halaman). */
  onLockAllRows?: () => void
  year?:          string
}

export function SettingsSecurityPanel({
  hasPin, hasMasterHash, isGlobalLocked, onChangePin, onMaster, onLockAllRows, year,
}: SettingsSecurityPanelProps) {
  const pinStatus = hasPin
    ? (isGlobalLocked ? 'Buku sedang terkunci' : 'PIN aktif — buku tidak terkunci')
    : 'Belum ada PIN'
  const masterStatus = hasMasterHash
    ? 'Sudah diset — dipakai jika lupa PIN'
    : 'Belum diset — direkomendasikan'

  return (
    <>
      <SettingsHeading title="Keamanan" hint="Atur PIN untuk mengunci buku register." />

      <div className="rg-srow">
        <span className="rg-sic" aria-hidden="true"><Lock size={20} /></span>
        <div className="rg-sx">
          <b>PIN Kunci Buku</b>
          <small>Dipakai untuk membuka buku yang dikunci</small>
          <em><i className={`rg-sd ${hasPin ? (isGlobalLocked ? 'lk' : 'ok') : 'wn'}`} aria-hidden="true" />{pinStatus}</em>
        </div>
        <button type="button" className="rg-btn" onClick={onChangePin}>
          <KeyRound size={16} aria-hidden="true" />
          {hasPin ? 'Ganti PIN' : 'Set PIN'}
        </button>
      </div>

      <div className="rg-srow">
        <span className="rg-sic" aria-hidden="true"><ShieldCheck size={20} /></span>
        <div className="rg-sx">
          <b>Master Password</b>
          <small>Dipakai jika lupa PIN</small>
          <em><i className={`rg-sd ${hasMasterHash ? 'ok' : 'wn'}`} aria-hidden="true" />{masterStatus}</em>
        </div>
        <button type="button" className="rg-btn" onClick={onMaster}>
          <ShieldCheck size={16} aria-hidden="true" />
          {hasMasterHash ? 'Ganti' : 'Set'}
        </button>
      </div>

      {onLockAllRows && (
        <div className="rg-srow">
          <span className="rg-sic" aria-hidden="true"><LockKeyhole size={20} /></span>
          <div className="rg-sx">
            <b>Kunci Semua Baris</b>
            <small>Mengunci setiap baris di semua buku (A.1–A.6){year ? ` untuk TA ${year}` : ''} sekaligus</small>
          </div>
          <button type="button" className="rg-btn" onClick={onLockAllRows}>
            <LockKeyhole size={16} aria-hidden="true" />
            Kunci semua
          </button>
        </div>
      )}

      <p className="rg-note">
        <Info size={16} aria-hidden="true" />
        <span>
          Kunci buku berlaku untuk buku <b>A.1–A.4</b>. Buku surat masuk dan surat keluar
          (A.5–A.6) tidak memakai kunci buku.
        </span>
      </p>
    </>
  )
}
