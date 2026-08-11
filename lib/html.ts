// ─────────────────────────────────────────────
// BuRegDes Next — lib/html.ts
// Utility HTML escaping. Diekstrak dari PrintModal.tsx supaya bisa
// dites terisolasi (lihat lib/html.test.ts) dan dipakai ulang di
// tempat lain yang menyusun HTML dari string template di masa depan.
// ─────────────────────────────────────────────

/**
 * Escape karakter HTML khusus supaya string aman disisipkan ke dalam
 * template HTML mentah (mis. window print, dangerouslySetInnerHTML)
 * tanpa risiko stored XSS dari data yang diketik user.
 */
export function escapeHtml(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}
