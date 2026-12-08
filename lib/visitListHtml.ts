/**
 * Daftar Kunjungan Survey → halaman HTML siap cetak / simpan PDF (FQ.088-2014/Rev.0).
 * Tata letak dan ukuran kolom sama dengan berkas Word (lib/visitListDocx.ts): A4 landscape,
 * logo di kiri judul, kotak pilihan sejajar dengan identitas kapal, tabel 8 kolom dengan judul kolom diulang,
 * tanpa garis pemisah antar kunjungan, dan kolom memanjang penuh satu halaman seperti contoh formulir.
 */
import { VISIT_CHECK, VISIT_COLS, VISIT_FLAGS, VISIT_FORM_CODE, VISIT_HEAD_COLS, VISIT_TABLE_W, hm, sortVisits, visitDateLines, visitItems, visitPages, visitRowTwips } from './visitListDocx';
import type { VisitDocInput } from './visitListDocx';

export type VisitHtmlInput = Omit<VisitDocInput, 'logo'> & { logoUrl?: string };

const esc = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
/** Tinggi bagian atas halaman 1 pada halaman cetak (twip): judul, identitas kapal, judul kolom. */
const ABOVE_HTML_TW = 3500;
/** Tinggi kode formulir di bawah tabel pada halaman cetak (twip). */
const FOOT_HTML_TW = 230;
const pt = (tw: number) => (tw / 20).toFixed(1) + 'pt';
const pct = (w: number) => ((w / VISIT_TABLE_W) * 100).toFixed(3) + '%';

