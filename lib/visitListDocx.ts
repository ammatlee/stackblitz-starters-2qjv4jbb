/**
 * Daftar Kunjungan Survey → file Word asli (.docx), mengikuti contoh formulir FQ.088-2014/Rev.0:
 * A4 landscape, logo BKI di kiri judul, kotak Hari Kerja / Hari Libur / Diluar Jam Kerja / Luar Dok,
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
  ['luardok', 'Luar Dok'],
];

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

const hm = (t: string) => (t ? t.replace(':', '.') : '');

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
    Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell, WidthType, AlignmentType, BorderStyle, ImageRun,
    VerticalMergeType, TableLayoutType, PageOrientation, HorizontalPositionRelativeFrom, VerticalPositionRelativeFrom, TextWrappingType,
  } = d;

  const FONT = 'Arial';
  const BODY = 20; // 10 pt untuk isi tabel
  const NONE = { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' };
  const NO_BORDERS = { top: NONE, bottom: NONE, left: NONE, right: NONE };
  const LINE = { style: BorderStyle.SINGLE, size: 4, color: '000000' };
  const BOX = { top: LINE, bottom: LINE, left: LINE, right: LINE };

  const run = (text: string, p: { bold?: boolean; size?: number; border?: boolean } = {}) =>
    new TextRun({
      text,
      font: FONT,
      bold: p.bold,
      size: p.size,
      border: p.border ? { style: BorderStyle.SINGLE, size: 6, color: '000000', space: 0 } : undefined,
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
  const W_HEAD = [2700, 7600, 3600, 950]; // jumlah 14850, sama dengan lebar tabel utama
  const meta: [string, string][] = [
    ['NAMA KAPAL', o.vessel.toUpperCase()],
    ['PEMILIK/PEMOHON', o.owner.toUpperCase()],
    ['NAMA SURVEYOR', o.surveyor.toUpperCase()],
    ['NO. LAPORAN', o.reportNo],
  ];
  const lineSp = { after: 0, line: 360 };
  const hCell = (w: number, children: InstanceType<typeof Paragraph>[]) =>
    new TableCell({ width: { size: w, type: WidthType.DXA }, borders: NO_BORDERS, margins: { top: 0, bottom: 0, left: 0, right: 80 }, children });

  const headRows = meta.map(([label, value], i) => {
    const [fk, fl] = VISIT_FLAGS[i];
    const checked = o.flags.includes(fk);
    return new TableRow({
      children: [
        hCell(W_HEAD[0], [new Paragraph({ spacing: lineSp, children: [run(label, { size: 22 })] })]),
        hCell(W_HEAD[1], [new Paragraph({ spacing: lineSp, children: [run(': ' + value, { size: 22 })] })]),
        hCell(W_HEAD[2], [new Paragraph({ spacing: lineSp, children: [run(fl, { size: 22 })] })]),
        hCell(W_HEAD[3], [new Paragraph({ spacing: lineSp, children: [run(checked ? '\u00A0X\u00A0' : '\u00A0\u00A0\u00A0', { size: 22, bold: true, border: true })] })]),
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
  const W = [675, 1735, 1276, 1276, 1275, 2552, 4111, 1950]; // jumlah 14850
  const cell = (
    i: number,
    paras: InstanceType<typeof Paragraph>[],
    extra: { span?: number; vm?: (typeof VerticalMergeType)[keyof typeof VerticalMergeType]; w?: number } = {},
  ) =>
    new TableCell({
      width: { size: extra.w ?? W[i], type: WidthType.DXA },
      borders: BOX,
      columnSpan: extra.span,
      verticalMerge: extra.vm,
      margins: { top: 40, bottom: 40, left: 108, right: 108 },
      children: paras,
    });
  const P = (text: string, p: { bold?: boolean; center?: boolean; size?: number } = {}) =>
    new Paragraph({ alignment: p.center ? AlignmentType.CENTER : undefined, spacing: { after: 0, line: 240 }, children: [run(text, { bold: p.bold, size: p.size ?? BODY })] });
  const H = (text: string) => P(text, { bold: true, center: true, size: 22 });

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

  const dataRows = sortVisits(o.visits).map((v, i) => {
    const tgl = v.de && v.de !== v.ds ? [visitDayDate(v.ds), 's/d ' + visitDayDate(v.de)] : [visitDayDate(v.ds)];
    const items = visitItems(v.act);
    return new TableRow({
      children: [
        cell(0, [P(`${i + 1}.`, { center: true })]),
        cell(1, tgl.map((t) => P(t))),
        cell(2, [P(hm(v.ts), { center: true })]),
        cell(3, [P(hm(v.te), { center: true })]),
        cell(4, [P(v.place.toUpperCase())]),
        cell(5, [P(o.jenis)]),
        cell(6, items.length ? items.map((t) => P(t)) : [P('')]),
        cell(7, [P('')]),
      ],
    });
  });

  const table = new Table({
    width: { size: 14850, type: WidthType.DXA },
    indent: { size: -459, type: WidthType.DXA },
    columnWidths: W,
    layout: TableLayoutType.FIXED,
    rows: [head1, head2, ...dataRows],
  });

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
            margin: { top: 1440, right: 1440, bottom: 851, left: 1440, header: 709, footer: 709 },
          },
        },
        children: [
          centered(titleKids),
          centered([run('(LIST OF VISIT SURVEY)', { bold: true, size: 22 })]),
          new Paragraph({ spacing: { after: 0 }, children: [] }),
          new Paragraph({ spacing: { after: 0 }, children: [] }),
          headTable,
          new Paragraph({ spacing: { after: 0 }, children: [run('', { size: 16 })] }),
          table,
          new Paragraph({ spacing: { after: 0 }, indent: { left: -567 }, children: [run(VISIT_FORM_CODE, { size: 18 })] }),
        ],
      },
    ],
  });
  return Packer.toBlob(doc);
}
