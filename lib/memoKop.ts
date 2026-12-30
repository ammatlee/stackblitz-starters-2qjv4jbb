/** Kop memorandum BKI (latar, logo, footer) disalin dari contoh memo PKBL; gambar ada di public/memo. */
export const KOP_FILES = { latar: 'kop-latar.jpg', telepon: 'ikon-telepon.png', faks: 'ikon-faks.png', surel: 'ikon-surel.png' } as const;
export type KopImages = Record<keyof typeof KOP_FILES, ArrayBuffer | Uint8Array>;

export async function loadKopImages(): Promise<KopImages> {
  const entries = await Promise.all(
    Object.entries(KOP_FILES).map(async ([key, file]) => {
      const r = await fetch(`/memo/${file}`);
      if (!r.ok) throw new Error(`Gambar kop ${file} tidak bisa dimuat`);
      return [key, await r.arrayBuffer()] as const;
    }),
  );
  return Object.fromEntries(entries) as KopImages;
}

const EMU_PX = 9525; // library docx memakai piksel 96 dpi
const px = (emu: number) => emu / EMU_PX;

export function buildKop(d: typeof import('docx'), img: KopImages) {
  const { Header, Footer, Paragraph, TextRun, ImageRun, Table, TableRow, TableCell, WidthType, AlignmentType, BorderStyle, HorizontalPositionRelativeFrom, VerticalPositionRelativeFrom, HorizontalPositionAlign, VerticalPositionAlign } = d;

  // dipusatkan terhadap halaman di belakang teks, ukuran sama dengan contoh
  const behind = (data: ArrayBuffer | Uint8Array, cx: number, cy: number) =>
    new ImageRun({
      type: 'jpg',
      data,
      transformation: { width: px(cx), height: px(cy) },
      floating: {
        horizontalPosition: { relative: HorizontalPositionRelativeFrom.PAGE, align: HorizontalPositionAlign.CENTER },
        verticalPosition: { relative: VerticalPositionRelativeFrom.PAGE, align: VerticalPositionAlign.CENTER },
        behindDocument: true,
        allowOverlap: true,
        layoutInCell: false,
      },
    });
  const header = new Header({
    children: [new Paragraph({ children: [behind(img.latar, 7550150, 10722498)] })],
  });

  const NONE = { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' };
  const noBorders = { top: NONE, bottom: NONE, left: NONE, right: NONE };
  const W = [3917, 465, 4645];
  const line = (children: InstanceType<typeof TextRun | typeof ImageRun>[], align?: (typeof AlignmentType)[keyof typeof AlignmentType]) =>
    new Paragraph({ spacing: { line: 195, lineRule: 'atLeast' }, alignment: align, children });
  const text = (t: string, bold = false) => new TextRun({ text: t, bold, size: 18, font: 'Calibri' });
  const icon = (data: ArrayBuffer | Uint8Array, cx: number, cy: number) => new ImageRun({ type: 'png', data, transformation: { width: px(cx), height: px(cy) } });
  const row = (a: ReturnType<typeof line>, b: ReturnType<typeof line>, c: ReturnType<typeof line>) =>
    new TableRow({ children: [a, b, c].map((p, i) => new TableCell({ width: { size: W[i], type: WidthType.DXA }, borders: noBorders, children: [p] })) });

  const footer = new Footer({
    children: [
      new Table({
        width: { size: W[0] + W[1] + W[2], type: WidthType.DXA },
        columnWidths: W,
        borders: { ...noBorders, insideHorizontal: NONE, insideVertical: NONE },
        rows: [
          row(line([text('PT. Biro Klasifikasi Indonesia (Persero)', true)]), line([icon(img.telepon, 129600, 129600)], AlignmentType.CENTER), line([text('(62-21) 4301017, 43611903')])),
          row(line([text('Jl. Yos Sudarso No. 38-40')]), line([icon(img.faks, 129600, 129600)], AlignmentType.CENTER), line([text('(62-21) 43932509')])),
          row(line([text('JAKARTA - 14320')]), line([icon(img.surel, 158400, 115200)], AlignmentType.CENTER), line([text('ho@bki.co.id')])),
          row(line([text('INDONESIA')]), line([]), line([text('www.bki.co.id', true)], AlignmentType.RIGHT)),
        ],
      }),
      new Paragraph({ spacing: { line: 240 }, children: [] }),
    ],
  });
  return { header, footer };
}