export function buildVisitListHtml(o: VisitHtmlInput): string {
  const rowHtml = (v: VisitHtmlInput['visits'][number], no: number) => {
    const tgl = visitDateLines(v).map(esc).join('<br>');
    const items = visitItems(v.act).map(esc).join('<br>');
    return `<tr style="height:${pt(visitRowTwips(v, o.jenis))}"><td class="c">${no}.</td><td>${tgl}</td><td class="c">${esc(hm(v.ts))}</td><td class="c">${esc(hm(v.te))}</td><td>${esc(v.place.toUpperCase())}</td><td>${esc(o.jenis)}</td><td>${items}</td><td></td></tr>`;
  };
  const meta: [string, string][] = [
    ['NAMA KAPAL', o.vessel.toUpperCase()],
    ['PEMILIK/PEMOHON', o.owner.toUpperCase()],
    ['NAMA SURVEYOR', o.surveyor.toUpperCase()],
    ['NO. LAPORAN', o.reportNo],
  ];
  const metaRows = meta
    .map(([label, value], i) => {
      const flag = VISIT_FLAGS[i]; // baris ke-4 (No. Laporan) tidak punya kotak pilihan
      const box = flag ? `<span class="bx">${o.flags.includes(flag[0]) ? VISIT_CHECK : ''}</span>` : '';
      return `<tr><td>${esc(label)}</td><td>: ${esc(value)}</td><td>${esc(flag ? flag[1] : '')}</td><td>${box}</td></tr>`;
    })
    .join('');
  const THEAD = '<thead><tr><th rowspan="2">No.</th><th rowspan="2">Hari/Tanggal</th><th colspan="2">Jam</th><th rowspan="2">Tempat</th><th rowspan="2">Jenis Survey</th><th rowspan="2">Item Pemeriksaan</th><th rowspan="2">Tanda Tangan<br>OS/Crew</th></tr><tr><th>Mulai</th><th>Selesai</th></tr></thead>';
  const cg = (cols: number[]) => `<colgroup>${cols.map((w) => `<col style="width:${pct(w)}">`).join('')}</colgroup>`;
  const logo = o.logoUrl ? `<img class="lg" src="${esc(o.logoUrl)}" alt="Logo BKI">` : '';
  // Tiap halaman = satu tabel sendiri dengan judul kolom, baris kunjungan, dan baris pengisi (kolom memanjang sampai dasar
  // halaman dan tertutup garis bawah, seperti contoh formulir) lalu kode formulir. Pemisah halaman ditentukan di sini.
  const pages = visitPages(o.visits, o.jenis, ABOVE_HTML_TW, FOOT_HTML_TW);
  const tableOf = (pg: ReturnType<typeof visitPages>[number]) => {
    const rows = pg.rows.map(({ v, no }) => rowHtml(v, no)).join('');
    const fill = `<tr class="fill" style="height:${pt(pg.fill)}">${VISIT_COLS.map(() => '<td></td>').join('')}</tr>`;
    return `<table class="t" style="margin-top:8pt">${cg(VISIT_COLS)}${THEAD}<tbody>${rows}${fill}</tbody></table><div class="ft">${esc(VISIT_FORM_CODE)}</div>`;
  };
  const tables = pages.map((pg, i) => `<div class="pg${i < pages.length - 1 ? ' brk' : ''}">${tableOf(pg)}</div>`);
  const first = tables.shift() as string;
  return `<!doctype html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Daftar Kunjungan Survey - ${esc(o.vessel)}</title>
<style>
@page{size:A4 landscape;margin:25.4mm 17.8mm 15mm 17.3mm}
*{box-sizing:border-box}
html,body{margin:0}
body{font-family:Arial,"Liberation Sans",Helvetica,sans-serif;color:#000;font-size:11pt;padding:12px;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.hd{position:relative;text-align:center;height:62.5pt;padding-top:6.5pt}
.hd h1{margin:0;font-size:16pt;line-height:1.15;font-weight:700}
.hd .sub{margin:0;font-size:11pt;line-height:1.15;font-weight:700}
.lg{position:absolute;left:0;top:0;width:55.5pt;height:55.5pt}
table{table-layout:fixed;border-collapse:collapse;width:100%}
table.meta td{padding:0 4pt 0 0;line-height:1.5;vertical-align:middle;font-size:11pt}
.bx{display:inline-block;width:12pt;height:12pt;border:.75pt solid #000;text-align:center;font-size:10pt;font-weight:700;line-height:10.5pt;vertical-align:middle;position:relative;top:-1pt}
table.t{margin-top:8pt}
table.t th,table.t td{border:.5pt solid #000;padding:2pt 5.4pt;vertical-align:top;overflow-wrap:anywhere}
table.t th{text-align:center;font-weight:700;font-size:11pt;line-height:1.15}
table.t td{font-size:10pt;line-height:1.15}
table.t thead{display:table-header-group}
table.t tr{page-break-inside:avoid}
.pg.brk{page-break-after:always;break-after:page}
/* garis mendatar hanya di bawah judul kolom dan di dasar tabel; tidak ada garis pemisah antar kunjungan */
table.t tbody td{border-top:0;border-bottom:0}
table.t tbody tr.fill td{border-bottom:.5pt solid #000;padding:0}
.c{text-align:center}
.ft{margin:2pt 0 0;font-size:9pt}
.bar{position:sticky;top:0;background:#0f172a;color:#fff;padding:8px 12px;margin:-12px -12px 12px;display:flex;gap:8px;align-items:center;font-size:13px;font-family:Arial,Helvetica,sans-serif}
.bar button{background:#14b8a6;border:0;color:#042f2e;font-weight:700;padding:8px 14px;border-radius:8px;font-size:13px}
@media print{.bar{display:none}body{padding:0}}
</style></head><body>
<div class="bar"><button onclick="window.print()">Cetak / Simpan PDF</button><span>Pilih &quot;Simpan sebagai PDF&quot; di dialog cetak. Atur Orientasi ke Lanskap bila belum.</span></div>
<div class="hd">${logo}<h1>DAFTAR KUNJUNGAN SURVEY</h1><div class="sub">(LIST OF VISIT SURVEY)</div></div>
<table class="meta">${cg(VISIT_HEAD_COLS)}${metaRows}</table>
${first}
${tables.join('')}
</body></html>`;
}
