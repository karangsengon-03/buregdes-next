// ─────────────────────────────────────────────
// BuRegDes Next — lib/audit.ts
// Model jejak audit (v1.3.0). Fungsi MURNI (tanpa Firebase) agar bisa dites.
//
// Path RTDB (aditif — tidak menyentuh /history lama):
//   audit/{tahun}/{bookId}/{pushKey}                → feed per buku (terbaru = key terbesar)
//   auditRow/{tahun}/{bookId}/{rowUid}/{pushKey}    → feed per baris (stabil walau baris bergeser)
// Kunci push Firebase berurutan menurut waktu, jadi limitToLast(N) =
// N entri TERBARU tanpa perlu `.indexOn` di Rules.
//
// Path lama /history/{bookId}/{indeksBaris}/{pushKey} (tanpa tahun) tetap
// dibaca read-only dan ditandai `legacy`.
// ─────────────────────────────────────────────

export type AuditAction = 'edit' | 'add' | 'delete' | 'restore'

export interface AuditEntry {
  _pushKey: string
  action:   AuditAction
  bookId:   string
  year:     string
  rowUid:   string | null
  rowNo:    string | number | null
  key:      string
  colLabel: string
  oldVal:   string | number | null
  newVal:   string | number | null
  /** Hanya action 'delete': salinan seluruh baris (tanpa _id) supaya bisa dipulihkan. */
  snapshot: Record<string, string | number> | null
  note:     string
  ts:       number
  user:     string
  uid:      string
  /** Entri dari /history lama (tanpa tahun). */
  legacy:   boolean
  /** Indeks baris saat dicatat — hanya untuk entri legacy. */
  ri:       number | null
}

export type AuditInput = Partial<Omit<AuditEntry, '_pushKey' | 'ts' | 'user' | 'uid' | 'legacy' | 'ri'>> & {
  action: AuditAction
  bookId: string
  year:   string
}

export const AUDIT_FEED_LIMIT = 100
export const AUDIT_ROW_LIMIT  = 50

const isObj = (v: unknown): v is Record<string, unknown> =>
  !!v && typeof v === 'object' && !Array.isArray(v)

const prim = (v: unknown): string | number | null =>
  typeof v === 'string' || typeof v === 'number' ? v : null

/** Normalisasi satu entri mentah dari RTDB → AuditEntry (nilai hilang diberi default aman). */
export function normalizeAudit(pushKey: string, raw: unknown, fallback: { bookId: string; year: string }): AuditEntry | null {
  if (!isObj(raw)) return null
  const action = raw.action
  return {
    _pushKey: pushKey,
    action:   action === 'add' || action === 'delete' || action === 'restore' ? action : 'edit',
    bookId:   typeof raw.bookId === 'string' ? raw.bookId : fallback.bookId,
    year:     typeof raw.year === 'string' ? raw.year : fallback.year,
    rowUid:   typeof raw.rowUid === 'string' ? raw.rowUid : null,
    rowNo:    prim(raw.rowNo),
    key:      typeof raw.key === 'string' ? raw.key : '',
    colLabel: typeof raw.colLabel === 'string' ? raw.colLabel : '',
    oldVal:   prim(raw.oldVal),
    newVal:   prim(raw.newVal),
    snapshot: isObj(raw.snapshot) ? (raw.snapshot as Record<string, string | number>) : null,
    note:     typeof raw.note === 'string' ? raw.note : '',
    ts:       typeof raw.ts === 'number' ? raw.ts : 0,
    user:     typeof raw.user === 'string' && raw.user ? raw.user : 'Pengguna',
    uid:      typeof raw.uid === 'string' ? raw.uid : '',
    legacy:   false,
    ri:       null,
  }
}

/** Snapshot feed (object keyed by pushKey) → entri terbaru dulu. */
export function parseAuditFeed(raw: unknown, fallback: { bookId: string; year: string }): AuditEntry[] {
  if (!isObj(raw)) return []
  const out: AuditEntry[] = []
  for (const [k, v] of Object.entries(raw)) {
    const e = normalizeAudit(k, v, fallback)
    if (e) out.push(e)
  }
  return out.sort((a, b) => b.ts - a.ts)
}

/**
 * Snapshot /history/{bookId} lama: array/object grup-per-baris, tiap grup
 * object keyed by pushKey. Dipertahankan agar riwayat lama tetap terlihat.
 */
export function parseLegacyHistory(raw: unknown, bookId: string, year: string): AuditEntry[] {
  if (!raw || typeof raw !== 'object') return []
  const groups: Array<[string, unknown]> = Array.isArray(raw)
    ? raw.map((g, i) => [String(i), g] as [string, unknown])
    : Object.entries(raw as Record<string, unknown>)
  const out: AuditEntry[] = []
  for (const [groupKey, group] of groups) {
    if (!isObj(group)) continue
    for (const [pushKey, entry] of Object.entries(group)) {
      if (!isObj(entry)) continue
      const e = normalizeAudit(pushKey, { ...entry, action: 'edit' }, { bookId, year })
      if (!e) continue
      e.legacy = true
      e.ri = typeof entry.ri === 'number' ? entry.ri : Number(groupKey) || 0
      out.push(e)
    }
  }
  return out
}

/** Gabungkan feed baru + legacy, terbaru dulu, maksimum `limit`. */
export function mergeAudit(fresh: AuditEntry[], legacy: AuditEntry[], limit = 150): AuditEntry[] {
  return [...fresh, ...legacy].sort((a, b) => b.ts - a.ts).slice(0, limit)
}

/** Deskripsi singkat satu entri untuk UI. */
export function describeAction(e: AuditEntry): string {
  switch (e.action) {
    case 'add':     return 'Baris ditambahkan'
    case 'delete':  return 'Baris dihapus'
    case 'restore': return e.note || 'Restore dari backup'
    default:        return e.colLabel || e.key || 'Ubah sel'
  }
}
