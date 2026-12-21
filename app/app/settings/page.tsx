'use client'
// ─────────────────────────────────────────────
// Registra Desa — /app/settings (dirombak Fase 6 — G7)
// Pengaturan bertab: kartu profil desa + 4 tab (WAI-ARIA tabs):
//  · Profil Desa — pratinjau header, 4 kolom, "Simpan Perubahan";
//  · Keamanan    — PIN Kunci Buku + Master Password (memicu LockModal);
//  · Tampilan    — tema 3 kartu + ukuran teks Normal/Besar;
//  · Tentang     — versi, stack, deploy.
// DIHAPUS dari UI: kolom "Tahun (untuk header)" dan kartu "Tahun Aktif"
// (tahun dipilih di sidebar). `desaInfo.tahun` TETAP ada di tipe/RTDB/backup
// dan nilai tersimpannya dibawa apa adanya lewat `draft` saat menyimpan (C1).
//
// LOGIKA TIDAK BERUBAH dari versi sebelumnya: draft + penyesuaian state
// saat render (pola resmi React, guard !dirty), handleSaveDesa (validasi
// nama desa, toast, log.error), state & pemicu LockModal (mode set/change/
// master/change-master). LockModal SELALU terpasang dengan `open` berubah
// (B30: langkah awal direset lewat perubahan kunci open|mode).
// Komponen tampilan: app/app/_components/Settings*.tsx.
// ─────────────────────────────────────────────

import { useState, useCallback } from 'react'
import { useSettings, APP_VERSION, APP_NAME } from '@/hooks/useSettings'
import { useLock } from '@/hooks/useLock'
import { useOverview } from '@/hooks/useOverview'
import { LockModal } from '@/components/ui/LockModal'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { lockAllRows } from '@/lib/lockAll'
import type { LockModalMode } from '@/components/ui/LockModal'
import { BOOKS } from '@/constants/books'
import { createLogger } from '@/lib/logger'

import { SettingsTabs, SettingsPanel, type SettingsTabId } from '../_components/SettingsTabs'
import { SettingsProfileCard } from '../_components/SettingsProfileCard'
import { SettingsProfilePanel, type ProfileDraft } from '../_components/SettingsProfilePanel'
import { SettingsSecurityPanel } from '../_components/SettingsSecurityPanel'
import { SettingsAppearancePanel } from '../_components/SettingsAppearancePanel'
import { SettingsAboutPanel } from '../_components/SettingsAboutPanel'

const log = createLogger('SettingsPage')

// ── Main Settings page ────────────────────────
export default function SettingsPage() {
  const {
    desaInfo,
    desaStatus,
    updateDesaInfo,
    isDesaComplete,
    activeYear,
    showToast} = useSettings()

  const {
    hasPin, hasMasterHash, isGlobalLocked,
    setPin, unlock, verifyMaster, setMasterHash} = useLock(activeYear)

  const { bookCounts } = useOverview()
  const totalEntries = bookCounts
    ? BOOKS.reduce((n, b) => n + (bookCounts[b.id] ?? 0), 0)
    : null

  // Tab aktif TIDAK disimpan — selalu mulai di Profil Desa.
  const [tab, setTab] = useState<SettingsTabId>('profil')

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

  // Local draft state untuk Info Desa (`tahun` dibawa apa adanya — tidak diedit di UI)
  const [draft, setDraft] = useState<ProfileDraft>({
    desa:       desaInfo.desa       ?? '',
    kecamatan:  desaInfo.kecamatan  ?? '',
    kabupaten:  desaInfo.kabupaten  ?? '',
    provinsi:   desaInfo.provinsi   ?? '',
    tahun:      desaInfo.tahun      ?? ''})
  const [saving, setSaving] = useState(false)
  const [dirty, setDirty]   = useState(false)

  // Sync draft saat data pertama kali masuk dari RTDB, ATAU saat desaInfo
  // berubah dari perangkat/tab lain — SELAMA user belum mengetik apa pun di
  // form ini (dirty=false). Pola "adjust state during rendering"
  // (react.dev/learn/you-might-not-need-an-effect#adjusting-some-state-when-
  // a-prop-changes), bukan setState di effect. Guard !dirty menjaga ketikan
  // user tidak pernah tertimpa otomatis. (Tidak berubah dari sebelumnya.)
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

  return (
    <div className="rg-pg">
      <div className="rg-ct">
        <div className="rg-ph">
          <div className="rg-pt">
            <h1>Pengaturan</h1>
            <p>Kelola profil desa, keamanan, dan tampilan</p>
          </div>
        </div>

        <div className="rg-sgrid">
          <div className="rg-sl">
            <SettingsProfileCard
              desa={desaInfo.desa ?? ''}
              kecamatan={desaInfo.kecamatan ?? ''}
              kabupaten={desaInfo.kabupaten ?? ''}
              provinsi={desaInfo.provinsi ?? ''}
              year={activeYear}
              totalEntries={totalEntries}
              bookCount={BOOKS.length}
            />
            <SettingsTabs tab={tab} onChange={setTab} />
          </div>

          <div className="rg-sps">
            <SettingsPanel id="profil" active={tab === 'profil'}>
              <SettingsProfilePanel
                draft={draft}
                loading={desaStatus === 'loading'}
                saving={saving}
                dirty={dirty}
                complete={isDesaComplete}
                activeYear={activeYear}
                onField={setField}
                onSave={handleSaveDesa}
              />
            </SettingsPanel>

            <SettingsPanel id="keamanan" active={tab === 'keamanan'}>
              <SettingsSecurityPanel
                hasPin={hasPin}
                hasMasterHash={hasMasterHash}
                isGlobalLocked={isGlobalLocked}
                onChangePin={openChangePIN}
                onMaster={openMasterSetup}
                onLockAllRows={() => setLockAllOpen(true)}
                year={activeYear}
              />
            </SettingsPanel>

            <SettingsPanel id="tampilan" active={tab === 'tampilan'}>
              <SettingsAppearancePanel />
            </SettingsPanel>

            <SettingsPanel id="tentang" active={tab === 'tentang'}>
              <SettingsAboutPanel name={APP_NAME} version={APP_VERSION} />
            </SettingsPanel>
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={lockAllOpen} tone="primary" title="Kunci Semua Baris"
        message={`Semua baris di buku A.1–A.6 untuk TA ${activeYear} akan dikunci. Baris yang ditambahkan setelahnya tetap terbuka. Kunci tiap baris bisa dibuka satu per satu.`}
        confirmLabel="Kunci semua" onConfirm={handleLockAll} onCancel={() => setLockAllOpen(false)} loading={lockingAll}
      />

      {/* LockModal — Session 9 (selalu terpasang; lihat B30) */}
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
