// Tes Logo & Wordmark (Fase 3, K12): identik logo.svg, id gradien unik, aksesibel.
import { describe, it, expect } from 'vitest'
import { render } from '@testing-library/react'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { Logo, Wordmark } from '@/components/brand/Logo'

const svgFile = readFileSync(join(process.cwd(), 'public/icons/logo.svg'), 'utf8')

/** Semua nilai atribut `d="…"` pada sebuah string SVG/HTML. */
const pathData = (markup: string) => [...markup.matchAll(/\sd="([^"]+)"/g)].map((m) => m[1])

describe('Logo', () => {
  it('geometri path identik public/icons/logo.svg (satu bentuk di semua ukuran)', () => {
    const { container } = render(<Logo />)
    expect(pathData(container.innerHTML)).toEqual(pathData(svgFile))
    expect(pathData(svgFile).length).toBe(3)
  })

  it('tidak membawa blok <metadata> C2PA', () => {
    const { container } = render(<Logo />)
    expect(container.innerHTML).not.toMatch(/metadata/i)
  })

  it('id gradien unik saat dirender lebih dari sekali, dan dirujuk dengan benar', () => {
    const { container } = render(<><Logo /><Logo size={72} ring /></>)
    const grads = [...container.querySelectorAll('linearGradient')]
    expect(grads).toHaveLength(2)
    const [a, b] = grads.map((g) => g.id)
    expect(a).toBeTruthy()
    expect(a).not.toBe(b)
    for (const [i, svg] of [...container.querySelectorAll('svg')].entries()) {
      expect(svg.querySelector('rect')?.getAttribute('fill')).toBe(`url(#${grads[i].id})`)
    }
  })

  it('ukuran mengikuti prop', () => {
    const { container } = render(<Logo size={72} />)
    const svg = container.querySelector('svg')!
    expect(svg.getAttribute('width')).toBe('72')
    expect(svg.getAttribute('height')).toBe('72')
    expect(svg.getAttribute('viewBox')).toBe('0 0 76 76')
  })

  it('bernama "Registra Desa" bagi pembaca layar; dekoratif disembunyikan', () => {
    const { container, rerender } = render(<Logo />)
    const svg = container.querySelector('svg')!
    expect(svg.getAttribute('role')).toBe('img')
    expect(svg.getAttribute('aria-label')).toBe('Registra Desa')
    rerender(<Logo decorative />)
    const dec = container.querySelector('svg')!
    expect(dec.getAttribute('aria-hidden')).toBe('true')
    expect(dec.getAttribute('role')).toBeNull()
  })
})

describe('Wordmark', () => {
  it('"Registra" bobot 800 + "Desa" bobot 600 berwarna aksen', () => {
    const { container } = render(<Wordmark />)
    const [registra, desa] = [...container.querySelectorAll('span span')] as HTMLElement[]
    expect(registra.textContent).toBe('Registra')
    expect(registra.style.fontWeight).toBe('800')
    expect(desa.textContent).toBe('Desa')
    expect(desa.style.fontWeight).toBe('600')
    expect(desa.style.color).toBe('var(--accent)')
    expect(container.textContent).toBe('Registra Desa')
  })

  it('di atas gradien: "Desa" putih pudar, bukan warna aksen', () => {
    const { container } = render(<Wordmark onBrand />)
    const desa = container.querySelectorAll('span span')[1] as HTMLElement
    expect(desa.style.opacity).toBe('0.8')
    expect(desa.style.color).toBe('')
  })
})
