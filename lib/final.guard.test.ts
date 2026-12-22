// Tes penjaga Fase 7 (rilis final): aturan yang mudah bocor kembali — dibaca langsung dari sumber.
// CSS mati B44 tak kembali · target sentuh B25 · warna bar browser B1 konsisten (layout = manifest = tema Gelap)
// · versi final B3 · hanya CHANGELOG.md + README.md sebagai berkas .md · tanpa penambahan nama desa hardcode.
import { describe, it, expect } from 'vitest'
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { THEME_COLOR_DARK, THEME_COLOR_LIGHT } from './theme'

const read = (p: string) => readFileSync(join(process.cwd(), p), 'utf8')
const stripCss = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, '')

/** Telusuri repo (tanpa node_modules/.next/.git) dan kumpulkan jalur berkas. */
function walk(dir = '.', out: string[] = []): string[] {
  for (const name of readdirSync(join(process.cwd(), dir))) {
    if (['node_modules', '.next', '.git', 'coverage'].includes(name)) continue
    const rel = dir === '.' ? name : `${dir}/${name}`
    if (statSync(join(process.cwd(), rel)).isDirectory()) walk(rel, out)
    else out.push(rel)
  }
  return out
}

describe('B44 — kelas CSS mati tidak kembali', () => {
  const css = stripCss(read('app/globals.css'))
  const DEAD = ['font-mono-num', 'br-input', 'br-btn-primary', 'br-btn-ghost', 'br-toast', 'cell-editing']

  it.each(DEAD)('.%s tidak ada di globals.css', (cls) => {
    expect(css).not.toMatch(new RegExp(`\\.${cls}\\b`))
  })

  it.each(DEAD)('%s tidak dipakai berkas TSX/TS/HTML mana pun', (cls) => {
    const files = walk().filter(f => /\.(tsx?|html|js|mjs)$/.test(f) && f !== 'lib/final.guard.test.ts' && !f.endsWith('tailwind.config.ts'))
    const hits = files.filter(f => read(f).includes(cls))
    expect(hits).toEqual([])
  })
})

