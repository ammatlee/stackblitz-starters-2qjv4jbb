/* Checklist material → file Word (.docx), A4 tegak: kepala (kapal, lokasi, tanggal, surveyor untuk diisi tangan),
   grade dan isian konteks, lalu satu tabel per bagian. Library "docx" dimuat hanya saat tombol Unduh ditekan. */
import type { ChecklistReport } from './checklistReport';

export async function checklistDocxBlob(r: ChecklistReport, o: { dateIso: string }): Promise<Blob> {
  const d = await import('docx');
  const { Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell, WidthType, AlignmentType, ShadingType, Footer, PageNumber, TableLayoutType } = d;
  type Block = InstanceType<typeof Paragraph> | InstanceType<typeof Table>;
  const kids: Block[] = [];
  const dmy = (iso: string) => iso.split('-').reverse().join('.');

  const para = (text: string, p: { bold?: boolean; italics?: boolean; size?: number; before?: number; after?: number; center?: boolean; keepNext?: boolean } = {}) =>
    new Paragraph({
      alignment: p.center ? AlignmentType.CENTER : undefined,
      keepNext: p.keepNext,
      spacing: { before: p.before ?? 0, after: p.after ?? 40 },
      children: [new TextRun({ text, bold: p.bold, italics: p.italics, size: p.size })],
    });

  const PAGE_W = 9638; // A4 tegak (11906) dikurangi margin kiri-kanan
  const cell = (w: number, paras: InstanceType<typeof Paragraph>[], fill?: string) =>
    new TableCell({
      width: { size: w, type: WidthType.DXA },
      margins: { top: 50, bottom: 50, left: 90, right: 90 },
      shading: fill ? { type: ShadingType.CLEAR, color: 'auto', fill } : undefined,
      children: paras,
    });

  kids.push(para('Checklist material', { bold: true, size: 30, center: true, after: 60 }));
  kids.push(para(r.procedureTitle, { bold: true, size: 22, center: true, after: 40 }));
  if (r.component) kids.push(para(`Komponen: ${r.component}`, { size: 20, center: true, after: 120 }));

  // Kepala untuk diisi tangan: sel kosong dibiarkan agar bisa ditulis setelah dicetak.
  const HW = [1900, 2919, 1900, 2919];
  const head: [string, string][] = [['Kapal / proyek', ''], ['Lokasi', ''], ['Tanggal', dmy(o.dateIso)], ['Surveyor', '']];
  kids.push(
    new Table({
      width: { size: PAGE_W, type: WidthType.DXA },
      columnWidths: HW,
      layout: TableLayoutType.FIXED,
      rows: [0, 2].map((i) => new TableRow({ cantSplit: true, children: [cell(HW[0], [para(head[i][0], { bold: true, size: 18 })], 'F1F5F9'), cell(HW[1], [para(head[i][1], { size: 18 })]), cell(HW[2], [para(head[i + 1][0], { bold: true, size: 18 })], 'F1F5F9'), cell(HW[3], [para(head[i + 1][1], { size: 18 })])] })),
    }),
  );

  kids.push(para(`${r.family} · ${r.gradeLabel}`, { bold: true, size: 22, before: 160, after: 40, keepNext: true }));
  for (const c of r.context) kids.push(para(`${c.label}: ${c.value}`, { size: 18, after: 20 }));
  for (const w of r.warnings) kids.push(para(`Perhatian: ${w}`, { italics: true, size: 16, after: 20 }));
  kids.push(para(`${r.tally.tidak} tidak lulus · ${r.tally.belum} belum diisi`, { bold: true, size: 20, before: 80, after: 80 }));

  const W = [3300, 2300, 2438, 1600]; // jumlah = PAGE_W
  for (const s of r.sections) {
    kids.push(para(`${s.title}  (${s.summary})`, { bold: true, size: 20, before: 160, after: 60, keepNext: true }));
    kids.push(
      new Table({
        width: { size: PAGE_W, type: WidthType.DXA },
        columnWidths: W,
        layout: TableLayoutType.FIXED,
        rows: [
          new TableRow({ tableHeader: true, cantSplit: true, children: ['Parameter', 'Batas / acuan', 'Hasil', 'L / TL'].map((h, i) => cell(W[i], [para(h, { bold: true, size: 18 })], 'E2E8F0')) }),
          ...s.rows.map(
            (row) =>
              new TableRow({
                cantSplit: true,
                children: [
                  cell(W[0], [para(row.label, { size: 18 })]),
                  cell(W[1], [para(row.req, { size: 16 })]),
                  cell(W[2], [para(row.result || '', { size: 18 })]),
                  cell(W[3], [para(row.status, { bold: row.status === 'TL', size: 18 })]),
                ],
              }),
          ),
        ],
      }),
    );
  }

  for (const n of r.notes) kids.push(para(n, { size: 16, before: 60, after: 20 }));
  kids.push(para(`Sumber: ${r.source}.`, { size: 16, before: 120, after: 20 }));
  kids.push(para('Dokumen ini hasil alat bantu; acuan resmi tetap Rules yang berlaku.', { italics: true, size: 16 }));

  const doc = new Document({
    creator: 'Surveyor',
    title: `Checklist material ${r.procedureTitle}`,
    styles: { default: { document: { run: { font: 'Arial', size: 20 } } } },
    sections: [
      {
        properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 1134, right: 1134, bottom: 1134, left: 1134 } } },
        footers: {
          default: new Footer({
            children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: 'Checklist material · hal. ', size: 16 }), new TextRun({ children: [PageNumber.CURRENT], size: 16 })] })],
          }),
        },
        children: kids,
      },
    ],
  });
  return Packer.toBlob(doc);
}
