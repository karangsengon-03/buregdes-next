// Tes penjaga Fase 6 (Beranda & Pengaturan): aturan lintas-fase yang mudah bocor kembali — dibaca
// langsung dari sumber. K13 satu listener · tanpa aksi cepat/progres kelengkapan · tanpa kolom/kartu
// tahun di Pengaturan · tanpa nama desa hardcode · tanpa hex/z-index/fontSize literal · CSS Fase 6
// patuh K11 (≥12px, satuan rem) dan tanpa z-index literal.
import { describe, it, expect } from 'vitest'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

const read = (p: string) => readFileSync(join(process.cwd(), p), 'utf8')
/** Buang komentar blok & baris supaya catatan tidak memicu pencocokan. */
const code = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1')

const HOME_TSX = [
  'app/app/beranda/page.tsx',
  'app/app/_components/HomeHero.tsx',
  'app/app/_components/BookTile.tsx',
  'app/app/_components/ActivityTimeline.tsx',
  'app/app/_components/MonthlyBarChart.tsx',
]
const SETTINGS_TSX = [
  'app/app/settings/page.tsx',
  'app/app/_components/SettingsTabs.tsx',
  'app/app/_components/SettingsProfileCard.tsx',
  'app/app/_components/SettingsProfilePanel.tsx',
  'app/app/_components/SettingsSecurityPanel.tsx',
  'app/app/_components/SettingsAppearancePanel.tsx',
  'app/app/_components/SettingsAboutPanel.tsx',
  'app/app/_components/SettingsInfoRow.tsx',
  'app/app/_components/FieldRow.tsx',
]
const ALL_TSX = [...HOME_TSX, ...SETTINGS_TSX]

/** Blok CSS "Beranda & Pengaturan (Fase 6)" sampai akhir berkas. */
function homeCss() {
  const css = read('app/globals.css')
  const i = css.indexOf('Beranda & Pengaturan (Fase 6)')
  expect(i).toBeGreaterThan(-1)
  return css.slice(i)
}

