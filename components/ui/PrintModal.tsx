'use client'
// ─────────────────────────────────────────────
// Registra Desa — PrintModal (Fase 5: tampilan sheet/dialog + pratinjau kertas)
// Pilih cakupan cetak, lihat pratinjau kertas A4 kecil, lalu buka jendela
// cetak (window.print()).
//
// Fase 5: tampilan baru (ModalShell + pratinjau kertas yang mengikuti
// cakupan Semua/Terfilter); tahun cetak = `year` aktif (bukan lagi
// desaInfo.tahun — spec G7); HTML cetak diselaraskan ke indigo (hanya
// warna). Alur, pembuatan HTML, dan pembukaan jendela cetak tidak berubah.
// Semantik prop (Fase 4): `filtered` = baris yang TAMPIL (pencarian +
// filter Terkunci), `isFiltering` = salah satunya aktif.
// ─────────────────────────────────────────────

import { useState, useCallback, useId } from 'react'
import { Printer, X, FileText, Filter, Check, AlertTriangle } from 'lucide-react'
import { useDesaInfo } from '@/hooks/useDesaInfo'
import { escapeHtml } from '@/lib/html'
import { pickTitleColumn } from '@/lib/bookView'
import { cellDisplay } from '@/app/app/_components/format'
import type { BookDef, BookRow } from '@/types'
import { ModalShell } from './ModalShell'

// Fase audit 2026-08: buildPrintContent menyusun HTML lewat string
// template dan sebelumnya menyisipkan nilai kolom tabel (data bebas
// yang diketik user) langsung tanpa escaping — kalau salah satu kolom
// teks bebas (mis. Tentang, Uraian) berisi karakter HTML seperti
// "<script>", itu akan tereksekusi saat window print dibuka (stored
// XSS). Sekarang semua nilai dinamis — isi kolom tabel MAUPUN info
// desa dari RTDB (juga data yang bisa diedit manusia lewat halaman
// Pengaturan) — melewati escapeHtml() (lib/html.ts, diekstrak supaya
// bisa dites terisolasi — lihat lib/html.test.ts) dulu sebelum masuk
// ke string HTML. Markup HTML aplikasi sendiri (tag <div>, style, dst)
// tidak disentuh — hanya nilai yang berasal dari data, bukan dari kode.


interface PrintModalProps {
  open:      boolean
  book:      BookDef
  rows:      BookRow[]           // semua baris
  filtered:  BookRow[]           // baris hasil filter (bisa sama dengan rows)
  year:      string | number
  isFiltering: boolean           // apakah search sedang aktif
  onClose:   () => void
}

