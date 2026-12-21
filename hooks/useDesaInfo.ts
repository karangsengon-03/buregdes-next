'use client'
// ─────────────────────────────────────────────
// BuRegDes Next — useDesaInfo
// Firebase RTDB listener + update untuk info desa
// Path: desaInfo (ROOT level)
//
// Fase audit 2026-08: sebelumnya default status 'idle' lalu di-set
// 'loading' lewat setState di awal useEffect (dependency array kosong,
// jadi effect ini hanya jalan sekali saat mount) — di-flag ESLint
// set-state-in-effect. Karena effect ini SELALU langsung mulai loading
// begitu komponen mount (tidak ada fase 'idle' yang teramati terpisah
// dari 'loading' di UI manapun), default state langsung dijadikan
// 'loading' — menghilangkan kebutuhan setState di awal effect sama
// sekali, bukan sekadar membungkam linter.
// ─────────────────────────────────────────────

import { useState, useEffect, useCallback } from 'react'
import { db } from '@/lib/firebase'
import { ref, onValue, update } from 'firebase/database'
import { rememberDesaLabel } from '@/lib/session'
import type { DesaInfo } from '@/types'
import { createLogger } from '@/lib/logger'

const log = createLogger('useDesaInfo')

export const DEFAULT_DESA_INFO: DesaInfo = {
  desa: '',
  kecamatan: '',
  kabupaten: '',
  provinsi: '',
  tahun: String(new Date().getFullYear()),
}

const RTDB_PATH = 'desaInfo'

interface UseDesaInfoReturn {
  desaInfo: DesaInfo
  status: 'loading' | 'ready' | 'error'
  updateDesaInfo: (data: Partial<DesaInfo>) => Promise<void>
}

export function useDesaInfo(): UseDesaInfoReturn {
  const [desaInfo, setDesaInfo] = useState<DesaInfo>(DEFAULT_DESA_INFO)
  const [status, setStatus]     = useState<'loading' | 'ready' | 'error'>('loading')

  useEffect(() => {
    const infoRef = ref(db, RTDB_PATH)

    const unsub = onValue(
      infoRef,
      (snap) => {
        if (snap.exists()) {
          const info = { ...DEFAULT_DESA_INFO, ...(snap.val() as DesaInfo) }
          setDesaInfo(info)
          rememberDesaLabel(info) // dipakai layar login (yang tidak boleh baca RTDB sebelum login)
        } else {
          setDesaInfo(DEFAULT_DESA_INFO)
        }
        setStatus('ready')
      },
      (err) => {
        log.error('Gagal memuat info desa', err)
        setStatus('error')
      }
    )

    // PENTING: hanya `unsub()` — JANGAN memanggil off(infoRef). off() tanpa
    // callback melepas SEMUA listener di path itu (termasuk milik Header yang
    // tetap ter-mount), sehingga nama desa di Header berhenti ter-update.
    return () => unsub()
  }, [])

  const updateDesaInfo = useCallback(async (data: Partial<DesaInfo>) => {
    const infoRef = ref(db, RTDB_PATH)
    await update(infoRef, data)
  }, [])

  return { desaInfo, status, updateDesaInfo }
}
