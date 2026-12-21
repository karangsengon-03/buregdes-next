'use client'
// ─────────────────────────────────────────────
// BuRegDes Next — /app/settings page (Session 6, refactored 2026-08)
// Halaman Pengaturan: Info Desa + Tahun Aktif + Tentang
//
// Refactoring 2026-08: 4 komponen helper (Section, FieldRow,
// YearButton, InfoRow) yang sebelumnya didefinisikan inline di file
// ini dipindah ke app/app/_components/ — TANPA perubahan perilaku.
// SettingsPage sendiri tidak dipecah lebih jauh (sudah cukup ringkas
// setelah 4 helper diekstrak, dan setiap section punya alasan kuat
// untuk tetap satu tempat: semuanya berbagi state draft/dirty yang
// sama).
// ─────────────────────────────────────────────

import { useState, useCallback } from 'react'
import {
  MapPin, CheckCircle2, AlertTriangle,
  Info, Building2, Save, Calendar,
  ShieldCheck, KeyRound, Lock} from 'lucide-react'
import { useSettings, APP_VERSION, APP_NAME, APP_DESC } from '@/hooks/useSettings'
import { useLock } from '@/hooks/useLock'
import { LockModal } from '@/components/ui/LockModal'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { lockAllRows } from '@/lib/lockAll'
import type { LockModalMode } from '@/components/ui/LockModal'
import { createLogger } from '@/lib/logger'

const log = createLogger('SettingsPage')

import { Section }    from '../_components/Section'
import { FieldRow }   from '../_components/FieldRow'
import { YearButton } from '../_components/YearButton'
import { SettingsInfoRow } from '../_components/SettingsInfoRow'

