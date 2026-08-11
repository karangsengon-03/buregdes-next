'use client'
// ─────────────────────────────────────────────
// BuRegDes Next — app/app/_components/SettingsInfoRow.tsx
// Baris info label+value read-only (dipakai di section "Tentang
// Aplikasi", halaman Pengaturan). Diekstrak dari
// app/app/settings/page.tsx (refactoring 2026-08) — perilaku TIDAK
// berubah.
//
// Diberi nama SettingsInfoRow (bukan InfoRow) karena
// components/ui/ExportModal.tsx punya komponen bernama "InfoRow" juga
// dengan styling BERBEDA (padding/font-size/alignItems berbeda —
// dirancang untuk konteks berbeda: ExportModal menampilkan value yang
// bisa panjang/wrap, Settings menampilkan value singkat satu baris).
// Nama berbeda ini murni rename untuk menghindari kebingungan "dua
// komponen nama sama, isi beda" — TIDAK digabung/disatukan, supaya
// tidak ada risiko mengubah tampilan salah satu.
// ─────────────────────────────────────────────

export function SettingsInfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div
      style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: '9px 0',
        borderBottom: '1px solid var(--border)'}}
    >
      <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>{label}</span>
      <span
        style={{
          fontSize: 12,
          fontFamily: 'var(--font-mono, "JetBrains Mono", monospace)',
          color: 'var(--text-secondary)',
          fontWeight: 600}}
      >
        {value}
      </span>
    </div>
  )
}
