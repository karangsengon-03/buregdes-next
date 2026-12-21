'use client'
// ─────────────────────────────────────────────
// BuRegDes Next — useHistory / useRowHistory (v1.3.0, jejak audit)
//
// Model data & alasannya: lihat lib/audit.ts.
//
// Perbaikan dibanding versi sebelumnya:
//  • Feed per BUKU & per TAHUN, diambil lewat limitToLast pada kunci push
//    (= entri TERBARU). Sebelumnya limitToLast(60) pada /history/{buku}
//    mengambil 60 BARIS berindeks tertinggi, sehingga riwayat baris-baris
//    lama tidak pernah tampil di buku > 60 baris.
//  • Feed per BARIS memakai rowUid (stabil) — bukan posisi.
//  • Mencatat nilai LAMA, tambah baris, hapus baris (+ salinan baris untuk
//    pemulihan), dan restore.
//  • /history lama tetap dibaca (read-only, ditandai legacy).
// ─────────────────────────────────────────────

import { useEffect, useState, useCallback, useMemo } from 'react'
import { database, auth } from '@/lib/firebase'
import {
  ref, query, limitToLast, onValue, push, update, serverTimestamp,
} from 'firebase/database'
import { createLogger } from '@/lib/logger'
import {
  AUDIT_FEED_LIMIT, AUDIT_ROW_LIMIT,
  parseAuditFeed, parseLegacyHistory, mergeAudit,
  type AuditEntry, type AuditInput,
} from '@/lib/audit'

const log = createLogger('useHistory')

export type { AuditEntry, AuditInput }
/** Alias kompatibilitas untuk komponen yang masih mengimpor nama lama. */
export type HistoryEntry = AuditEntry

const LEGACY_LIMIT = 60

export function useHistory(bookId: string, year: string) {
  const [fresh,  setFresh]  = useState<AuditEntry[]>([])
  const [legacy, setLegacy] = useState<AuditEntry[]>([])
  const [freshReady,  setFreshReady]  = useState(false)
  const [legacyReady, setLegacyReady] = useState(false)

  // Feed baru: audit/{tahun}/{buku}
  useEffect(() => {
    if (!bookId || !year) return
    const q = query(ref(database, `audit/${year}/${bookId}`), limitToLast(AUDIT_FEED_LIMIT))
    const unsub = onValue(q, snap => {
      setFresh(parseAuditFeed(snap.val(), { bookId, year }))
      setFreshReady(true)
    }, err => {
      log.error('Gagal memuat riwayat', err)
      setFreshReady(true)
    })
    return () => { unsub(); setFreshReady(false) }
  }, [bookId, year])

  // Feed lama (read-only): history/{buku}
  useEffect(() => {
    if (!bookId) return
    const q = query(ref(database, `history/${bookId}`), limitToLast(LEGACY_LIMIT))
    const unsub = onValue(q, snap => {
      setLegacy(parseLegacyHistory(snap.val(), bookId, year))
      setLegacyReady(true)
    }, err => {
      log.warn('Gagal memuat riwayat lama', err)
      setLegacyReady(true)
    })
    return () => { unsub(); setLegacyReady(false) }
  }, [bookId, year])

  const entries = useMemo(() => mergeAudit(fresh, legacy), [fresh, legacy])
  const status: 'loading' | 'ready' = freshReady && legacyReady ? 'ready' : 'loading'

  /** Catat satu aksi. Gagal mencatat TIDAK boleh menggagalkan aksi utama → error hanya dilog. */
  const logAction = useCallback(async (input: AuditInput) => {
    const user = auth.currentUser
    if (!user) return
    try {
      const userName = user.displayName || user.email?.split('@')[0] || 'Pengguna'
      const feedRef  = ref(database, `audit/${input.year}/${input.bookId}`)
      const key      = push(feedRef).key
      if (!key) return
      const entry = {
        action:   input.action,
        bookId:   input.bookId,
        year:     input.year,
        rowUid:   input.rowUid ?? null,
        rowNo:    input.rowNo ?? null,
        key:      input.key ?? '',
        colLabel: input.colLabel ?? '',
        oldVal:   input.oldVal ?? null,
        newVal:   input.newVal ?? null,
        snapshot: input.snapshot ?? null,
        note:     input.note ?? '',
        ts:       serverTimestamp(),
        user:     userName,
        uid:      user.uid,
      }
      const updates: Record<string, unknown> = {
        [`audit/${input.year}/${input.bookId}/${key}`]: entry,
      }
      if (input.rowUid) {
        updates[`auditRow/${input.year}/${input.bookId}/${input.rowUid}/${key}`] = entry
      }
      await update(ref(database), updates)
    } catch (err) {
      log.error('Gagal mencatat riwayat', err)
    }
  }, [])

  return { entries, legacyEntries: legacy, status, logAction }
}

/** Riwayat satu baris (berdasar rowUid) + entri legacy yang membawa rowUid sama. */
export function useRowHistory(
  bookId: string, year: string, rowUid: string | null | undefined, legacyEntries: AuditEntry[],
) {
  const [fresh, setFresh] = useState<AuditEntry[]>([])
  const [ready, setReady] = useState(false)

  useEffect(() => {
    if (!bookId || !year || !rowUid) return
    const q = query(
      ref(database, `auditRow/${year}/${bookId}/${rowUid}`),
      limitToLast(AUDIT_ROW_LIMIT),
    )
    const unsub = onValue(q, snap => {
      setFresh(parseAuditFeed(snap.val(), { bookId, year }))
      setReady(true)
    }, err => {
      log.error('Gagal memuat riwayat baris', err)
      setReady(true)
    })
    return () => { unsub(); setReady(false); setFresh([]) }
  }, [bookId, year, rowUid])

  const entries = useMemo(
    () => rowUid
      ? mergeAudit(fresh, legacyEntries.filter(e => e.rowUid === rowUid))
      : [],
    [fresh, legacyEntries, rowUid],
  )
  const status: 'loading' | 'ready' = !rowUid || ready ? 'ready' : 'loading'
  return { entries, status }
}
