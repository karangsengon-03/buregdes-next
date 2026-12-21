'use client'
// ─────────────────────────────────────────────
// Registra Desa — app/app/_components/AddRowBar.tsx (Fase 4)
// "+ Tambah baris": SATU kontrol, menempel di bawah kartu tabel/kartu dan
// di LUAR area geser. Tidak ada FAB dan tidak ada tombol tambah ganda.
// Pemanggil menyembunyikannya saat pencarian/filter aktif.
// Fase 8 (WP-A2 / D2): `disabled` (buku A.1–A.4 terkunci global) → tombol nonaktif
// + petunjuk "Buka kunci untuk menambah baris"; hanya gaya redup, ukuran tetap.
// ─────────────────────────────────────────────

import { Plus } from 'lucide-react'

export const ADD_LOCKED_HINT = 'Buka kunci untuk menambah baris'

export function AddRowBar(
  { onAdd, solo = false, disabled = false }: { onAdd: () => void; solo?: boolean; disabled?: boolean },
) {
  return (
    <button
      type="button" className={`rg-addbar${solo ? ' solo' : ''}`} onClick={onAdd}
      disabled={disabled} title={disabled ? ADD_LOCKED_HINT : undefined}
    >
      <Plus size={16} aria-hidden="true" /> Tambah baris
    </button>
  )
}