describe('Fase 6 — Beranda', () => {
  it('rute ada: app/app/beranda/page.tsx + ROUTES.BERANDA', () => {
    expect(existsSync(join(process.cwd(), 'app/app/beranda/page.tsx'))).toBe(true)
    expect(read('constants/routes.ts')).toMatch(/BERANDA:\s*'\/app\/beranda'/)
  })

  it('TANPA tombol aksi cepat dan TANPA "progres kelengkapan" (K2/B4)', () => {
    for (const f of HOME_TSX) {
      const c = code(read(f))
      expect(c, f).not.toMatch(/progres|kelengkapan|Data lengkap|Belum lengkap/i)
      expect(c, f).not.toMatch(/Tambah baris|Aksi cepat|Quick action/i)
      expect(c, f).not.toMatch(/<progress|role="progressbar"/)
    }
  })

  it('K13: Beranda tidak memasang listener sendiri — data dari useOverview + useLock, aktivitas lewat get()', () => {
    for (const f of [...HOME_TSX, 'app/app/layout.tsx']) {
      expect(code(read(f)), f).not.toMatch(/\bonValue\b|from 'firebase\/database'/)
    }
    expect(code(read('app/app/beranda/page.tsx'))).toMatch(/useOverview\(\)/)
    expect(code(read('app/app/beranda/page.tsx'))).toMatch(/useRecentActivity\(5, activeYear\)/)
    const act = code(read('hooks/useRecentActivity.ts'))
    expect(act).toMatch(/\bget\(ref\(db, 'history'\)\)/)
    expect(act).not.toMatch(/\bonValue\b/)
  })

  it('K13: SATU listener tableData — useOverview di layout; useBookCounts tak lagi memasang listener', () => {
    const layout = code(read('app/app/layout.tsx'))
    expect(layout).toMatch(/<OverviewProvider/)
    expect(layout).not.toMatch(/useBookCounts/)
    const counts = code(read('hooks/useBookCounts.ts'))
    expect(counts).not.toMatch(/onValue|firebase/)
    const ov = code(read('hooks/useOverview.tsx'))
    expect((ov.match(/\bonValue\(/g) ?? []).length).toBe(1)
    expect(ov).toMatch(/`data\/\$\{year\}\/tableData`/)
  })

  it('baca-saja: hook Fase 6 hanya mengimpor ref/onValue/get/query/limitToLast — tanpa set/update/push/remove/transaksi; tanpa listener akar RTDB', () => {
    for (const f of ['hooks/useOverview.tsx', 'hooks/useRecentActivity.ts']) {
      const c = code(read(f))
      const imp = c.match(/import\s*\{([^}]*)\}\s*from 'firebase\/database'/)
      expect(imp, f).toBeTruthy()
      const names = imp![1].split(',').map(s => s.trim()).filter(Boolean)
      for (const n of names) expect(['ref', 'onValue', 'get', 'query', 'limitToLast'], `${f}: ${n}`).toContain(n)
      expect(c, f).not.toMatch(/\bref\(db\s*\)|\bref\(db,\s*['"`]\/?['"`]\)/)
    }
  })

  it('tanpa nama desa/wilayah hardcode di Beranda & Pengaturan (K: nama dari Info Desa)', () => {
    for (const f of [...ALL_TSX, 'hooks/useOverview.tsx', 'hooks/useRecentActivity.ts']) {
      expect(code(read(f)), f).not.toMatch(/Karang\s?Sengon|Klabang|Bondowoso/i)
    }
  })

  it('TSX Beranda/Pengaturan: tanpa hex, rgb(a)() inline, z-index angka, dan fontSize angka/px', () => {
    for (const f of ALL_TSX) {
      const c = code(read(f))
      expect(c, f).not.toMatch(/#[0-9a-fA-F]{3,8}\b/)
      expect(c, f).not.toMatch(/rgba?\(/)
      expect(c, f).not.toMatch(/zIndex:\s*\d/)
      expect(c, f).not.toMatch(/fontSize:\s*['"`]?\d/)
    }
  })

  it('rute memakai ROUTES (tanpa string "/app/..." mentah di Beranda/Pengaturan)', () => {
    for (const f of ALL_TSX) expect(code(read(f)), f).not.toMatch(/['"`]\/app(\/[a-z]+)?['"`]/)
  })
})

describe('Fase 6 — Pengaturan', () => {
  it('kolom "Tahun (untuk header)" dan kartu "Tahun Aktif" dihapus dari UI', () => {
    for (const f of SETTINGS_TSX) {
      const c = code(read(f))
      expect(c, f).not.toMatch(/Tahun \(untuk header\)|Tahun Aktif|handleYearChange|YearButton/)
      expect(c, f).not.toMatch(/label="Tahun"/)
    }
    expect(existsSync(join(process.cwd(), 'app/app/_components/YearButton.tsx'))).toBe(false)
    expect(existsSync(join(process.cwd(), 'app/app/_components/Section.tsx'))).toBe(false)
  })

  it('`tahun` tetap dibawa saat menyimpan (C1: tipe/RTDB/backup tidak berubah)', () => {
    const page = code(read('app/app/settings/page.tsx'))
    expect(page).toMatch(/tahun:\s*desaInfo\.tahun/)
    expect(page).toMatch(/updateDesaInfo\(draft\)/)
    expect(code(read('app/app/_components/SettingsProfilePanel.tsx'))).toMatch(/tahun:\s*string/)
  })

  it('logika lama dipertahankan: validasi nama desa, toast, log.error, LockModal selalu terpasang', () => {
    const page = code(read('app/app/settings/page.tsx'))
    expect(page).toContain("Nama desa tidak boleh kosong")
    expect(page).toContain("Info desa berhasil disimpan")
    expect(page).toContain("Gagal menyimpan info desa")
    expect(page).toMatch(/log\.error\('Gagal menyimpan info desa'/)
    expect(page).toMatch(/<LockModal[\s\S]*open=\{lockOpen\}/)
    expect(page).toMatch(/setLockMode\(hasMasterHash \? 'change-master' : 'master'\)/)
    expect(page).toMatch(/setLockMode\(hasPin \? 'change' : 'set'\)/)
  })

  it('WAI-ARIA tabs: tablist/tab/tabpanel, aria-selected, aria-controls, roving tabindex', () => {
    const t = code(read('app/app/_components/SettingsTabs.tsx'))
    for (const s of ['role="tablist"', 'role="tab"', 'role="tabpanel"', 'aria-selected', 'aria-controls', 'aria-labelledby', 'tabIndex={on ? 0 : -1}']) {
      expect(t, s).toContain(s)
    }
    for (const k of ['ArrowRight', 'ArrowLeft', 'Home', 'End']) expect(t, k).toContain(k)
  })

  it('tema & ukuran teks memakai lib/theme (kunci brTheme/brTextSize), bukan penyimpanan baru', () => {
    const a = code(read('app/app/_components/SettingsAppearancePanel.tsx'))
    expect(a).toMatch(/writeThemeMode/)
    expect(a).toMatch(/writeTextSize/)
    expect(a).not.toMatch(/localStorage/)
  })
})

describe('Fase 6 — CSS (K11, Teks Besar)', () => {
  it('blok Fase 6: tanpa z-index literal, tanpa font < 12px, teks berukuran rem (bukan px)', () => {
    const css = code(homeCss())
    expect(css).not.toMatch(/z-index\s*:/)
    for (const m of css.matchAll(/font-size\s*:\s*([\d.]+)(px|rem)/g)) {
      const px = parseFloat(m[1]) * (m[2] === 'rem' ? 16 : 1)
      expect(px, m[0]).toBeGreaterThanOrEqual(12)
      expect(m[2], `${m[0]} harus rem agar ikut Teks Besar`).toBe('rem')
    }
    for (const m of css.matchAll(/font\s*:\s*[^;{}]*?([\d.]+)(px|rem)/g)) {
      const px = parseFloat(m[1]) * (m[2] === 'rem' ? 16 : 1)
      expect(px, m[0]).toBeGreaterThanOrEqual(12)
      expect(m[2], `${m[0]} harus rem`).toBe('rem')
    }
  })

  it('Teks Besar menskalakan ukuran font root (semua rem ikut membesar)', () => {
    expect(read('app/globals.css')).toMatch(/html\[data-text-size="large"\]\s*\{[^}]*font-size\s*:/)
  })

  it('tidak memakai kata "stripe" (bukan kosakata UI Registra Desa)', () => {
    expect(homeCss().toLowerCase()).not.toContain('stripe')
  })
})
