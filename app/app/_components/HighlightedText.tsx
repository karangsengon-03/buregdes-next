'use client'
// ─────────────────────────────────────────────
// BuRegDes Next — app/app/_components/HighlightedText.tsx
// Render teks dengan bagian yang match hasil pencarian ditandai
// <mark>. Diekstrak dari app/app/page.tsx (refactoring 2026-08) —
// perilaku TIDAK berubah.
// ─────────────────────────────────────────────

import type { HighlightPart } from '@/types'

export function HighlightedText({ parts, colType }: { parts: HighlightPart[]; colType?: string }) {
  return (
    <>
      {parts.map((part, i) =>
        part.highlight ? (
          <mark key={i} style={{
            background: 'rgba(59,130,246,0.30)', color: 'var(--text-primary)',
            borderRadius: 3, padding: '0 1px',
            fontFamily: colType === 'mono'
              ? 'var(--font-mono, "JetBrains Mono", monospace)' : 'inherit',
          }}>
            {part.text}
          </mark>
        ) : (
          <span key={i}>{part.text}</span>
        )
      )}
    </>
  )
}
