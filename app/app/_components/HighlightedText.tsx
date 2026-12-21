'use client'
// ─────────────────────────────────────────────
// Registra Desa — app/app/_components/HighlightedText.tsx
// Render teks dengan bagian yang cocok hasil pencarian ditandai
// <mark class="rg-mark"> (warna `--highlight`).
// ─────────────────────────────────────────────

import type { HighlightPart } from '@/types'

export function HighlightedText({ parts }: { parts: HighlightPart[] }) {
  return (
    <>
      {parts.map((part, i) =>
        part.highlight
          ? <mark key={i} className="rg-mark">{part.text}</mark>
          : <span key={i}>{part.text}</span>
      )}
    </>
  )
}
