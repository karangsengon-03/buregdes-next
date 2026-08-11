// ─────────────────────────────────────────────
// BuRegDes Next — Types (Fixed)
// ─────────────────────────────────────────────

export type ColumnType = 'text' | 'number' | 'date' | 'mono'

export interface BookColumn {
  k:    string        // key / field name
  l:    string        // label
  w?:   number        // width px
  ro?:  boolean       // read-only
  type?: ColumnType   // tipe data
  wrap?: boolean      // true = teks bisa wrap (tidak ellipsis)
}

// Alias — useSearch menggunakan ColDef
export type ColDef = BookColumn

export interface ColGroup {
  label: string
  span:  number
}

export interface BookDef {
  id:        string        // 'A1'–'A6' — dipakai untuk RTDB path (tanpa titik)
  kode:      string        // 'A.1'–'A.6' — dipakai untuk display
  judul:     string
  shortName?: string
  group?:    string
  cols:      BookColumn[]
  colGroups?: ColGroup[]    // opsional — grup header tabel
}

export interface BookRow {
  _id?:    string                          // array index sebagai string ('0','1','2',...) — bisa berubah kalau ada baris lain dihapus
  rowUid?: string                          // id stabil, dibuat sekali saat baris dibuat, TIDAK berubah walau baris lain dihapus/reindex — dipakai history agar riwayat tetap terhubung ke baris yang benar. Baris lama (sebelum fitur ini) tidak punya rowUid.
  no:      string | number                // nomor urut (bisa string dari RTDB lama)
  [key: string]: string | number | undefined
}

export interface DesaInfo {
  desa:       string
  kecamatan:  string
  kabupaten:  string
  provinsi:   string
  tahun:      string
}

// ── Session 5: Search ────────────────────────
export interface HighlightPart {
  text:      string
  highlight: boolean
}

// ── Session 8: History ───────────────────────
export interface HistoryEntry {
  ts:       number
  user:     string
  bookId:   string
  rowNo:    string | number         // nomor baris SAAT edit terjadi — hanya untuk tampilan/konteks, bukan kunci pencarian
  rowUid?:  string                  // id stabil baris (lihat BookRow.rowUid) — dipakai untuk mencocokkan entry ke baris yang benar meski posisi/nomor berubah. Entry lama tanpa rowUid tetap tampil, hanya tidak ikut pencocokan presisi.
  field:    string
  oldVal:   string | number | null
  newVal:   string | number | null
}

export interface PresenceUser {
  uid:      string
  name:     string
  online:   boolean
  lastSeen: number | null
}

export interface SessionData {
  email:     string
  username:  string
  savedPwd?: string
}

export type Theme    = 'dark' | 'light'
export type ViewMode = 'table' | 'card'

// ── Layout ───────────────────────────────────
export interface ToastMessage {
  id:       string
  message:  string
  variant?: 'success' | 'error' | 'warning' | 'info'
  duration?: number
}
