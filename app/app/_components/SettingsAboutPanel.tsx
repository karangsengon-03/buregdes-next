'use client'
// ─────────────────────────────────────────────
// Registra Desa — app/app/_components/SettingsAboutPanel.tsx (BARU, Fase 6)
// Tab "Tentang": logo + nama + tagline, versi (APP_VERSION dari
// package.json lewat hooks/useSettings), stack, deploy. Nama/versi datang
// lewat props supaya komponen tetap murni.
// ─────────────────────────────────────────────

import { Logo } from '@/components/brand/Logo'
import { SettingsHeading } from './SettingsTabs'
import { SettingsInfoRow } from './SettingsInfoRow'

export function SettingsAboutPanel({ name, version }: { name: string; version: string }) {
  return (
    <>
      <SettingsHeading title="Tentang Aplikasi" hint="Informasi versi dan platform." />
      <div className="rg-abt">
        <Logo size={52} decorative />
        <div>
          <b>{name}</b>
          <small>Buku Register Administrasi Desa</small>
        </div>
      </div>
      <SettingsInfoRow label="Versi" value={`v${version}`} />
      <SettingsInfoRow label="Stack" value="Next.js · Firebase · TypeScript" />
      <SettingsInfoRow label="Deploy" value="Vercel · Auto" />
    </>
  )
}
