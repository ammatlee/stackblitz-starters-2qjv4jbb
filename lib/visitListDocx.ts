/**
 * Daftar Kunjungan Survey → file Word asli (.docx), mengikuti contoh formulir FQ.088-2014/Rev.0:
 * A4 landscape, logo BKI di kiri judul, kotak Hari Kerja / Hari Libur / Diluar Jam Kerja,
 * tabel 8 kolom (No., Hari/Tanggal, Jam Mulai-Selesai, Tempat, Jenis Survey, Item Pemeriksaan, Tanda Tangan OS/Crew)
 * dan kode formulir di bawah tabel. Library "docx" dimuat hanya saat tombol Unduh ditekan.
 */

export const VISIT_FORM_CODE = 'FQ.088-2014/Rev.0';
export const VISIT_LOGO_URL = '/logo-bki.png';

/** Kotak pilihan di kanan atas formulir: [kode, label]. Urutan sama dengan contoh. */
export const VISIT_FLAGS: [string, string][] = [
  ['kerja', 'Hari Kerja'],
  ['libur', 'Hari Libur'],
  ['luarjam', 'Diluar Jam Kerja'],
];

/** Lebar kolom (twip; 1 pt = 20) tabel kunjungan: No., Hari/Tanggal, Mulai, Selesai, Tempat, Jenis Survey, Item Pemeriksaan, TTD. Jumlah 14850. Dipakai Word dan halaman cetak. */
export const VISIT_COLS = [675, 2250, 1100, 1100, 1575, 2552, 3648, 1950];
/** Lebar blok identitas: label, nilai, label kotak, kotak. Jumlah 14850. */
export const VISIT_HEAD_COLS = [2700, 7600, 3600, 950];
export const VISIT_TABLE_W = 14850;
export const VISIT_CHECK = '\u2713'; // tanda centang pada kotak pilihan (Word dan cetak)

export type VisitDocRow = { ds: string; ts: string; de: string; te: string; place: string; act: string };
export type VisitDocInput = {
  vessel: string;
  owner: string;
  surveyor: string;
  reportNo: string;
  jenis: string;
  flags: string[];
  visits: VisitDocRow[];
  /** Isi berkas PNG logo; null/kosong = dokumen dibuat tanpa logo. */
  logo?: Uint8Array | null;
};

const DAYS = ['MINGGU', 'SENIN', 'SELASA', 'RABU', 'KAMIS', 'JUMAT', 'SABTU'];

/** "SENIN / 07.12.2026"; kosong bila bukan tanggal yyyy-mm-dd. */
export function visitDayDate(iso: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return '';
  const [y, m, d] = iso.split('-').map(Number);
  return `${DAYS[new Date(y, m - 1, d).getDay()]} / ${String(d).padStart(2, '0')}.${String(m).padStart(2, '0')}.${y}`;
}

/** Baris kolom Hari/Tanggal: satu tanggal, atau "mulai / s/d / selesai" (masing-masing satu baris) bila lebih dari sehari. */
export function visitDateLines(v: { ds: string; de: string }): string[] {
  return v.de && v.de !== v.ds ? [visitDayDate(v.ds), 's/d', visitDayDate(v.de)] : [visitDayDate(v.ds)];
}

export const hm = (t: string) => (t ? t.replace(':', '.') : '');

export function sortVisits<T extends { ds: string; ts: string }>(list: T[]): T[] {
  return [...list].sort((a, b) => (a.ds + a.ts).localeCompare(b.ds + b.ts));
}

/** Satu baris item pemeriksaan per baris ketikan, huruf besar, diawali "- ". */
export function visitItems(act: string): string[] {
  return act
    .split('\n')
    .map((x) => x.trim())
    .filter(Boolean)
    .map((x) => '- ' + x.toUpperCase());
}

/**
 * Tata letak halaman penuh: seperti contoh formulir, tabel selalu memanjang sampai dasar halaman dan
 * garis mendatar HANYA ada di bawah judul kolom dan di dasar tabel (tidak ada garis pemisah antar kunjungan).
 * Pembagian halaman ditentukan di sini (bukan oleh Word/peramban): tiap halaman = satu tabel sendiri dengan judul kolom,
 * baris kunjungan tanpa garis atas/bawah, dan satu baris pengisi yang tingginya = sisa halaman, sehingga garis bawah
 * selalu ada di dasar SETIAP halaman. Satuan twip (1 pt = 20).
 */