// ── Main Settings page ────────────────────────
export default function SettingsPage() {
  const {
    desaInfo,
    desaStatus,
    updateDesaInfo,
    isDesaComplete,
    activeYear,
    availableYears,
    setActiveYear,
    showToast} = useSettings()

  const {
    hasPin, hasMasterHash, isGlobalLocked,
    setPin, unlock, verifyMaster, setMasterHash} = useLock(activeYear)

  const [lockAllOpen, setLockAllOpen] = useState(false)
  const [lockingAll,  setLockingAll]  = useState(false)

  const handleLockAll = useCallback(async () => {
    setLockingAll(true)
    try {
      const res = await lockAllRows(activeYear)
      showToast({ message: `${res.locked} baris di semua buku TA ${activeYear} dikunci`, variant: 'success' })
      setLockAllOpen(false)
    } catch (err) {
      log.error('Gagal mengunci semua baris', err)
      showToast({ message: 'Gagal mengunci semua baris — coba lagi', variant: 'error' })
    } finally { setLockingAll(false) }
  }, [activeYear, showToast])

  const [lockOpen, setLockOpen] = useState(false)
  const [lockMode, setLockMode] = useState<LockModalMode>('set')

  const openMasterSetup = useCallback(() => {
    setLockMode(hasMasterHash ? 'change-master' : 'master')
    setLockOpen(true)
  }, [hasMasterHash])

  const openChangePIN = useCallback(() => {
    setLockMode(hasPin ? 'change' : 'set')
    setLockOpen(true)
  }, [hasPin])

  // Local draft state untuk Info Desa
  const [draft, setDraft] = useState({
    desa:       desaInfo.desa       ?? '',
    kecamatan:  desaInfo.kecamatan  ?? '',
    kabupaten:  desaInfo.kabupaten  ?? '',
    provinsi:   desaInfo.provinsi   ?? '',
    tahun:      desaInfo.tahun      ?? ''})
  const [saving, setSaving] = useState(false)
  const [dirty, setDirty]   = useState(false)

  // Sync draft saat data pertama kali masuk dari RTDB, ATAU saat
  // desaInfo berubah dari perangkat/tab lain — SELAMA user belum
  // mengetik apa pun di form ini (dirty=false).
  //
  // Fase audit 2026-08: sebelumnya dependency array sengaja hanya
  // [desaStatus] (exhaustive-deps dinonaktifkan manual) — jadi kalau
  // desaInfo berubah karena diedit dari perangkat lain SAAT halaman
  // ini terbuka lama tanpa diedit di sini, draft tidak ikut sinkron
  // sampai reload manual. Sempat diperbaiki lewat useEffect dengan
  // desaInfo sebagai dependency tambahan, tapi itu di-flag ESLint
  // set-state-in-effect (pola "Adjusting state on prop/data change in
  // an Effect"). Sekarang dipakai pola resmi "adjust state during
  // rendering" (react.dev/learn/you-might-not-need-an-effect#adjusting-
  // some-state-when-a-prop-changes) — bandingkan desaInfoKey dengan
  // nilai dari render sebelumnya LANGSUNG saat render. Guard !dirty
  // tetap dipertahankan supaya perubahan yang sedang diketik user
  // tidak pernah tertimpa otomatis.
  const desaInfoKey = JSON.stringify(desaInfo)
  const [prevDesaInfoKey, setPrevDesaInfoKey] = useState(desaInfoKey)
  if (desaStatus === 'ready' && desaInfoKey !== prevDesaInfoKey) {
    setPrevDesaInfoKey(desaInfoKey)
    if (!dirty) {
      setDraft({
        desa:      desaInfo.desa       ?? '',
        kecamatan: desaInfo.kecamatan  ?? '',
        kabupaten: desaInfo.kabupaten  ?? '',
        provinsi:  desaInfo.provinsi   ?? '',
        tahun:     desaInfo.tahun      ?? ''})
    }
  }

  const setField = useCallback((field: string, value: string) => {
    setDraft(prev => ({ ...prev, [field]: value }))
    setDirty(true)
  }, [])

  const handleSaveDesa = useCallback(async () => {
    if (!draft.desa.trim()) {
      showToast({ message: 'Nama desa tidak boleh kosong', variant: 'error' })
      return
    }
    setSaving(true)
    try {
      await updateDesaInfo(draft)
      showToast({ message: 'Info desa berhasil disimpan', variant: 'success' })
      setDirty(false)
    } catch (err) {
      log.error('Gagal menyimpan info desa', err)
      showToast({ message: 'Gagal menyimpan info desa', variant: 'error' })
    } finally {
      setSaving(false)
    }
  }, [draft, updateDesaInfo, showToast])

  const handleYearChange = useCallback(
    (year: string) => {
      setActiveYear(year)
      showToast({
        message: `Tahun aktif: ${year}`,
        variant: 'success',
        duration: 1500})
    },
    [setActiveYear, showToast]
  )

  return (
    <div
      style={{
        flex: 1,
        overflowY: 'auto',
        overflowX: 'hidden',
        WebkitOverflowScrolling: 'touch'}}
    >
      {/* Page header */}
      <div
        style={{
          padding: '16px 16px 0',
          marginBottom: 16}}
      >
        <h1
          style={{
            margin: 0,
            fontSize: 20,
            fontWeight: 800,
            color: 'var(--text-primary)',
            letterSpacing: '-0.02em'}}
        >
          Pengaturan
        </h1>
        <p style={{ margin: '4px 0 0', fontSize: 12, color: 'var(--text-muted)' }}>
          Konfigurasi aplikasi BuRegDes Next
        </p>
      </div>

      <div style={{ padding: '0 12px 24px' }}>

        {/* ── Section: Info Desa ─────────────── */}
        <Section
          icon={<MapPin size={16} style={{ color: 'var(--accent)' }} />}
          title="Info Desa"
          subtitle="Identitas desa untuk header laporan & export"
          badge={
            isDesaComplete ? (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 4,
                  padding: '3px 8px',
                  borderRadius: 8,
                  background: 'var(--success-subtle)',
                  color: 'var(--success)',
                  fontSize: 10,
                  fontWeight: 700}}
              >
                <CheckCircle2 size={11} />
                Lengkap
              </div>
            ) : (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 4,
                  padding: '3px 8px',
                  borderRadius: 8,
                  background: 'var(--warning-subtle)',
                  color: 'var(--warning)',
                  fontSize: 10,
                  fontWeight: 700}}
              >
                <AlertTriangle size={11} />
                Belum lengkap
              </div>
            )
          }
        >
          {desaStatus === 'loading' ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {[100, 80, 70, 60, 50].map((w, i) => (
                <div
                  key={i}
                  style={{
                    height: 38,
                    borderRadius: 6,
                    background: 'var(--border)',
                    width: `${w}%`,
                    animation: 'pulse 1.4s ease-in-out infinite'}}
                />
              ))}
            </div>
          ) : (
            <>
              <FieldRow
                label="Nama Desa"
                value={draft.desa}
                onChange={v => setField('desa', v)}
                placeholder="cth. Karang Sengon"
              />
              <FieldRow
                label="Kecamatan"
                value={draft.kecamatan}
                onChange={v => setField('kecamatan', v)}
                placeholder="cth. Klabang"
              />
              <FieldRow
                label="Kabupaten"
                value={draft.kabupaten}
                onChange={v => setField('kabupaten', v)}
                placeholder="cth. Bondowoso"
              />
              <FieldRow
                label="Provinsi"
                value={draft.provinsi}
                onChange={v => setField('provinsi', v)}
                placeholder="cth. Jawa Timur"
              />
              <FieldRow
                label="Tahun (untuk header)"
                value={draft.tahun}
                onChange={v => setField('tahun', v)}
                placeholder="cth. 2026"
              />

                            {/* Save button */}
              <button
                onClick={handleSaveDesa}
                disabled={saving || !dirty}
                style={{
                  width: '100%',
                  padding: '11px 16px',
                  borderRadius: 10,
                  border: 'none',
                  background: dirty ? 'var(--accent)' : 'var(--bg-elevated)',
                  color: dirty ? '#fff' : 'var(--text-muted)',
                  fontSize: 13,
                  fontWeight: 700,
                  cursor: dirty ? 'pointer' : 'not-allowed',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 7,
                  transition: 'background var(--transition-fast), color var(--transition-fast)',
                  opacity: saving ? 0.7 : 1}}
                onMouseEnter={e => {
                  if (dirty && !saving) e.currentTarget.style.background = 'var(--accent-hover)'
                }}
                onMouseLeave={e => {
                  if (dirty) e.currentTarget.style.background = 'var(--accent)'
                }}
              >
                <Save size={14} />
                {saving ? 'Menyimpan...' : dirty ? 'Simpan Info Desa' : 'Tersimpan'}
              </button>
            </>
          )}
        </Section>

        {/* ── Section: Tahun Aktif ────────────── */}
        {/* Fase audit 2026-08: sebelumnya YearButton & handleYearChange
            sudah lengkap ditulis (dan availableYears sudah diambil dari
            useSettings) tapi tidak pernah dirender di sini — satu-satunya
            cara ganti tahun aktif hanya lewat dropdown di Sidebar.
            Sekarang direnderkan sebagai kontrol tersendiri di halaman
            Pengaturan, sesuai comment file "Info Desa + Tahun Aktif +
            Tentang" — Sidebar tetap berfungsi seperti biasa (tidak
            diubah), ini hanya menambah tempat kedua yang lebih terlihat. */}
        <Section
          icon={<Calendar size={16} style={{ color: 'var(--accent)' }} />}
          title="Tahun Aktif"
          subtitle="Tahun anggaran yang sedang dikerjakan"
        >
          <div style={{ display: 'flex', gap: 8 }}>
            {availableYears.map(y => (
              <YearButton
                key={y}
                year={y}
                active={y === activeYear}
                onClick={() => handleYearChange(y)}
              />
            ))}
          </div>
        </Section>

                {/* ── Section: Keamanan ──────────────── */}
        <Section
          icon={<ShieldCheck size={16} style={{ color: 'var(--warning)' }} />}
          title="Keamanan"
        >
          {/* PIN kunci buku */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 0', borderBottom: '1px solid var(--border)' }}>
            <div>
              <p style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', margin: '0 0 2px' }}>
                PIN Kunci Buku
              </p>
              <p style={{ fontSize: 12, color: 'var(--text-muted)', margin: 0 }}>
                {hasPin ? (isGlobalLocked ? 'Buku sedang terkunci' : 'PIN aktif — buku tidak terkunci') : 'Belum ada PIN'}
              </p>
            </div>
            <button
              onClick={openChangePIN}
              style={{
                display: 'flex', alignItems: 'center', gap: 6,
                padding: '8px 14px', borderRadius: 8, fontSize: 12, fontWeight: 600,
                border: '1px solid var(--border)', background: 'var(--bg-elevated)',
                color: 'var(--text-secondary)', cursor: 'pointer', flexShrink: 0}}
            >
              <KeyRound size={13} />
              {hasPin ? 'Ganti PIN' : 'Set PIN'}
            </button>
          </div>
          {/* Kunci semua baris */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, padding: '12px 0', borderBottom: '1px solid var(--border)' }}>
            <div>
              <p style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', margin: '0 0 2px' }}>
                Kunci Semua Baris
              </p>
              <p style={{ fontSize: 12, color: 'var(--text-muted)', margin: 0 }}>
                Mengunci setiap baris di semua buku (A.1–A.6) untuk TA {activeYear} sekaligus
              </p>
            </div>
            <button
              onClick={() => setLockAllOpen(true)}
              style={{
                display: 'flex', alignItems: 'center', gap: 6,
                padding: '8px 14px', borderRadius: 8, fontSize: 12, fontWeight: 600,
                border: '1px solid var(--border)', background: 'var(--bg-elevated)',
                color: 'var(--text-secondary)', cursor: 'pointer', flexShrink: 0}}
            >
              <Lock size={13} />
              Kunci semua
            </button>
          </div>
          {/* Master password */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 0' }}>
            <div>
              <p style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', margin: '0 0 2px' }}>
                Master Password
              </p>
              <p style={{ fontSize: 12, color: 'var(--text-muted)', margin: 0 }}>
                {hasMasterHash ? 'Sudah diset — dipakai jika lupa PIN' : 'Belum diset — direkomendasikan'}
              </p>
            </div>
            <button
              onClick={openMasterSetup}
              style={{
                display: 'flex', alignItems: 'center', gap: 6,
                padding: '8px 14px', borderRadius: 8, fontSize: 12, fontWeight: 600,
                border: '1px solid var(--border)', background: 'var(--bg-elevated)',
                color: 'var(--text-secondary)', cursor: 'pointer', flexShrink: 0}}
            >
              <ShieldCheck size={13} />
              {hasMasterHash ? 'Ganti' : 'Set'}
            </button>
          </div>
        </Section>

        {/* ── Section: Tentang Aplikasi ──────── */}
        <Section
          icon={<Info size={16} style={{ color: 'var(--accent)' }} />}
          title="Tentang Aplikasi"
        >
          {/* App identity */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 12,
              padding: '4px 0 14px',
              borderBottom: '1px solid var(--border)',
              marginBottom: 4}}
          >
            <div
              style={{
                width: 48,
                height: 48,
                borderRadius: 12,
                background: 'var(--accent-subtle)',
                border: '1.5px solid var(--accent)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0}}
            >
              <Building2 size={22} style={{ color: 'var(--accent)' }} />
            </div>
            <div>
              <p style={{ margin: 0, fontSize: 15, fontWeight: 800, color: 'var(--text-primary)', letterSpacing: '-0.01em' }}>
                {APP_NAME}
              </p>
              <p style={{ margin: '2px 0 0', fontSize: 11, color: 'var(--text-muted)', lineHeight: 1.5 }}>
                {APP_DESC}
              </p>
            </div>
          </div>

          <SettingsInfoRow label="Versi" value={`v${APP_VERSION}`} />
          <SettingsInfoRow label="Stack" value="Next.js · Firebase · TypeScript" />
          <SettingsInfoRow label="Deploy" value="Vercel · Auto" />

                  </Section>

      </div>

      {/* LockModal — Session 9 */}
      <ConfirmDialog
        open={lockAllOpen} title="Kunci Semua Baris"
        message={`Semua baris di buku A.1–A.6 untuk TA ${activeYear} akan dikunci. Baris yang ditambahkan setelahnya tetap terbuka. Kunci tiap baris bisa dibuka satu per satu.`}
        confirmLabel="Kunci semua" onConfirm={handleLockAll} onCancel={() => setLockAllOpen(false)} loading={lockingAll}
      />
      <LockModal
        open={lockOpen}
        mode={lockMode}
        onClose={() => setLockOpen(false)}
        onSetPin={setPin}
        onUnlock={unlock}
        onVerifyMaster={verifyMaster}
        onSetMaster={setMasterHash}
      />
    </div>
  )
}
