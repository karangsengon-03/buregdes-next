// Tes penjaga Fase 5 (modal): aturan lintas-fase yang mudah bocor kembali — dibaca langsung dari sumber.
// K8 Toast di atas tanpa X · tanpa hex/z-index/fontSize literal di TSX modal · tahun cetak = `year`
// · CSS modal mematuhi K11 (≥12px) dan tidak memuat z-index literal.
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

const read = (p: string) => readFileSync(join(process.cwd(), p), 'utf8')
/** Buang komentar blok & baris supaya catatan tidak memicu pencocokan. */
const code = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1')

const MODAL_TSX = [
  'components/ui/ModalShell.tsx',
  'components/ui/PinKeypad.tsx',
  'components/ui/LockModal.tsx',
  'components/ui/ExportModal.tsx',
  'components/ui/HistoryDrawer.tsx',
  'components/ui/ConfirmDialog.tsx',
  'components/ui/Toast.tsx',
]
const PRINT = 'components/ui/PrintModal.tsx'

/** Blok CSS "Modal (Fase 5)" sampai akhir berkas. */
function modalCss() {
  const css = read('app/globals.css')
  const i = css.indexOf('Modal (Fase 5)')
  expect(i).toBeGreaterThan(-1)
  return css.slice(i)
}

describe('Fase 5 — penjaga modal', () => {
  it('TSX modal tanpa warna hex, rgb()/rgba() inline, z-index angka, dan fontSize angka', () => {
    for (const f of MODAL_TSX) {
      const c = code(read(f))
      expect(c, f).not.toMatch(/#[0-9a-fA-F]{3,8}\b/)
      expect(c, f).not.toMatch(/rgba?\(/)
      expect(c, f).not.toMatch(/zIndex:\s*\d/)
      expect(c, f).not.toMatch(/fontSize:\s*\d/)
    }
  })

  it('PrintModal: UI tanpa hex (hex hanya di templat HTML cetak — jendela terpisah tanpa variabel CSS)', () => {
    const c = code(read(PRINT))
    const ui = c.slice(c.indexOf('// ── UI'))
    expect(ui).not.toMatch(/#[0-9a-fA-F]{3,8}\b/)
    expect(ui).not.toMatch(/zIndex:\s*\d/)
  })

  it('z-index modal hanya dari constants/z-index (ModalShell & Toast memakai Z)', () => {
    expect(code(read('components/ui/ModalShell.tsx'))).toMatch(/Z\.OVERLAY_BACKDROP[\s\S]*Z\.DRAWER_BACKDROP[\s\S]*Z\.DIALOG/)
    expect(code(read('components/ui/Toast.tsx'))).toMatch(/zIndex:\s*Z\.TOAST/)
  })

  it('K8 Toast: tanpa tombol, tanpa dismissToast, tanpa ikon X, posisi atas (bukan bawah), tak menangkap klik', () => {
    const t = code(read('components/ui/Toast.tsx'))
    expect(t).not.toMatch(/<button|dismissToast|\bX\b/)
    const css = modalCss()
    const wrap = css.match(/\.rg-toast-w\s*\{[^}]*\}/)![0]
    expect(wrap).toMatch(/top:\s*calc\(68px/)   // Topbar 60px + 8px (spec Fase 5)
    expect(wrap).toMatch(/pointer-events:\s*none/)
    expect(wrap).not.toMatch(/bottom\s*:/)
    expect(css.match(/\.rg-toast\s*\{[^}]*\}/)![0]).toMatch(/pointer-events:\s*none/)
  })

  it('PrintModal: tahun cetak = `year`, tidak lagi desaInfo.tahun; warna HTML cetak tanpa navy/biru lama', () => {
    const c = code(read(PRINT))
    expect(c).not.toMatch(/desaInfo\.tahun/)
    expect(c).toMatch(/escapeHtml\(String\(year\)\)/)
    expect(c).not.toMatch(/#1a2e4a|#0f1e30|#1d4ed8|#eff6ff|#bfdbfe/i)
  })

  it('CSS modal: tanpa z-index literal dan tanpa font di bawah 12px (K11)', () => {
    const css = code(modalCss())
    expect(css).not.toMatch(/z-index\s*:/)
    for (const m of css.matchAll(/font-size\s*:\s*([\d.]+)(rem|px)/g)) {
      const px = m[2] === 'rem' ? parseFloat(m[1]) * 16 : parseFloat(m[1])
      expect(px, m[0]).toBeGreaterThanOrEqual(12)
    }
    for (const m of css.matchAll(/font\s*:\s*[\w\s]*?([\d.]+)(rem|px)/g)) {
      const px = m[2] === 'rem' ? parseFloat(m[1]) * 16 : parseFloat(m[1])
      expect(px, m[0]).toBeGreaterThanOrEqual(12)
    }
  })

  it('CSS modal: ≥700px dialog di tengah (.rg-ov.ct); keypad ≥44px di layar pendek', () => {
    const css = modalCss()
    expect(css).toMatch(/@media \(min-width: 700px\)[\s\S]*\.rg-ov\.ct\s*\{\s*align-items:\s*center/)
    expect(css).toMatch(/@media \(max-height: 700px\)[\s\S]*\.rg-kp button\s*\{\s*height:\s*48px/)
    expect(css).toMatch(/\.rg-kp button\s*\{[^}]*height:\s*56px/)
  })

  it('LockModal: keypad hanya lewat PinKeypad; tidak ada kirim otomatis (handleSubmit tidak dipanggil dari efek/onChange)', () => {
    const c = code(read('components/ui/LockModal.tsx'))
    expect(c).toMatch(/<PinKeypad/)
    expect(c).not.toMatch(/useEffect\([^)]*handleSubmit/)
    expect(c).not.toMatch(/onChange=\{[^}]*handleSubmit/)
    expect(c).toMatch(/inputValue\.length < 4/)
  })
})
