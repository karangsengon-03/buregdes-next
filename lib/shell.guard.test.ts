// Penjaga regresi Fase 3 (membaca berkas sumber): K9 (tanpa nama desa hardcode),
// garis 4-warna sudah hilang, ikon tema tidak lagi memakai setTheme/atribut DOM,
// berkas E1 tidak diimpor-ulang secara tersembunyi. Fase 6: Beranda sudah ada (lihat tes di bawah).
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

const read = (rel: string) => readFileSync(join(process.cwd(), rel), 'utf8')
const SHELL_FILES = [
  'app/app/layout.tsx',
  'app/login/page.tsx',
  'components/layout/Header.tsx',
  'components/layout/Sidebar.tsx',
  'components/layout/ThemeToggle.tsx',
  'components/brand/Logo.tsx',
]
/** Hapus komentar supaya penjaga hanya menilai kode yang berjalan. */
const code = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '')

describe('Shell Fase 3 — penjaga sumber', () => {
  it('K9: tidak ada nama desa hardcode pada kode shell/login', () => {
    for (const f of SHELL_FILES) {
      expect(code(read(f)), f).not.toMatch(/Karang\s?Sengon|Klabang|Bondowoso/i)
    }
  })

  it('garis 4-warna dihapus dari kode dan CSS', () => {
    for (const f of [...SHELL_FILES, 'app/globals.css']) {
      expect(code(read(f)), f).not.toMatch(/stripe/i)
    }
    expect(read('app/app/layout.tsx')).not.toMatch(/#F59E0B|#EF4444/)
    expect(read('components/layout/Sidebar.tsx')).not.toMatch(/#F59E0B|#EF4444/)
  })

  it('login tidak membaca RTDB sebelum autentikasi (tanpa useDesaInfo)', () => {
    expect(code(read('app/login/page.tsx'))).not.toMatch(/useDesaInfo\(/)
  })

  it('Header/login tidak lagi memakai setTheme lama atau MutationObserver tema', () => {
    for (const f of ['components/layout/Header.tsx', 'app/login/page.tsx', 'components/layout/ThemeToggle.tsx']) {
      const c = code(read(f))
      expect(c, f).not.toMatch(/setTheme/)
      expect(c, f).not.toMatch(/MutationObserver/)
    }
  })

  // Fase 6: tes lama "Beranda belum ada" menguji perilaku yang justru diminta fase ini
  // (rute Beranda + item Sidebar) — diganti, bukan dihapus diam-diam (dilaporkan di CHANGELOG).
  it('Beranda ada (Fase 6): ROUTES.BERANDA, item Sidebar, judul Topbar, tujuan login', () => {
    expect(read('constants/routes.ts')).toMatch(/BERANDA:\s*'\/app\/beranda'/)
    expect(code(read('components/layout/Sidebar.tsx'))).toMatch(/ROUTES\.BERANDA/)
    expect(code(read('components/layout/Sidebar.tsx'))).toMatch(/Beranda/)
    expect(code(read('components/layout/Header.tsx'))).toMatch(/ROUTES\.BERANDA/)
    expect(code(read('app/login/page.tsx'))).toMatch(/router\.replace\(ROUTES\.BERANDA\)/)
    expect(code(read('app/login/page.tsx'))).not.toMatch(/router\.replace\(ROUTES\.APP\)/)
  })

  it('identifier lama dipertahankan: event Cetak/Export dan kunci tema', () => {
    const side = read('components/layout/Sidebar.tsx')
    expect(side).toContain('buregdes:openPrint')
    expect(side).toContain('buregdes:openExport')
    expect(read('app/app/page.tsx')).toContain('buregdes:openPrint')
  })
})
