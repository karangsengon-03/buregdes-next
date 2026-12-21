// ─────────────────────────────────────────────
// Registra Desa — Design Tokens
// ─────────────────────────────────────────────
// Catatan: berkas ini RUJUKAN/dokumentasi (belum ada kode yang
// mengimpornya). Sumber kebenaran runtime adalah app/globals.css
// (CSS variable). Jaga nilai di sini tetap sama dengan globals.css.
// Redesain Fase 1: palet indigo + emas, font tampilan Bricolage Grotesque.

export const tokens = {
  // ── Font ─────────────────────────────────────
  font: {
    display: "'Bricolage Grotesque', 'Plus Jakarta Sans', system-ui, sans-serif",
    sans: "'Plus Jakarta Sans', system-ui, -apple-system, 'Segoe UI', sans-serif",
    mono: "'JetBrains Mono', ui-monospace, Menlo, monospace",
  },

  // ── Typography Scale ──────────────────────────
  // Skala di bawah hanya acuan; komponen baru memakai rem (root 100%,
  // teks besar 112.5%) dengan lantai 12px untuk label kapital mikro dan
  // 13px untuk teks lainnya.
  type: {
    display:    { size: '22px', weight: '800', usage: 'Nama apps di login (font display)' },
    h1:         { size: '18px', weight: '800', usage: 'Judul halaman/buku aktif (font display)' },
    h2:         { size: '15px', weight: '700', usage: 'Label section, judul modal' },
    body:       { size: '14px', weight: '400', usage: 'Isi tabel, konten umum' },
    bodySmall:  { size: '13px', weight: '400', usage: 'Sub-label, meta info' },
    caption:    { size: '12px', weight: '600', usage: 'Badge, tag, kode buku, label kapital' },
    mono:       { size: '13px', weight: '500', usage: 'Nomor surat, tanggal, kode' },
  },

  // ── Radius ───────────────────────────────────
  radius: { xs: '6px', sm: '10px', md: '14px', lg: '20px', xl: '24px' },

  // ── Merek ────────────────────────────────────
  brand: {
    gradientLight: 'linear-gradient(135deg, #3B32D6 0%, #5B3FEA 48%, #9B4DF2 100%)',
    gradientDark:  'linear-gradient(135deg, #3730B8 0%, #5035D6 50%, #7E3BD0 100%)',
    goldLight: '#E0A32A',
    goldDark:  '#F2C264',
  },

  // ── Warna per buku ───────────────────────────
  books: {
    A1: '#4F46E5',
    A2: '#9333EA',
    A3: '#0EA5E9',
    A4: '#E0A32A',
    A5: '#06B6D4',
    A6: '#EC4899',
  },

  // ── Colors Dark ───────────────────────────────
  dark: {
    bgApp:       '#080A16',
    bgCard:      '#10132A',
    bgSidebar:   '#10132A',
    bgElevated:  '#141833',
    accent:      '#8B8DFF',
    accentHover: '#A5A6FF',
    accentSubtle:'rgba(139,141,255,0.15)',
    textPrimary: '#EDEFFF',
    textSecondary:'#B2B7DD',
    textMuted:   '#868CB8',
    textAccent:  '#8B8DFF',
    border:      '#242949',
    borderFocus: '#8B8DFF',
    success:     '#10B981',
    warning:     '#F59E0B',
    danger:      '#FB7185',
  },

  // ── Colors Light ──────────────────────────────
  light: {
    bgApp:       '#F3F4FA',
    bgCard:      '#FFFFFF',
    bgSidebar:   '#FFFFFF',
    bgElevated:  '#F6F7FC',
    accent:      '#4F46E5',
    accentHover: '#4338CA',
    accentSubtle:'rgba(79,70,229,0.09)',
    textPrimary: '#11142B',
    textSecondary:'#454B70',
    textMuted:   '#737AA0',
    textAccent:  '#4F46E5',
    border:      '#E4E7F3',
    borderFocus: '#4F46E5',
    success:     '#10B981',
    warning:     '#F59E0B',
    danger:      '#E11D48',
  },
} as const
