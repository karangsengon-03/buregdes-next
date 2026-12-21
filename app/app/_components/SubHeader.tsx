'use client'
// ─────────────────────────────────────────────
// BuRegDes Next — app/app/_components/SubHeader.tsx
// Toolbar 2-baris di bawah Header utama: toggle tabel/card, tombol
// riwayat edit, tombol kunci global, badge hasil pencarian. Diekstrak
// dari app/app/page.tsx (refactoring 2026-08) — perilaku TIDAK
// berubah. Menerima handler siap pakai (bukan setter state mentah)
// supaya AppPage tetap satu-satunya pemegang state — konsisten dengan
// pola EntryCard/CardEditModal yang sudah diekstrak sebelumnya.
// ─────────────────────────────────────────────

import { History, Lock, Unlock, LayoutList, LayoutGrid, ListPlus } from 'lucide-react'
import type { ViewMode } from '@/types'
import { ActionBtn } from './ActionBtn'

interface SubHeaderProps {
  viewMode:        ViewMode
  onSetViewMode:   (mode: ViewMode) => void
  onOpenHistory:   () => void
  /** Buka dialog tambah baris sub-nomor (200a, 200b, …). Tidak diberikan → tombol tidak tampil. */
  onAddSubRow?:    () => void
  hasHistoryEntries: boolean
  /** null berarti tombol kunci disembunyikan sepenuhnya (A5/A6 tidak punya global lock). */
  lockButton: {
    onOpen:          () => void
    isGlobalLocked:  boolean
    unlockedSession: boolean
    hasPin:          boolean
  } | null
  isFiltering:     boolean
  filteredCount:   number
  totalCount:      number
}

export function SubHeader({
  viewMode, onSetViewMode, onOpenHistory, onAddSubRow, hasHistoryEntries,
  lockButton, isFiltering, filteredCount, totalCount,
}: SubHeaderProps) {
  return (
    <div style={{ background: 'var(--bg-card)', borderBottom: '1px solid var(--border)', flexShrink: 0 }}>
      <div style={{ padding: '0 8px', display: 'flex', alignItems: 'center', gap: 4, height: 44 }}>
        {/* View toggle */}
        <div style={{ display: 'flex', borderRadius: 7, border: '1px solid var(--border)', overflow: 'hidden', flexShrink: 0 }}>
          <button onClick={() => onSetViewMode('table')} title="Tampilan Tabel"
            style={{ width: 36, height: 36, display: 'flex', alignItems: 'center', justifyContent: 'center', border: 'none', cursor: 'pointer', background: viewMode === 'table' ? 'var(--accent)' : 'transparent', color: viewMode === 'table' ? '#fff' : 'var(--text-muted)' }}>
            <LayoutList size={16} />
          </button>
          <button onClick={() => onSetViewMode('card')} title="Tampilan Card"
            style={{ width: 36, height: 36, display: 'flex', alignItems: 'center', justifyContent: 'center', border: 'none', borderLeft: '1px solid var(--border)', cursor: 'pointer', background: viewMode === 'card' ? 'var(--accent)' : 'transparent', color: viewMode === 'card' ? '#fff' : 'var(--text-muted)' }}>
            <LayoutGrid size={16} />
          </button>
        </div>

        <div style={{ width: 1, height: 24, background: 'var(--border)', flexShrink: 0, margin: '0 2px' }} />

        <ActionBtn onClick={onOpenHistory} title="Riwayat Edit" active={hasHistoryEntries} activeColor="var(--warning)" activeBg="rgba(245,158,11,0.08)">
          <History size={16} />
        </ActionBtn>

        {onAddSubRow && (
          <ActionBtn onClick={onAddSubRow} title="Tambah baris sub-nomor (a, b, c …)">
            <ListPlus size={16} />
          </ActionBtn>
        )}

        {lockButton && (
          <>
            <div style={{ width: 1, height: 24, background: 'var(--border)', flexShrink: 0, margin: '0 2px' }} />
            <ActionBtn onClick={lockButton.onOpen}
              title={lockButton.isGlobalLocked ? 'Terkunci — tap untuk buka' : lockButton.unlockedSession ? 'Kunci sekarang' : lockButton.hasPin ? 'Set PIN / Kunci' : 'Set PIN Kunci'}
              active={lockButton.isGlobalLocked}
              activeColor="var(--warning)" activeBg="rgba(245,158,11,0.10)" activeBorder="rgba(245,158,11,0.4)">
              {lockButton.isGlobalLocked ? <Lock size={16} /> : lockButton.unlockedSession ? <Lock size={16} /> : <Unlock size={16} />}
            </ActionBtn>
          </>
        )}

        {isFiltering && (
          <span style={{ fontSize: 11, color: 'var(--text-muted)', marginLeft: 4 }}>
            {filteredCount}/{totalCount}
          </span>
        )}
      </div>
    </div>
  )
}
