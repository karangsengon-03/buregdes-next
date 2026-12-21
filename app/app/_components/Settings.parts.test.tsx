// Tes komponen kecil Pengaturan (Fase 6): pratinjau header, kartu profil, tab, baris info.
import { describe, it, expect, afterEach, vi } from 'vitest'
import { render, screen, fireEvent, cleanup } from '@testing-library/react'
import { buildHeaderSubline } from './SettingsProfilePanel'
import { SettingsProfileCard } from './SettingsProfileCard'
import { SettingsTabs, SettingsPanel, SETTINGS_TABS, tabButtonId, tabPanelId } from './SettingsTabs'
import { SettingsInfoRow } from './SettingsInfoRow'
import { FieldRow } from './FieldRow'

afterEach(() => cleanup())

describe('buildHeaderSubline', () => {
  it('Kec. · Kab. · Provinsi; bagian kosong/spasi dilewati', () => {
    expect(buildHeaderSubline({ kecamatan: 'Ciawi', kabupaten: 'Bogor', provinsi: 'Jawa Barat' })).toBe('Kec. Ciawi · Kab. Bogor · Jawa Barat')
    expect(buildHeaderSubline({ kecamatan: ' ', kabupaten: 'Bogor', provinsi: '' })).toBe('Kab. Bogor')
    expect(buildHeaderSubline({ kecamatan: '', kabupaten: '', provinsi: '' })).toBe('')
  })
})

describe('SettingsProfileCard', () => {
  it('inisial mengabaikan awalan "Desa "; nama diberi awalan "Desa " bila belum ada', () => {
    render(<SettingsProfileCard desa="Desa Mekarsari" kecamatan="" kabupaten="" provinsi="" year="2026" totalEntries={3} bookCount={6} />)
    expect(screen.getByText('M')).toBeTruthy()
    expect(screen.getByText('Desa Mekarsari')).toBeTruthy()
    expect(screen.getByText('Lengkapi di tab Profil Desa')).toBeTruthy()
  })
})

describe('SettingsTabs / SettingsPanel', () => {
  it('id tab/panel konsisten (aria-controls ↔ id, aria-labelledby ↔ id)', () => {
    render(
      <>
        <SettingsTabs tab="profil" onChange={() => {}} />
        {SETTINGS_TABS.map(t => <SettingsPanel key={t.id} id={t.id} active={t.id === 'profil'}>isi {t.id}</SettingsPanel>)}
      </>,
    )
    for (const t of SETTINGS_TABS) {
      const tabEl = document.getElementById(tabButtonId(t.id))!
      const panelEl = document.getElementById(tabPanelId(t.id))!
      expect(tabEl.getAttribute('aria-controls')).toBe(panelEl.id)
      expect(panelEl.getAttribute('aria-labelledby')).toBe(tabEl.id)
      expect(panelEl.hidden).toBe(t.id !== 'profil')
    }
  })

  it('onChange dipanggil dengan id tab yang dipilih (klik & panah)', () => {
    const onChange = vi.fn()
    render(<SettingsTabs tab="profil" onChange={onChange} />)
    fireEvent.click(screen.getByRole('tab', { name: 'Tampilan' }))
    expect(onChange).toHaveBeenLastCalledWith('tampilan')
    fireEvent.keyDown(screen.getByRole('tab', { name: 'Profil Desa' }), { key: 'ArrowRight' })
    expect(onChange).toHaveBeenLastCalledWith('keamanan')
  })

  it('tombol lain (mis. Enter) tidak mengubah tab', () => {
    const onChange = vi.fn()
    render(<SettingsTabs tab="profil" onChange={onChange} />)
    fireEvent.keyDown(screen.getByRole('tab', { name: 'Profil Desa' }), { key: 'a' })
    expect(onChange).not.toHaveBeenCalled()
  })
})

describe('SettingsInfoRow / FieldRow', () => {
  it('SettingsInfoRow: label + nilai', () => {
    render(<SettingsInfoRow label="Versi" value="v2.0.0" />)
    expect(screen.getByText('Versi')).toBeTruthy()
    expect(screen.getByText('v2.0.0')).toBeTruthy()
  })

  it('FieldRow: kontrak props lama (label, value, onChange, placeholder, disabled) tetap', () => {
    const onChange = vi.fn()
    render(<FieldRow label="Nama Desa" value="A" onChange={onChange} placeholder="ph" />)
    const input = screen.getByLabelText('Nama Desa') as HTMLInputElement
    expect(input.placeholder).toBe('ph')
    fireEvent.change(input, { target: { value: 'AB' } })
    expect(onChange).toHaveBeenCalledWith('AB')
    cleanup()
    render(<FieldRow label="X" value="" onChange={() => {}} disabled />)
    expect((screen.getByLabelText('X') as HTMLInputElement).disabled).toBe(true)
  })
})
