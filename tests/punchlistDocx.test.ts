import { describe, expect, it, vi } from 'vitest';

vi.mock('../lib/supabase', () => ({ supabase: null }));

import { punchlistDocxBlob, PHOTO_DOC_SIZE } from '../lib/punchlistDocx';
import type { DocPhoto } from '../lib/punchlistDocx';
import { groupPunchlist, RECAP_TITLE } from '../lib/punchlist';
import type { PunchRow } from '../lib/punchlist';
import { PHOTO_PHASE_LABEL } from '../lib/newbuildingPhotos';
import { readZip, textOf, paragraphsOf } from './helpers/unzip';

const R = (o: Partial<PunchRow> & { id: string }): PunchRow => ({
  item_key: 'fabrication.fitup', description: 'Gap terlalu besar', location: 'Frame 12', status: 'open', found_date: '2026-11-03', closed_date: null, note: null, seq: 1, ...o,
});
const jpg = new Uint8Array([0xff, 0xd8, 0xff, 0xd9]);
const jpg2 = new Uint8Array([0xff, 0xd8, 0x01, 0x02, 0xff, 0xd9]); // byte berbeda agar tidak digabung (dedup) oleh docx

async function build(rows: PunchRow[], photos: Record<string, DocPhoto[]> = {}, name = 'KM. Contoh') {
  const groups = groupPunchlist(rows, true);
  const blob = await punchlistDocxBlob({ projectName: name, dateIso: '2026-12-09', groups, photos });
  const files = await readZip(blob);
  const xml = textOf(files, 'word/document.xml');
  return { files, xml, text: paragraphsOf(xml) };
}
const count = (s: string, re: RegExp) => (s.match(re) ?? []).length;

describe('punchlistDocxBlob — rekap temuan ke Word', () => {
  const rows = [
    R({ id: 'a', seq: 1, description: 'Gap terlalu besar', note: 'Grinding ulang' }),
    R({ id: 'b', seq: 2, description: 'Undercut di sambungan', status: 'closed', closed_date: '2026-11-20', found_date: '2026-11-05' }),
    R({ id: 'c', seq: 3, item_key: null, description: 'Cat rusak', location: null, found_date: null }),
  ];

  it('hasilnya berkas .docx (zip) yang valid dengan bagian wajibnya', async () => {
    const { files } = await build(rows);
    for (const n of ['[Content_Types].xml', 'word/document.xml', 'docProps/core.xml']) expect(Object.keys(files)).toContain(n);
  });

  it('judul, nama proyek, tanggal, dan ringkasan hitungan', async () => {
    const { text } = await build(rows, {}, 'KM. Contoh');
    expect(text).toContain(RECAP_TITLE);
    expect(text).toContain('KM. Contoh');
    expect(text).toContain('Per 09-12-2026 · 2 terbuka · 1 ditutup');
  });

  it('tiap kelompok punya judul dengan jumlah temuannya; kelompok Umum paling akhir', async () => {
    const { text } = await build(rows);
    const heads = text.filter((t) => /\(\d+\)$/.test(t));
    expect(heads).toEqual(['Fit up (2)', 'Umum (1)']);
  });

  it('tanpa foto: lima kolom dengan judul kolom berbahasa Indonesia', async () => {
    const { xml, text } = await build(rows);
    expect(count(xml, /<w:gridCol /g) / 2).toBe(5); // dua tabel (Fit up dan Umum), masing-masing lima kolom
    for (const h of ['No.', 'Lokasi', 'Uraian temuan', 'Tanggal temuan', 'Status']) expect(text).toContain(h);
  });

  it('isi baris: kode PL, lokasi, uraian, tindak lanjut, tanggal; lokasi/tanggal kosong ditulis "-"', async () => {
    const { text } = await build(rows);
    for (const t of ['PL-001', 'PL-002', 'PL-003', 'Frame 12', 'Gap terlalu besar', 'Tindak lanjut: Grinding ulang', '03-11-2026']) expect(text).toContain(t);
    expect(text.filter((t) => t === '-').length).toBeGreaterThanOrEqual(2); // lokasi dan tanggal temuan PL-003
  });

  it('status memakai label Indonesia (Terbuka/Ditutup) beserta tanggal tutup; tidak ada Open/Closed', async () => {
    const { text } = await build(rows);
    expect(text).toContain('Terbuka');
    expect(text).toContain('Ditutup');
    expect(text).toContain('20-11-2026');
    expect(text.join('\n')).not.toMatch(/\b(Open|Closed)\b/);
  });

  it('tanpa temuan: tulisan "Tidak ada temuan." dan tidak ada tabel', async () => {
    const { text, xml } = await build([]);
    expect(text).toContain('Tidak ada temuan.');
    expect(xml).not.toContain('<w:tbl>');
    expect(text).toContain('Per 09-12-2026 · 0 terbuka');
  });

  it('halaman landscape dan nomor halaman di kaki', async () => {
    const { xml, files } = await build(rows);
    expect(xml).toContain('w:orient="landscape"');
    const footer = Object.keys(files).find((n) => /^word\/footer\d*\.xml$/.test(n));
    expect(footer).toBeTruthy();
    expect(textOf(files, footer as string)).toContain('Daftar temuan');
    expect(textOf(files, footer as string)).toContain('PAGE');
  });

  it('judul berkas (properti dokumen) memuat nama proyek', async () => {
    const { files } = await build(rows, {}, 'KM. Contoh');
    expect(textOf(files, 'docProps/core.xml')).toContain('Daftar temuan KM. Contoh');
  });

  it('karakter khusus XML (& < >) di uraian dan nama proyek tidak merusak dokumen', async () => {
    const { xml, text } = await build([R({ id: 'x', description: 'Tebal <8 mm & retak > 3 mm' })], {}, 'PT. A & B');
    expect(xml).toContain('Tebal &lt;8 mm &amp; retak &gt; 3 mm');
    expect(text).toContain('Tebal <8 mm & retak > 3 mm');
    expect(text).toContain('PT. A & B');
  });

  it('urutan dalam kelompok: Open dulu menurut nomor PL, Closed sesudahnya', async () => {
    const { text } = await build([R({ id: '1', seq: 5, status: 'closed', closed_date: '2026-11-30' }), R({ id: '2', seq: 9 }), R({ id: '3', seq: 2 })]);
    const codes = text.filter((t) => /^PL-\d{3}$/.test(t));
    expect(codes).toEqual(['PL-002', 'PL-009', 'PL-005']);
  });
});

