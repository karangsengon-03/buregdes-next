'use client'
// ─────────────────────────────────────────────
// Registra Desa — app/app/_components/SettingsProfilePanel.tsx (BARU, Fase 6)
// Tab "Profil Desa": pratinjau header langsung (dari draft), 4 kolom
// (desa, kecamatan, kabupaten, provinsi), catatan "TA mengikuti sidebar",
// tombol "Simpan Perubahan" (nonaktif sampai ada perubahan). Kolom
// "Tahun (untuk header)" DIHAPUS dari UI (G7) — `tahun` tetap ada di draft
// milik halaman dan tersimpan apa adanya (C1). Logika simpan/validasi
// tetap di settings/page.tsx (identik dengan sebelumnya).
// Placeholder netral (B9) — tanpa nama desa/wilayah contoh.
// ─────────────────────────────────────────────

import { Info, Save, CheckCircle2, TriangleAlert } from 'lucide-react'
import { formatNamaDesa } from '@/lib/desaProfile'
import { FieldRow } from './FieldRow'
import { SettingsHeading } from './SettingsTabs'

export interface ProfileDraft {
  desa:      string
  kecamatan: string
  kabupaten: string
  provinsi:  string
  /** Tidak diedit di UI; dibawa apa adanya saat menyimpan. */
  tahun:     string
}

interface SettingsProfilePanelProps {
  draft:     ProfileDraft
  loading:   boolean
  saving:    boolean
  dirty:     boolean
  complete:  boolean
  activeYear: string
  onField:   (field: 'desa' | 'kecamatan' | 'kabupaten' | 'provinsi', value: string) => void
  onSave:    () => void
}

/** Baris kedua pratinjau header: "Kec. A · Kab. B · Provinsi" (bagian kosong dilewati). */
export function buildHeaderSubline(d: Pick<ProfileDraft, 'kecamatan' | 'kabupaten' | 'provinsi'>): string {
  return [
    d.kecamatan.trim() && `Kec. ${d.kecamatan.trim()}`,
    d.kabupaten.trim() && `Kab. ${d.kabupaten.trim()}`,
    d.provinsi.trim(),
  ].filter(Boolean).join(' · ')
}

export function SettingsProfilePanel({
  draft, loading, saving, dirty, complete, activeYear, onField, onSave,
}: SettingsProfilePanelProps) {
  const badge = complete
    ? <span className="rg-bdg ok"><CheckCircle2 size={12} aria-hidden="true" />Lengkap</span>
    : <span className="rg-bdg wn"><TriangleAlert size={12} aria-hidden="true" />Belum lengkap</span>

  return (
    <>
      <SettingsHeading
        title="Profil Desa"
        hint="Dipakai pada header, cetak, dan laporan."
        badge={loading ? null : badge}
      />

      {loading ? (
        <div className="rg-hsk-w" role="status" aria-label="Memuat info desa">
          {[0, 1, 2, 3].map(i => <div key={i} className="rg-hsk tall" />)}
        </div>
      ) : (
        <>
          <div className="rg-pvw" aria-label="Pratinjau header">
            <small>PRATINJAU HEADER</small>
            <b>{formatNamaDesa(draft.desa) || 'Nama desa belum diisi'}</b>
            <span>{buildHeaderSubline(draft) || 'Kecamatan · Kabupaten · Provinsi'}</span>
          </div>

          <div className="rg-fgrid">
            <FieldRow label="Nama Desa"  value={draft.desa}      onChange={v => onField('desa', v)}      placeholder="Nama desa" />
            <FieldRow label="Kecamatan"  value={draft.kecamatan} onChange={v => onField('kecamatan', v)} placeholder="Nama kecamatan" />
            <FieldRow label="Kabupaten"  value={draft.kabupaten} onChange={v => onField('kabupaten', v)} placeholder="Nama kabupaten" />
            <FieldRow label="Provinsi"   value={draft.provinsi}  onChange={v => onField('provinsi', v)}  placeholder="Nama provinsi" />
          </div>

          <p className="rg-note">
            <Info size={16} aria-hidden="true" />
            <span>
              Tahun anggaran mengikuti pilihan <b>TA</b> di sidebar (sekarang <b>{activeYear}</b>),
              jadi tidak perlu diatur di sini.
            </span>
          </p>

          <button type="button" className="rg-cta" onClick={onSave} disabled={saving || !dirty}>
            <Save size={16} aria-hidden="true" />
            {saving ? 'Menyimpan...' : dirty ? 'Simpan Perubahan' : 'Tersimpan'}
          </button>
        </>
      )}
    </>
  )
}