export const VISIT_LINE_TW = 230; // satu baris Arial 10 pt
export const VISIT_ROW_PAD_TW = 80; // margin atas + bawah sel; Word menambahkannya di luar tinggi minimum baris
export const VISIT_ROW_MIN_TW = 1000; // tinggi minimum satu kunjungan (ruang tanda tangan / stempel + jarak antar kunjungan)
export const VISIT_PAGE_BODY_TW = 9615; // tinggi area isi A4 landscape (11906 - 1440 - 851)
export const VISIT_HEAD_ROWS_TW = 720; // dua baris judul kolom (diulang di tiap halaman)
export const VISIT_SAFETY_TW = 230; // cadangan satu baris supaya halaman tidak meluber
export const VISIT_BREAK_TW = 40; // paragraf pemisah halaman (setipis mungkin) di awal halaman ke-2 dst.
/** Tinggi bagian atas halaman 1 di Word: judul, identitas kapal, judul kolom tabel. */
export const VISIT_ABOVE_DOCX_TW = 3750;

/** Perkiraan jumlah baris teks bila `text` dibungkus dalam kolom selebar `colW` twip (huruf besar Arial 10 pt ≈ 6,8 pt per huruf, sengaja dibulatkan ke atas). */
export function visitWrapLines(text: string, colW: number): number {
  const perLine = Math.max(1, Math.floor((colW - 216) / 20 / 6.8));
  let lines = 1;
  let cur = 0;
  for (const word of text.split(/\s+/).filter(Boolean)) {
    let w = word.length;
    if (cur > 0 && cur + 1 + w > perLine) {
      lines++;
      cur = 0;
    }
    while (w > perLine) {
      lines++;
      w -= perLine;
    }
    cur = cur === 0 ? w : cur + 1 + w;
  }
  return lines;
}

/** Tinggi satu baris kunjungan (twip) = yang tertinggi dari semua kolom, minimal VISIT_ROW_MIN_TW. Dipakai sebagai tinggi minimum baris. */
export function visitRowTwips(v: VisitDocRow, jenis: string): number {
  const c = VISIT_COLS;
  const items = visitItems(v.act).reduce((n, t) => n + visitWrapLines(t, c[6]), 0);
  const lines = Math.max(
    visitDateLines(v).reduce((n, t) => n + visitWrapLines(t, c[1]), 0),
    visitWrapLines(v.place.toUpperCase(), c[4]),
    visitWrapLines(jenis, c[5]),
    items,
    1,
  );
  return Math.max(VISIT_ROW_MIN_TW, lines * VISIT_LINE_TW);
}

export type VisitPage = { rows: { v: VisitDocRow; no: number }[]; fill: number };

/**
 * Membagi kunjungan (urut tanggal) ke halaman. Baris yang tidak muat pindah utuh ke halaman berikut.
 * `aboveTw` = tinggi semua yang ada di atas baris kunjungan pertama di halaman 1 (judul, identitas, judul kolom);
 * `footTw` = tinggi kode formulir bila ada di dalam area isi (0 bila dipasang sebagai footer halaman).
 * `fill` = tinggi baris pengisi tiap halaman, tidak pernah di bawah 120.
 */
export function visitPages(visits: VisitDocRow[], jenis: string, aboveTw: number, footTw = 0): VisitPage[] {
  const pages: VisitPage[] = [];
  let cap = VISIT_PAGE_BODY_TW - aboveTw;
  let used = 0;
  let cur: VisitPage = { rows: [], fill: 0 };
  const close = () => {
    cur.fill = Math.max(120, cap - used - footTw - VISIT_SAFETY_TW);
    pages.push(cur);
  };
  sortVisits(visits).forEach((v, i) => {
    const h = visitRowTwips(v, jenis) + VISIT_ROW_PAD_TW;
    if (cur.rows.length > 0 && used + h > cap) {
      close();
      cur = { rows: [], fill: 0 };
      cap = VISIT_PAGE_BODY_TW - VISIT_HEAD_ROWS_TW - VISIT_BREAK_TW;
      used = 0;
    }
    cur.rows.push({ v, no: i + 1 });
    used += h;
  });
  close();
  return pages;
}