describe('punchlistDocxBlob — dengan foto', () => {
  const rows = [R({ id: 'a', seq: 1 }), R({ id: 'b', seq: 2 })];
  const photos: Record<string, DocPhoto[]> = {
    a: [
      { id: 'p1', seq: 1, phase: 'temuan', caption: 'Kondisi awal', image: { data: jpg, width: 228, height: 171 } },
      { id: 'p2', seq: 2, phase: 'perbaikan', caption: null, image: { data: jpg2, width: 228, height: 171 } },
    ],
    b: [{ id: 'p3', seq: 3, phase: 'temuan', caption: null, image: null }],
  };

  it('tujuh kolom: dua kolom foto (kondisi temuan dan setelah perbaikan) di kanan Status', async () => {
    const { xml, text } = await build(rows, photos);
    expect(count(xml, /<w:gridCol /g)).toBe(7);
    expect(text).toContain(`Foto ${PHOTO_PHASE_LABEL.temuan.toLowerCase()}`);
    expect(text).toContain(`Foto ${PHOTO_PHASE_LABEL.perbaikan.toLowerCase()}`);
  });

  it('foto yang ada disisipkan sebagai gambar dengan ukuran bingkai seragam', async () => {
    const { files, xml } = await build(rows, photos);
    expect(Object.keys(files).filter((n) => n.startsWith('word/media/'))).toHaveLength(2);
    expect(count(xml, /<w:drawing>/g)).toBe(2);
    const cx = PHOTO_DOC_SIZE.width * 9525;
    expect(xml).toContain(`cx="${cx}"`);
  });

  it('foto yang gagal dimuat diganti keterangan, dan kode foto serta keterangan tampil', async () => {
    const { text } = await build(rows, photos);
    expect(text).toContain('(foto tidak dapat dimuat)');
    expect(text.some((t) => t.includes('Kondisi awal'))).toBe(true);
  });

  it('tanda "-" bila satu tahap tidak punya foto', async () => {
    const { text } = await build([R({ id: 'a', seq: 1 })], { a: [{ id: 'p1', seq: 1, phase: 'temuan', caption: null, image: { data: jpg, width: 228, height: 171 } }] });
    expect(text.filter((t) => t === '-').length).toBeGreaterThanOrEqual(1);
  });
});