export function PrintModal({
  open,
  book,
  rows,
  filtered,
  year,
  isFiltering,
  onClose,
}: PrintModalProps) {
  const { desaInfo }    = useDesaInfo()
  const titleId         = useId()

  type Scope = 'all' | 'filtered'
  const [scope, setScope] = useState<Scope>('all')

  // Fase audit 2026-08: sebelumnya reset scope lewat useEffect dengan
  // dependency [open, isFiltering] — di-flag ESLint set-state-in-effect.
  // PrintModal selalu mounted (page.tsx merender <PrintModal open=.../>
  // secara permanen), sama seperti LockModal — dipakai pola resmi
  // "adjust state during rendering", bandingkan open+isFiltering dengan
  // nilai render sebelumnya.
  const [prevOpenFilter, setPrevOpenFilter] = useState(`${open}|${isFiltering}`)
  const openFilterKey = `${open}|${isFiltering}`
  if (openFilterKey !== prevOpenFilter) {
    setPrevOpenFilter(openFilterKey)
    if (open) setScope(isFiltering ? 'filtered' : 'all')
  }

  // Baris yang akan dicetak sesuai scope
  const targetRows = scope === 'filtered' ? filtered : rows

  // ── Build print HTML ──────────────────────
  const buildPrintContent = useCallback(() => {
    const desaNama    = escapeHtml(desaInfo.desa      || '—')
    const kecamatan   = escapeHtml(desaInfo.kecamatan || '—')
    const kabupaten   = escapeHtml(desaInfo.kabupaten || '—')
    const provinsi    = escapeHtml(desaInfo.provinsi  || '—')
    // Fase 5: tahun cetak = tahun aktif (`year`), bukan desaInfo.tahun (spec G7)
    const tahunDesa   = escapeHtml(String(year))

    // Header kolom (col.l berasal dari constants/books.ts — statis,
    // bukan data user — tapi tetap di-escape untuk konsisten & jaga-jaga)
    const headerCells = book.cols
      .map(col => `<th>${escapeHtml(col.l)}</th>`)
      .join('')

    // Baris data — nilai kolom BERASAL DARI INPUT USER, wajib escape
    const bodyRows = targetRows.map((row, idx) => {
      const cells = book.cols.map(col => {
        const val = row[col.k]
        const display = (val !== undefined && val !== null && val !== '')
          ? escapeHtml(String(val)) : ''
        return `<td class="${col.type === 'mono' ? 'mono' : ''}">${display}</td>`
      }).join('')
      return `<tr class="${idx % 2 === 1 ? 'alt' : ''}">${cells}</tr>`
    }).join('')

    return `
<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${book.kode} — ${book.judul} TA ${year}</title>
  <style>
    /* ── Reset & base ── */
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: 'Plus Jakarta Sans', 'Segoe UI', Arial, sans-serif;
      font-size: 10pt;
      color: #111;
      background: #fff;
      padding: 16mm 16mm 12mm;
    }

    /* ── Kop surat ── */
    .kop {
      text-align: center;
      border-bottom: 3px double #111;
      padding-bottom: 8pt;
      margin-bottom: 12pt;
    }
    .kop .instansi {
      font-size: 9pt;
      color: #444;
      margin-bottom: 2pt;
    }
    .kop .judul-buku {
      font-size: 13pt;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 0.04em;
    }
    .kop .sub-judul {
      font-size: 9pt;
      color: #555;
      margin-top: 2pt;
    }

    /* ── Meta info ── */
    .meta {
      display: flex;
      gap: 24pt;
      margin-bottom: 10pt;
      font-size: 9pt;
      color: #333;
    }
    .meta-item { display: flex; flex-direction: column; gap: 1pt; }
    .meta-label { font-weight: 700; font-size: 7.5pt; text-transform: uppercase;
                  letter-spacing: 0.06em; color: #666; }
    .meta-value { font-weight: 600; }

    /* ── Tabel ── */
    table {
      width: 100%;
      border-collapse: collapse;
      font-size: 9pt;
      page-break-inside: auto;
    }
    thead { display: table-header-group; }
    th {
      background: #4338ca;
      color: #fff;
      padding: 6pt 8pt;
      text-align: left;
      font-size: 8pt;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      border: 1px solid #3730a3;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    td {
      padding: 5pt 8pt;
      border: 1px solid #d9dcee;
      vertical-align: top;
      word-break: break-word;
      line-height: 1.4;
    }
    tr.alt td { background: #f6f7fc; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    td.mono {
      font-family: 'JetBrains Mono', 'Courier New', monospace;
      font-size: 8.5pt;
    }

    /* ── Footer ── */
    .footer {
      margin-top: 10pt;
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
      font-size: 8pt;
      color: #666;
      border-top: 1px solid #d9dcee;
      padding-top: 6pt;
    }
    .ttd-area {
      text-align: center;
      min-width: 100pt;
    }
    .ttd-area .ttd-label { margin-bottom: 42pt; font-weight: 600; color: #333; }
    .ttd-area .ttd-name  { border-top: 1px solid #333; padding-top: 3pt;
                           font-weight: 700; font-size: 9pt; color: #111; }
    .ttd-area .ttd-nip   { font-size: 8pt; color: #555; }

    /* ── Print-specific ── */
    @media print {
      body { padding: 0; }
      @page { margin: 16mm 16mm 12mm; size: A4 portrait; }
      thead { display: table-header-group; }
      tr { page-break-inside: avoid; }
      .no-print { display: none !important; }
    }

    /* ── Watermark scope info ── */
    .badge-scope {
      display: inline-block;
      padding: 1pt 6pt;
      border-radius: 4pt;
      font-size: 7.5pt;
      font-weight: 700;
      background: #eef0ff;
      color: #4338ca;
      border: 1px solid #c7cbff;
      margin-left: 6pt;
      vertical-align: middle;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
  </style>
</head>
<body>

  <!-- Kop surat -->
  <div class="kop">
    <div class="instansi">
      Desa ${desaNama}, Kec. ${kecamatan}, Kab. ${kabupaten}, Prov. ${provinsi}
    </div>
    <div class="judul-buku">${book.judul}</div>
    <div class="sub-judul">
      ${book.kode} &mdash; Tahun Anggaran ${tahunDesa}
      ${scope === 'filtered' ? `<span class="badge-scope">Data Terfilter</span>` : ''}
    </div>
  </div>

  <!-- Meta info -->
  <div class="meta">
    <div class="meta-item">
      <span class="meta-label">Desa</span>
      <span class="meta-value">${desaNama}</span>
    </div>
    <div class="meta-item">
      <span class="meta-label">Kecamatan</span>
      <span class="meta-value">${kecamatan}</span>
    </div>
    <div class="meta-item">
      <span class="meta-label">Kabupaten</span>
      <span class="meta-value">${kabupaten}</span>
    </div>
    <div class="meta-item">
      <span class="meta-label">Jumlah Data</span>
      <span class="meta-value">${targetRows.length} baris</span>
    </div>
  </div>

  <!-- Tabel -->
  <table>
    <thead>
      <tr>${headerCells}</tr>
    </thead>
    <tbody>${bodyRows}</tbody>
  </table>

  <!-- Footer -->
  <div class="footer">
    <div>
      Dicetak via Registra Desa &bull;
      ${new Date().toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' })}
    </div>
    <div class="ttd-area">
      <div class="ttd-label">Mengetahui,<br/>Kepala Desa ${desaNama}</div>
      <div class="ttd-name">_____________________</div>
      <div class="ttd-nip">NIP. ___________________</div>
    </div>
  </div>

</body>
</html>`
  }, [book, targetRows, desaInfo, scope, year])

  // ── Handle cetak ──────────────────────────
  const handlePrint = useCallback(() => {
    const html = buildPrintContent()

    // Buka window print baru agar tidak mengganggu app utama
    const win = window.open('', '_blank', 'width=900,height=700')
    if (!win) {
      // Fallback jika popup diblokir: inject ke iframe tersembunyi
      const iframe = document.createElement('iframe')
      iframe.style.cssText = 'position:fixed;top:-9999px;left:-9999px;width:1px;height:1px;border:none'
      document.body.appendChild(iframe)
      iframe.contentDocument!.open()
      iframe.contentDocument!.write(html)
      iframe.contentDocument!.close()
      iframe.contentWindow!.focus()
      iframe.contentWindow!.print()
      setTimeout(() => document.body.removeChild(iframe), 2000)
      onClose()
      return
    }

    win.document.open()
    win.document.write(html)
    win.document.close()
    win.focus()

    // Tunggu konten render lalu auto-print
    win.onload = () => {
      win.print()
      // Tutup tab preview setelah print dialog selesai
      win.onafterprint = () => win.close()
    }

    onClose()
  }, [buildPrintContent, onClose])

  if (!open) return null

  // ── UI ────────────────────────────────────
  const scopeOptions: { value: Scope; label: string; desc: string; count: number; icon: React.ReactNode }[] = [
    {
      value: 'all',
      label: 'Semua Baris',
      desc: 'Cetak seluruh data buku ini',
      count: rows.length,
      icon: <FileText size={20} aria-hidden="true" />,
    },
    ...(isFiltering
      ? [{
          value: 'filtered' as Scope,
          label: 'Hasil Filter Saja',
          desc: 'Hanya baris yang sedang tampil (sesuai pencarian/filter)',
          count: filtered.length,
          icon: <Filter size={20} aria-hidden="true" />,
        }]
      : []),
  ]

  const kopLine = desaInfo.desa
    ? `Desa ${desaInfo.desa}${desaInfo.kecamatan ? `, Kec. ${desaInfo.kecamatan}` : ''}`
    : 'Desa —'

  return (
    <ModalShell onClose={onClose} titleId={titleId} layer="overlay" scroll>
      <div className="rg-mh">
        <span className="rg-mic"><Printer size={22} aria-hidden="true" /></span>
        <div className="tx">
          <h2 id={titleId}>Cetak Buku</h2>
          <p className="sub">{book.kode} &middot; TA {year}</p>
        </div>
        <button type="button" className="rg-ib" onClick={onClose} aria-label="Tutup">
          <X size={20} aria-hidden="true" />
        </button>
      </div>

      <div className="rg-scr rg-mb">
        {/* Pratinjau kertas A4 — mengikuti cakupan yang dipilih */}
        <PaperPreview
          kop={kopLine}
          book={book}
          year={String(year)}
          rows={targetRows}
          filteredScope={scope === 'filtered'}
        />

        <p className="rg-lbl">Data yang dicetak</p>
        <div role="group" aria-label="Data yang dicetak">
          {scopeOptions.map(opt => {
            const isActive = scope === opt.value
            return (
              <button
                key={opt.value}
                type="button"
                className={`rg-op${isActive ? ' on' : ''}`}
                aria-pressed={isActive}
                onClick={() => setScope(opt.value)}
              >
                <span className="ic">{opt.icon}</span>
                <span className="tx">
                  <b>{opt.label}</b>
                  <small>{opt.desc}</small>
                </span>
                <span className="cnt">{opt.count}</span>
                {isActive && <Check size={18} aria-hidden="true" />}
              </button>
            )
          })}
        </div>

        {/* Info desa (kop surat) */}
        {desaInfo.desa ? (
          <div className="rg-note" style={{ marginTop: 4 }}>
            <FileText size={16} aria-hidden="true" />
            <span>
              <b>Kop surat:</b> Desa {desaInfo.desa}, Kec. {desaInfo.kecamatan}
              <br />
              Kab. {desaInfo.kabupaten} · Prov. {desaInfo.provinsi}
            </span>
          </div>
        ) : (
          <div className="rg-note wn" style={{ marginTop: 4 }}>
            <AlertTriangle size={16} aria-hidden="true" />
            <span>
              Info Desa belum diisi — kop surat akan kosong.
              <br />
              Lengkapi di menu Pengaturan.
            </span>
          </div>
        )}

        {/* Tombol cetak */}
        <button
          type="button"
          className="rg-cta"
          style={{ marginTop: 14 }}
          data-autofocus
          onClick={handlePrint}
          disabled={targetRows.length === 0}
        >
          <Printer size={18} aria-hidden="true" />
          {targetRows.length === 0
            ? 'Tidak ada data untuk dicetak'
            : `Cetak ${targetRows.length} Baris`
          }
        </button>

        <p className="rg-fine">
          Akan membuka tab baru dengan tampilan siap cetak (A4 portrait)
        </p>
      </div>
    </ModalShell>
  )
}