export function visitListFileName(vessel: string): string {
  return `Daftar_Kunjungan_Survey_${(vessel || 'kapal').replace(/[^A-Za-z0-9]+/g, '_')}.docx`;
}

/** Unduh logo dari /public. null bila gagal (dokumen tetap dibuat, tanpa logo). Hanya di peramban. */
export async function loadVisitLogo(): Promise<Uint8Array | null> {
  try {
    const res = await fetch(VISIT_LOGO_URL);
    if (!res.ok) return null;
    return new Uint8Array(await res.arrayBuffer());
  } catch {
    return null;
  }
}

export async function visitListDocxBlob(o: VisitDocInput): Promise<Blob> {
  const d = await import('docx');
  const {
    Document, Packer, Footer, Paragraph, TextRun, Table, TableRow, TableCell, WidthType, AlignmentType, BorderStyle, ImageRun,
    VerticalMergeType, TableLayoutType, PageOrientation, HeightRule, VerticalAlign, LineRuleType, HorizontalPositionRelativeFrom, VerticalPositionRelativeFrom, TextWrappingType,
  } = d;

  const FONT = 'Arial';
  const BODY = 20; // 10 pt untuk isi tabel
  const NONE = { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' };
  const NO_BORDERS = { top: NONE, bottom: NONE, left: NONE, right: NONE };
  const LINE = { style: BorderStyle.SINGLE, size: 4, color: '000000' };
  const BOX = { top: LINE, bottom: LINE, left: LINE, right: LINE };

  const run = (text: string, p: { bold?: boolean; size?: number } = {}) =>
    new TextRun({
      text,
      font: FONT,
      bold: p.bold,
      size: p.size,
    });

  // ── Judul + logo ──────────────────────────────────────────────────────────
  const titleKids: InstanceType<typeof TextRun | typeof ImageRun>[] = [];
  if (o.logo && o.logo.length > 0) {
    titleKids.push(
      new ImageRun({
        type: 'png',
        data: o.logo,
        transformation: { width: 74, height: 74 },
        altText: { name: 'Logo BKI', description: 'Logo BKI', title: 'Logo BKI' },
        floating: {
          horizontalPosition: { relative: HorizontalPositionRelativeFrom.COLUMN, offset: -326939 },
          verticalPosition: { relative: VerticalPositionRelativeFrom.PARAGRAPH, offset: -82378 },
          behindDocument: true,
          allowOverlap: true,
          wrap: { type: TextWrappingType.NONE },
        },
      }),
    );
  }
  titleKids.push(run('DAFTAR KUNJUNGAN SURVEY', { bold: true, size: 32 }));

  const centered = (children: InstanceType<typeof TextRun | typeof ImageRun>[]) =>
    new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 0 }, children });

  // ── Blok identitas kapal (kiri) + kotak pilihan (kanan) ───────────────────
  const W_HEAD = VISIT_HEAD_COLS;
  const meta: [string, string][] = [
    ['NAMA KAPAL', o.vessel.toUpperCase()],
    ['PEMILIK/PEMOHON', o.owner.toUpperCase()],
    ['NAMA SURVEYOR', o.surveyor.toUpperCase()],
    ['NO. LAPORAN', o.reportNo],
  ];
  const lineSp = { after: 0, line: 360 };
  const hCell = (w: number, children: (InstanceType<typeof Paragraph> | InstanceType<typeof Table>)[], vcenter = false) =>
    new TableCell({
      width: { size: w, type: WidthType.DXA },
      borders: NO_BORDERS,
      verticalAlign: vcenter ? VerticalAlign.CENTER : undefined,
      margins: { top: 0, bottom: 0, left: 0, right: 80 },
      children,
    });

  // Kotak pilihan: tabel kecil berukuran tetap 12 x 12 pt, jadi kotak tercentang dan kosong selalu sama besar.
  const checkBox = (checked: boolean) =>
    new Table({
      width: { size: 240, type: WidthType.DXA },
      columnWidths: [240],
      layout: TableLayoutType.FIXED,
      borders: { ...BOX, insideHorizontal: NONE, insideVertical: NONE },
      rows: [
        new TableRow({
          height: { value: 240, rule: HeightRule.EXACT },
          children: [
            new TableCell({
              width: { size: 240, type: WidthType.DXA },
              borders: BOX,
              verticalAlign: VerticalAlign.CENTER,
              margins: { top: 0, bottom: 0, left: 0, right: 0 },
              children: [new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 0, line: 240 }, children: checked ? [new TextRun({ text: VISIT_CHECK, font: 'Segoe UI Symbol', bold: true, size: 18 })] : [] })],
            }),
          ],
        }),
      ],
    });
  // Word mewajibkan satu paragraf setelah tabel di dalam sel; dibuat setipis mungkin.
  const afterBox = () => new Paragraph({ spacing: { after: 0, line: 20, lineRule: LineRuleType.EXACT }, children: [run('', { size: 2 })] });

  const headRows = meta.map(([label, value], i) => {
    const flag = VISIT_FLAGS[i]; // baris ke-4 (No. Laporan) tidak punya kotak pilihan
    const checked = !!flag && o.flags.includes(flag[0]);
    return new TableRow({
      children: [
        hCell(W_HEAD[0], [new Paragraph({ spacing: lineSp, children: [run(label, { size: 22 })] })]),
        hCell(W_HEAD[1], [new Paragraph({ spacing: lineSp, children: [run(': ' + value, { size: 22 })] })]),
        hCell(W_HEAD[2], [new Paragraph({ spacing: lineSp, children: flag ? [run(flag[1], { size: 22 })] : [] })]),
        hCell(W_HEAD[3], flag ? [checkBox(checked), afterBox()] : [new Paragraph({ spacing: lineSp, children: [] })], true),
      ],
    });
  });
  const headTable = new Table({
    width: { size: 14850, type: WidthType.DXA },
    indent: { size: -459, type: WidthType.DXA },
    columnWidths: W_HEAD,
    layout: TableLayoutType.FIXED,
    borders: { ...NO_BORDERS, insideHorizontal: NONE, insideVertical: NONE },
    rows: headRows,
  });

  // ── Tabel kunjungan ───────────────────────────────────────────────────────
  const W = VISIT_COLS;
  // Sel isi: hanya garis kiri-kanan, tanpa garis atas/bawah, supaya tidak ada garis pemisah antar kunjungan.
  const SIDES = { top: NONE, bottom: NONE, left: LINE, right: LINE };
  const cell = (
    i: number,
    paras: InstanceType<typeof Paragraph>[],
    extra: { span?: number; vm?: (typeof VerticalMergeType)[keyof typeof VerticalMergeType]; w?: number; borders?: Record<'top' | 'bottom' | 'left' | 'right', typeof NONE | typeof LINE> } = {},
  ) =>
    new TableCell({
      width: { size: extra.w ?? W[i], type: WidthType.DXA },
      borders: extra.borders ?? BOX,
      columnSpan: extra.span,
      verticalMerge: extra.vm,
      margins: { top: 40, bottom: 40, left: 108, right: 108 },
      children: paras,
    });
  const P = (text: string, p: { bold?: boolean; center?: boolean; size?: number } = {}) =>
    new Paragraph({ alignment: p.center ? AlignmentType.CENTER : undefined, spacing: { after: 0, line: 240 }, children: [run(text, { bold: p.bold, size: p.size ?? BODY })] });
  const H = (text: string) => P(text, { bold: true, center: true, size: 22 });

  const headRowsFn = () => {
  const head1 = new TableRow({
    tableHeader: true,
    children: [
      cell(0, [H('No.')], { vm: VerticalMergeType.RESTART }),
      cell(1, [H('Hari/Tanggal')], { vm: VerticalMergeType.RESTART }),
      cell(2, [H('Jam')], { span: 2, w: W[2] + W[3] }),
      cell(4, [H('Tempat')], { vm: VerticalMergeType.RESTART }),
      cell(5, [H('Jenis Survey')], { vm: VerticalMergeType.RESTART }),
      cell(6, [H('Item Pemeriksaan')], { vm: VerticalMergeType.RESTART }),
      cell(7, [H('Tanda Tangan'), H('OS/Crew')], { vm: VerticalMergeType.RESTART }),
    ],
  });
  const head2 = new TableRow({
    tableHeader: true,
    children: [
      cell(0, [P('')], { vm: VerticalMergeType.CONTINUE }),
      cell(1, [P('')], { vm: VerticalMergeType.CONTINUE }),
      cell(2, [H('Mulai')]),
      cell(3, [H('Selesai')]),
      cell(4, [P('')], { vm: VerticalMergeType.CONTINUE }),
      cell(5, [P('')], { vm: VerticalMergeType.CONTINUE }),
      cell(6, [P('')], { vm: VerticalMergeType.CONTINUE }),
      cell(7, [P('')], { vm: VerticalMergeType.CONTINUE }),
    ],
  });
  return [head1, head2];
  };

  const sb = { borders: SIDES };
  const pages = visitPages(o.visits, o.jenis, VISIT_ABOVE_DOCX_TW);
  const tableOf = (pg: VisitPage) => {
    const dataRows = pg.rows.map(({ v, no }) => {
      const tgl = visitDateLines(v);
      const items = visitItems(v.act);
      return new TableRow({
        cantSplit: true,
        height: { value: visitRowTwips(v, o.jenis), rule: HeightRule.ATLEAST },
        children: [
          cell(0, [P(`${no}.`, { center: true })], sb),
          cell(1, tgl.map((t) => P(t)), sb),
          cell(2, [P(hm(v.ts), { center: true })], sb),
          cell(3, [P(hm(v.te), { center: true })], sb),
          cell(4, [P(v.place.toUpperCase())], sb),
          cell(5, [P(o.jenis)], sb),
          cell(6, items.length ? items.map((t) => P(t)) : [P('')], sb),
          cell(7, [P('')], sb),
        ],
      });
    });
    // Baris pengisi: menarik garis kolom sampai dasar halaman dan menutup tabel dengan garis bawah.
    const fillRow = new TableRow({
      cantSplit: true,
      height: { value: pg.fill, rule: HeightRule.ATLEAST },
      children: W.map((_, i) => cell(i, [P('')], { borders: { top: NONE, bottom: LINE, left: LINE, right: LINE } })),
    });
    return new Table({
      width: { size: 14850, type: WidthType.DXA },
      indent: { size: -459, type: WidthType.DXA },
      columnWidths: W,
      layout: TableLayoutType.FIXED,
      rows: [...headRowsFn(), ...dataRows, fillRow],
    });
  };
  // Halaman ke-2 dst.: paragraf pemisah setipis mungkin dengan "page break before", lalu tabel halaman itu.
  const pageBreak = () => new Paragraph({ pageBreakBefore: true, spacing: { after: 0, line: 20, lineRule: LineRuleType.EXACT }, children: [run('', { size: 2 })] });
  const tableBlocks = pages.flatMap((pg, i) => (i === 0 ? [tableOf(pg)] : [pageBreak(), tableOf(pg)]));

  const doc = new Document({
    creator: o.surveyor || 'Surveyor BKI',
    title: `Daftar Kunjungan Survey - ${o.vessel}`,
    description: VISIT_FORM_CODE,
    styles: { default: { document: { run: { font: FONT, size: 22 } } } },
    sections: [
      {
        properties: {
          page: {
            // A4: lebar & tinggi diberikan portrait; docx menukarnya sendiri untuk landscape
            size: { width: 11906, height: 16838, orientation: PageOrientation.LANDSCAPE },
            margin: { top: 1440, right: 1440, bottom: 851, left: 1440, header: 709, footer: 400 },
          },
        },
        footers: {
          // Kode formulir sebagai footer: tetap di dasar setiap halaman dan tidak ikut bergeser / mendorong halaman kosong.
          default: new Footer({ children: [new Paragraph({ spacing: { after: 0 }, indent: { left: -567 }, children: [run(VISIT_FORM_CODE, { size: 18 })] })] }),
        },
        children: [
          centered(titleKids),
          centered([run('(LIST OF VISIT SURVEY)', { bold: true, size: 22 })]),
          new Paragraph({ spacing: { after: 0 }, children: [] }),
          new Paragraph({ spacing: { after: 0 }, children: [] }),
          headTable,
          new Paragraph({ spacing: { after: 0 }, children: [run('', { size: 16 })] }),
          ...tableBlocks,
        ],
      },
    ],
  });
  return Packer.toBlob(doc);
}