describe('B25 — pemilih tema: target sentuh 44px', () => {
  it('.rg-seg:not(.v) button min-width 44px; kontainer tanpa padding', () => {
    const css = stripCss(read('app/globals.css'))
    expect(css).toMatch(/\.rg-seg:not\(\.v\) button\s*\{\s*min-width:\s*44px;\s*\}/)
    // border → inset-shadow: tombol penuh 44px TANPA menambah tinggi kontainer (Topbar tetap 60px)
    expect(css).toMatch(/\.rg-seg:not\(\.v\)\s*\{\s*padding:\s*0;\s*border:\s*0;\s*box-shadow:\s*inset 0 0 0 1px var\(--border\)/)
    expect(css).not.toMatch(/\.rg-seg:not\(\.v\)\s*\{[^}]*height:\s*46px/)
    expect(css).toMatch(/\.rg-seg\s*\{[^}]*height:\s*44px/)
  })
})

describe('B1 — warna bar browser konsisten', () => {
  it('app/layout.tsx viewport.themeColor dan manifest.json = warna tema Gelap (bawaan sebelum JS jalan)', () => {
    expect(read('app/layout.tsx')).toContain(`themeColor: '${THEME_COLOR_DARK}'`)
    const manifest = JSON.parse(read('public/manifest.json')) as { theme_color: string; background_color: string }
    expect(manifest.theme_color).toBe(THEME_COLOR_DARK)
    expect(manifest.background_color).toBe(THEME_COLOR_DARK)
  })

  it('warna tiap tema = --bg-app tema itu di globals.css', () => {
    const css = stripCss(read('app/globals.css'))
    const bg = (re: RegExp) => css.match(re)?.[1]?.toLowerCase()
    // Terang = blok :root yang memuat --bg-app terang; Gelap = :root[data-theme="dark"]
    const light = bg(/:root\s*\{[^}]*?--bg-app:\s*(#[0-9a-fA-F]{6})/)
    const dark = bg(/:root\[data-theme="dark"\]\s*\{[^}]*?--bg-app:\s*(#[0-9a-fA-F]{6})/)
    expect(light).toBe(THEME_COLOR_LIGHT.toLowerCase())
    expect(dark).toBe(THEME_COLOR_DARK.toLowerCase())
  })
})

describe('B3 — versi final', () => {
  it('package.json 2.1.0 dan CHANGELOG tidak lagi "dalam pengerjaan"', () => {
    expect((JSON.parse(read('package.json')) as { version: string }).version).toBe('2.1.0')
    const head = read('CHANGELOG.md').split('\n')[0]
    expect(head).toContain('Registra Desa 2.1.0')
    expect(head).not.toMatch(/dalam pengerjaan/i)
  })

  it('README.md punya entri v2.0.0 di Riwayat Perubahan (di atas v1.2.1)', () => {
    const readme = read('README.md')
    const i = readme.indexOf('### v2.0.0')
    expect(i).toBeGreaterThan(-1)
    expect(i).toBeLessThan(readme.indexOf('### v1.2.1'))
  })
})

describe('Dokumen — hanya CHANGELOG.md, README.md, dan panduan desa baru', () => {
  it('tidak ada berkas .md lain di repo', () => {
    const md = walk().filter(f => f.toLowerCase().endsWith('.md')).sort()
    expect(md).toEqual(['CHANGELOG.md', 'README.md', 'docs/ONBOARDING-DESA.md'])
  })

  it('tidak ada berkas alat uji sementara yang ikut (harness, tangkapan layar, backup asli)', () => {
    const bad = walk().filter(f => /harness|__tmp|BuRegDes_backup|\.sha256$|screenshots?\//i.test(f))
    expect(bad).toEqual([])
    expect(existsSync(join(process.cwd(), 'E1-checksums-baseline.sha256'))).toBe(false)
  })
})

describe('B8 — kontras glif di atas --accent', () => {
  const css = stripCss(read('app/globals.css'))
  const lum = (hex: string) => {
    const c = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(v => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]
  }
  const ratio = (a: string, b: string) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05) }
  const tokenIn = (blockStart: string, name: string) => {
    const i = css.indexOf(blockStart)
    expect(i, `${blockStart} ada`).toBeGreaterThan(-1)
    return css.slice(i, css.indexOf('}', i)).match(new RegExp(`--${name}:\\s*(#[0-9a-fA-F]{6})`))?.[1] as string
  }

  it('Gelap: --on-accent di atas --accent ≥ 4,5:1 (putih hanya 2,86:1) — kedua blok gelap', () => {
    for (const start of [':root[data-theme="dark"] {', ':root:not([data-theme="light"]) {']) {
      const accent = tokenIn(start, 'accent'); const on = tokenIn(start, 'on-accent')
      expect(ratio(accent, on)).toBeGreaterThanOrEqual(4.5)
      expect(ratio(accent, '#FFFFFF')).toBeLessThan(3)    // alasan token ini ada
    }
  })

  it('Terang: --on-accent (putih) di atas --accent ≥ 4,5:1', () => {
    const m = css.match(/--accent:\s*(#4F46E5);\s*--on-accent:\s*(#FFFFFF);/)
    expect(m).not.toBeNull()
    expect(ratio(m![1], m![2])).toBeGreaterThanOrEqual(4.5)
  })

  it('.rg-op.on .ic dan .rg-ck memakai --on-accent (bukan --on-brand) di atas latar --accent', () => {
    expect(css).toMatch(/\.rg-op\.on \.ic\s*\{[^}]*background:\s*var\(--accent\);\s*color:\s*var\(--on-accent\)/)
    expect(css).toMatch(/\.rg-ck\s*\{[^}]*color:\s*var\(--on-accent\);\s*background:\s*var\(--accent\)/)
  })
})

describe('I.5 — identitas yang HARUS tetap agar pengguna lama tidak terputus', () => {
  it('manifest: id dan start_url tetap "/" (PWA terpasang tetap dikenali)', () => {
    const m = JSON.parse(read('public/manifest.json')) as { id: string; start_url: string }
    expect(m.id).toBe('/')
    expect(m.start_url).toBe('/')
  })

  it('kunci localStorage lama tidak berganti nama: brTheme, brViewMode, brUser', () => {
    expect(read('lib/theme.ts')).toContain("'brTheme'")
    expect(read('lib/session.ts')).toContain('brUser')
    const all = walk().filter(f => /\.(ts|tsx)$/.test(f) && !/\.test\./.test(f)).map(read).join('\n')
    expect(all).toContain('brViewMode')
  })

  it('service worker: cache registra-v22 aktif (cache lama dihapus oleh handler activate)', () => {
    const sw = read('public/sw.js')
    expect(sw).toMatch(/const CACHE_NAME\s*=\s*'registra-v22'/)
    expect(sw).toMatch(/activate/)
  })

  it('path RTDB tidak berubah: data/{tahun}/tableData, desaInfo (restore hanya menulis keduanya)', () => {
    const b = read('lib/backupRestore.ts')
    expect(b).toContain('`data/${year}/tableData/${bookId}`')
    expect(b).toContain("ref(database, 'desaInfo')")
  })
})

describe('Fase 7 (lanjutan) — judul README dan kesamaan prototype', () => {
  it('README.md berjudul "Registra Desa" (bukan "BuRegDes Next")', () => {
    const first = read('README.md').split('\n')[0]
    expect(first).toBe('# Registra Desa')
    expect(read('README.md').split('\n').slice(0, 5).join('\n')).toContain('sebelumnya bernama BuRegDes Next')
  })

  it('judul halaman buku di HP: blok judul min-height 56px (dirapatkan v2.1; semula 80px = prototype), isi di tengah, h1 maks. 2 baris', () => {
    const css = stripCss(read('app/globals.css'))
    const mobile = css.slice(css.indexOf('@media (max-width: 699px) {\n  .rg-pa'))
    const block = mobile.slice(0, mobile.indexOf('@media (min-width: 700px)'))
    expect(block).toMatch(/\.rg-pt\s*\{[^}]*min-height:\s*56px;[^}]*justify-content:\s*center/)
    expect(block).toMatch(/\.rg-pt h1\s*\{[^}]*-webkit-line-clamp:\s*2/)
  })

  it('hero Beranda: ukuran sama di semua lebar (tanpa pembesaran ≥700px); h1 2rem', () => {
    const css = stripCss(read('app/globals.css'))
    const desktop = css.slice(css.indexOf('@media (min-width: 700px) {\n  .rg-tiles'))
    expect(desktop.slice(0, desktop.indexOf('@media (min-width: 900px)'))).not.toMatch(/\.rg-hero/)
    expect(css).toMatch(/\.rg-hero h1\s*\{[^}]*font:\s*800 2rem/)
  })

  it('selaras prototype: judul seksi 1.05rem, teks isian tebal 800 .95rem, label navigasi .88rem', () => {
    const css = stripCss(read('app/globals.css'))
    expect(css).toMatch(/\.rg-sh3\s*\{[^}]*margin:\s*22px 2px 12px;\s*font:\s*800 1\.05rem/)
    expect(css).toMatch(/\.rg-in\s*\{[^}]*font:\s*800 0\.95rem/)
    expect(css).toMatch(/\.rg-nv\s*\{[^}]*font-size:\s*0\.88rem/)
  })
})

// ── Fase 8 (WP-B2 / D5): kelas nada ikon Export yang tak lagi dipakai tidak kembali ──
describe('Fase 8 — D5: nada ikon .ic.ok / .ic.dg (Export) dihapus', () => {
  it('globals.css tidak lagi memuat `.rg-op .ic.ok` dan `.rg-op .ic.dg`; nada amber `.ic.wn` (Restore) tetap', () => {
    const css = stripCss(read('app/globals.css'))
    expect(css).not.toMatch(/\.rg-op\s+\.ic\.ok\b/)
    expect(css).not.toMatch(/\.rg-op\s+\.ic\.dg\b/)
    expect(css).toMatch(/\.rg-op\s+\.ic\.wn\b/)
  })

  it('ExportModal hanya memakai nada \'\' dan \'wn\' pada ikon pilihan', () => {
    const src = read('components/ui/ExportModal.tsx')
    expect(src).not.toMatch(/tone:\s*'(ok|dg)'/)
    expect(src).toMatch(/tone:\s*'wn'/)
  })
})

// ── Fase 8 (WP-B1 / D3 opsi c): ubin buku Beranda ≥700px = auto-fill minmax(200px, 1fr) seperti prototype ──
describe('Fase 8 — D3: ubin buku Beranda', () => {
  const css = stripCss(read('app/globals.css'))
  const at700 = css.slice(css.indexOf('@media (min-width: 700px) {\n  .rg-tiles'))

  it('HP (dasar): tetap 2 kolom', () => {
    expect(css).toMatch(/\.rg-tiles\s*\{[^}]*grid-template-columns:\s*repeat\(2,\s*minmax\(0,\s*1fr\)\)/)
  })

  it('≥700px: auto-fill minmax(200px, 1fr), bukan 3 kolom tetap', () => {
    expect(at700.startsWith('@media (min-width: 700px) {\n  .rg-tiles')).toBe(true)   // tetap aturan PERTAMA di blok (jangkar guard hero)
    const rule = /\.rg-tiles\s*\{([^}]*)\}/.exec(at700)?.[1] ?? ''
    expect(rule).toMatch(/grid-template-columns:\s*repeat\(auto-fill,\s*minmax\(200px,\s*1fr\)\)/)
    expect(rule).not.toMatch(/repeat\(3/)
  })
})

// ── Fase 8 (WP-B3 / D4 opsi b): teks nyata di pratinjau Cetak — teks ≥12px, satu baris, ellipsis ──
describe('Fase 8 — D4: pratinjau Cetak berisi teks nyata', () => {
  const css = stripCss(read('app/globals.css'))
  const rule = (sel: string) => {
    const i = css.indexOf(`${sel} {`)
    return i < 0 ? '' : css.slice(i, css.indexOf('}', i))
  }

  it('baris nyata (.tr.d) dan header (.th) memakai font 0.75rem (lantai 12px); judul dibungkus maks. 2 baris (tidak satu baris terpotong)', () => {
    expect(rule('.rg-paper .tr.d')).toMatch(/font-size:\s*0\.75rem/)
    expect(rule('.rg-paper .th')).toMatch(/font-size:\s*0\.75rem/)
    const tx = rule('.rg-paper .tr.d .tx')
    expect(tx).toMatch(/-webkit-line-clamp:\s*2/)
    expect(tx).toMatch(/overflow-wrap:\s*anywhere/)
    expect(tx).toMatch(/overflow:\s*hidden/)
    expect(tx).not.toMatch(/white-space:\s*nowrap/)
  })

  it('dua kolom saja (nomor + judul): judul mendapat sisa lebar kertas', () => {
    expect(rule('.rg-paper .tr.d')).toMatch(/grid-template-columns:\s*1\.25rem minmax\(0,\s*1fr\);/)
    expect(rule('.rg-paper .th')).toMatch(/grid-template-columns:\s*1\.25rem minmax\(0,\s*1fr\);/)
  })

  it('kertas tetap berukuran sama (12rem, A4, overflow hidden) — struktur Fase 5 utuh', () => {
    const paper = rule('.rg-paper')
    expect(paper).toMatch(/width:\s*min\(100%,\s*12rem\)/)
    expect(paper).toMatch(/aspect-ratio:\s*210\s*\/\s*297/)
    expect(paper).toMatch(/overflow:\s*hidden/)
  })

  it('PrintModal merender isi pratinjau sebagai teks React (tanpa innerHTML)', () => {
    const src = read('components/ui/PrintModal.tsx')
    expect(src).not.toMatch(/dangerouslySetInnerHTML/)
    expect(src).not.toMatch(/\.innerHTML\s*=/)
  })
})

// ── Fase 8 (WP-B4 / T1): lapisan gelap MODAL = rgba(5,6,20,.6) seperti prototype; scrim laci tetap .55 ──
describe('Fase 8 — T1: overlay modal', () => {
  const css = stripCss(read('app/globals.css'))

  it('token --overlay-modal (alfa .6) ada di ketiga blok tema; --overlay-bg (scrim laci, .55) tidak berubah', () => {
    expect(css.match(/--overlay-modal:\s*rgba\(5,\s*6,\s*20,\s*0\.6\);/g)).toHaveLength(3)
    expect(css.match(/--overlay-bg:\s*rgba\(5,\s*6,\s*20,\s*0\.55\);/g)).toHaveLength(3)
  })

  it('.rg-ov memakai --overlay-modal; .rg-backdrop (laci Sidebar) tetap --overlay-bg', () => {
    const ov = css.slice(css.indexOf('.rg-ov {'), css.indexOf('}', css.indexOf('.rg-ov {')))
    expect(ov).toMatch(/background:\s*var\(--overlay-modal\)/)
    const bd = css.slice(css.indexOf('.rg-backdrop {'), css.indexOf('}', css.indexOf('.rg-backdrop {')))
    expect(bd).toMatch(/background:\s*var\(--overlay-bg\)/)
  })
})

// ── Fase 8 (WP-B4 / T2): catatan di panel Pengaturan netral seperti prototype (.note) ──
describe('Fase 8 — T2: catatan panel Pengaturan netral', () => {
  const css = stripCss(read('app/globals.css'))
  // semua deklarasi untuk selektor persis `sel` (aturan bisa muncul lebih dari sekali di berkas)
  const rule = (sel: string) => {
    const out: string[] = []
    for (let i = css.indexOf(`${sel} {`); i >= 0; i = css.indexOf(`${sel} {`, i + 1)) {
      if (i > 0 && !/[\s}\/]/.test(css[i - 1])) continue          // bukan akhiran selektor lain
      out.push(css.slice(i, css.indexOf('}', i)))
    }
    return out.join('\n')
  }

  it('.rg-spn .rg-note: teks sekunder, tanpa garis tepi aksen, padding 12px 14px, radius token md', () => {
    const r = rule('.rg-spn .rg-note')
    expect(r).toMatch(/color:\s*var\(--text-secondary\)/)
    expect(r).toMatch(/border:\s*0/)
    expect(r).toMatch(/padding:\s*12px 14px/)
    expect(r).toMatch(/border-radius:\s*var\(--radius-md\)/)
    expect(r).not.toMatch(/--text-accent|--accent-border/)
  })

  it('ikon catatan tetap beraksen; .rg-note dasar (modal Cetak/Export, grafik) TIDAK berubah', () => {
    expect(rule('.rg-spn .rg-note > svg')).toMatch(/color:\s*var\(--accent\)/)
    const base = rule('.rg-note')
    expect(base).toMatch(/color:\s*var\(--text-accent\)/)
    expect(base).toMatch(/border:\s*1px solid var\(--accent-border\)/)
    expect(base).toMatch(/padding:\s*10px 12px/)
  })
})

// ── Fase 8 (WP-B4 / T3): presence di HP ≤479px menampilkan maks. 3 avatar (seperti prototype), Topbar tetap 60px ──
describe('Fase 8 — T3: avatar presence HP', () => {
  const css = stripCss(read('app/globals.css'))
  const hp = css.slice(css.indexOf('@media (max-width: 479px) {'), css.indexOf('/* ≥700px: breadcrumb lengkap'))

  it('di blok HP sempit: avatar ke-4 dst. (termasuk "+N") disembunyikan; tiga pertama tampil', () => {
    expect(hp).toMatch(/\.rg-pres \.rg-av:nth-child\(n\+4\)\s*\{\s*display:\s*none;\s*\}/)
    expect(hp).not.toMatch(/\.rg-pres \.rg-av:nth-child\(n\+3\)/)
  })

  it('Topbar HP tetap berpadding rapat dan tinggi minimum 60px (tidak membengkak)', () => {
    expect(hp).toMatch(/\.rg-top\s*\{\s*padding:\s*8px;\s*gap:\s*4px;\s*\}/)
    expect(css).toMatch(/\.rg-top\s*\{[^}]*min-height:\s*60px/)
  })
})

// ── Fase 8 (WP-D): rilis 2.0.1 — versi konsisten di semua titik sentuh, entri README & CHANGELOG, paket ──
describe('Rilis 2.1.0 (penggabungan) — versi konsisten, README & CHANGELOG', () => {
  it('fallback APP_VERSION di hooks/useSettings.ts sama dengan package.json (satu sumber, tanpa versi basi)', () => {
    const v = (JSON.parse(read('package.json')) as { version: string }).version
    expect(v).toBe('2.1.0')
    expect(read('hooks/useSettings.ts')).toMatch(new RegExp(`NEXT_PUBLIC_APP_VERSION \\|\\| '${v.replace(/\./g, '\\.')}'`))
  })

  it('README.md: entri v2.1.0 berada DI ATAS v2.0.1, v2.0.0 (tetap ada) dan v1.2.1', () => {
    const readme = read('README.md')
    const z = readme.indexOf('### v2.1.0'), a = readme.indexOf('### v2.0.1'), b = readme.indexOf('### v2.0.0'), c = readme.indexOf('### v1.2.1')
    expect(z).toBeGreaterThan(-1)
    expect(z).toBeLessThan(a)
    expect(a).toBeLessThan(b)
    expect(b).toBeLessThan(c)
  })

  it('CHANGELOG.md: judul 2.1.0 dan masih memuat riwayat Registra 2.0.x (Fase 8) serta v1.x', () => {
    const cl = read('CHANGELOG.md')
    expect(cl.split('\n')[0]).toContain('Registra Desa 2.1.0')
    expect(cl).toContain('## Fase 8 — Penyelarasan & perbaikan lanjutan')
    expect(cl).toContain('### v1.3.0')
    expect(cl).toContain('### v1.4.0')
  })
})