// ── Pratinjau kertas (ilustrasi A4 portrait skala kecil) ──
// Hanya tampilan, mengikuti cakupan yang dipilih. Fase 8 (D4 opsi b, hibrida): struktur
// Fase 5 dipertahankan (kop, judul, kode/TA, lencana filter, header, maks. 5 baris, jumlah baris),
// tetapi `PREVIEW_REAL_ROWS` baris pertama kini berisi TEKS NYATA — nomor dan kolom judul
// (`pickTitleColumn`) — dirender sebagai teks React (BUKAN innerHTML: isi sel bebas diketik
// pengguna). Judul diberi lebar penuh kertas dan DIBUNGKUS maks. 2 baris (CSS line-clamp;
// DOM tetap memuat teks lengkap); kolom tanggal sengaja tidak ditampilkan di pratinjau agar
// judul tidak terpotong (tanggal tetap ada di dokumen cetak). Sisanya (hingga 5) tetap garis
// penanda. Pratinjau tidak menyentuh HTML cetak.
const PREVIEW_MAX_ROWS  = 5
const PREVIEW_REAL_ROWS = 3

function PaperPreview({
  kop, book, year, rows, filteredScope,
}: {
  kop: string
  book: BookDef
  year: string
  rows: BookRow[]
  filteredScope: boolean
}) {
  const rowCount = rows.length
  const bars     = Math.min(rowCount, PREVIEW_MAX_ROWS)
  const real     = rows.slice(0, Math.min(rowCount, PREVIEW_REAL_ROWS))
  const titleCol = pickTitleColumn(book.cols)
  return (
    <div className="rg-pp">
      <div
        className="rg-paper"
        role="img"
        aria-label={`Pratinjau kertas A4: ${book.judul}, TA ${year}, ${rowCount} baris${filteredScope ? ', data terfilter' : ''}`}
      >
        <p className="k" aria-hidden="true">{kop}</p>
        <p className="t" aria-hidden="true">{book.judul}</p>
        <p className="s" aria-hidden="true">{book.kode} — TA {year}</p>
        {filteredScope && <span className="tg" aria-hidden="true">Data Terfilter</span>}
        <div className="th" aria-hidden="true">
          <span>No</span>
          <span className="tx">{titleCol?.l ?? ''}</span>
        </div>
        {rowCount === 0 && <p className="em" aria-hidden="true">Tidak ada baris</p>}
        {real.map((row, i) => (
          <div key={row._id ?? i} className="tr d" aria-hidden="true">
            <span className="n">{String(row.no ?? i + 1)}</span>
            <span className="tx">{cellDisplay(titleCol?.type, titleCol ? row[titleCol.k] : undefined).text}</span>
          </div>
        ))}
        {Array.from({ length: Math.max(0, bars - real.length) }, (_, i) => (
          <div key={`g${i}`} className="tr" aria-hidden="true"><i /><i /><i /></div>
        ))}
        <p className="ft" aria-hidden="true">{rowCount} baris</p>
      </div>
    </div>
  )
}
