'use client'
// ─────────────────────────────────────────────
// Registra Desa — app/app/_components/SettingsInfoRow.tsx (ditulis ulang Fase 6)
// Baris "label — nilai" tab Tentang. Diberi nama SettingsInfoRow (bukan
// InfoRow) karena components/ui/ExportModal.tsx punya InfoRow lain dengan
// gaya berbeda — keduanya sengaja TIDAK digabung. Gaya: kelas `.rg-sir`
// (rem, ikut Teks Besar); nilai bergaya mono.
// ─────────────────────────────────────────────

export function SettingsInfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="rg-sir">
      <span>{label}</span>
      <b>{value}</b>
    </div>
  )
}
