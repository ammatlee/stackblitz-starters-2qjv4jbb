import { describe, expect, it } from 'vitest';
import { buildMemo, dateLong, MEMO0, memoSubject, resolveMemo } from '../lib/memo';
import type { MemoCtx, MemoState, ResolvedSection } from '../lib/memo';
import { readFileSync } from 'node:fs';
import { memoDocxBlob } from '../lib/memoDocx';
import { KOP_FILES } from '../lib/memoKop';
import type { KopImages } from '../lib/memoKop';
import { readZip, textOf, paragraphsOf } from './helpers/unzip';

const CTX: MemoCtx = {
  vesselName: 'Dillah Samudra VIII', vType: 'Tugboat', age: 20, rnNo: 4, renewal: true, docking: true, shaft: false, propelled: true,
  shaftSys: 'open', propConn: 'keyed', openCfg: 'five', shaftPlan: '', shaftD: [null], shaftManual: [null], rudderD: [null, null],
  notation: false, anchorO: null, chainO: null, chainLen: null,
};
const ST: MemoState = { ...MEMO0, to: 'PT. Contoh Pelayaran', date: '2026-12-09', surveyor: 'Budi Santoso', email: 'budi@contoh.id' };

const KOP = Object.fromEntries(Object.entries(KOP_FILES).map(([k, file]) => [k, readFileSync(`public/memo/${file}`)])) as KopImages;

async function make(ctx: MemoCtx, st: MemoState, secs?: ResolvedSection[]) {
  const sections = secs ?? resolveMemo(buildMemo(ctx), st);
  const blob = await memoDocxBlob(ctx, st, sections, KOP);
  const files = await readZip(blob);
  const xml = textOf(files, 'word/document.xml');
  return { files, xml, text: paragraphsOf(xml) };
}
const count = (s: string, re: RegExp) => (s.match(re) ?? []).length;

describe('memoDocxBlob — memo ke Word', () => {
  it('berkas .docx valid, dengan judul (properti dokumen) sama dengan perihal memo', async () => {
    const { files } = await make(CTX, ST);
    expect(Object.keys(files)).toContain('word/document.xml');
    expect(textOf(files, 'docProps/core.xml')).toContain(memoSubject(CTX).replace(/&/g, '&amp;'));
    expect(textOf(files, 'docProps/core.xml')).toContain('Budi Santoso'); // pembuat = surveyor
  });

  it('kepala memo: MEMORANDUM, Kepada Yth (dengan Cq.), Dari, Perihal, kalimat pengantar', async () => {
    const { text } = await make(CTX, ST);
    expect(text[0]).toBe('MEMORANDUM');
    expect(text).toContain('Kepada Yth\t: PT. Contoh Pelayaran, Cq. Owner Surveyor');
    expect(text).toContain('Dari\t: Surveyor BKI');
    expect(text.some((t) => t.startsWith('Perihal\t: Memorandum Awal ') && t.includes('DILLAH SAMUDRA VIII'))).toBe(true);
    expect(text.some((t) => t.startsWith('Dalam rangka ') && t.endsWith('item berikut agar dilaksanakan:'))).toBe(true);
  });

  it('tanda tangan: tempat, tanggal panjang Indonesia, jabatan, dan nama surveyor', async () => {
    const { text } = await make(CTX, ST);
    expect(text).toContain('Jakarta, 09 Desember 2026');
    expect(text).toContain('Budi Santoso');
    expect(dateLong('2026-12-09')).toBe('09 Desember 2026');
  });

  it('isian yang belum diisi ditulis titik-titik (……), bukan kosong atau "undefined"', async () => {
    const { text } = await make(CTX, { ...ST, to: '', date: '', surveyor: '' });
    expect(text.some((t) => t.startsWith('Kepada Yth\t: ……'))).toBe(true);
    expect(text).toContain('Jakarta, ……');
    expect(text).toContain('……'); // nama surveyor
    expect(text.join('\n')).not.toMatch(/undefined|null|NaN/);
  });

  it('penutup standar selalu ada', async () => {
    const { text } = await make(CTX, ST);
    expect(text).toContain('Note :');
    expect(text).toContain('Sertifikat sementara akan diterbitkan setelah semua dokumen pendukung lengkap.');
    expect(text).toContain('Demikian disampaikan atas perhatian dan kerjasamanya diucapkan terimakasih.');
  });

  it('seluruh butir memo hasil buildMemo tercetak (tidak ada yang hilang)', async () => {
    const secs = resolveMemo(buildMemo(CTX), ST);
    const { text } = await make(CTX, ST, secs);
    const all = text.join('\n');
    expect(secs.length).toBeGreaterThan(0);
    for (const s of secs) {
      if (s.items.length === 0) continue;
      expect(all).toContain(s.title.indexOf('Dokumen') === 0 ? s.title + ' :' : s.title);
      for (const it of s.items) expect(all).toContain(it.text);
    }
  });

  it('bagian tanpa butir dilewati (judulnya tidak dicetak)', async () => {
    const { text } = await make(CTX, ST, [{ title: 'Bagian Kosong', items: [] }, { title: 'Bagian Isi', items: [{ text: 'Satu butir', sub: [] }] }]);
    expect(text).not.toContain('Bagian Kosong');
    expect(text).toContain('Bagian Isi');
  });

  it('judul bagian "Dokumen ..." diberi titik dua dan tidak ditebalkan; bagian lain ditebalkan', async () => {
    const { xml } = await make(CTX, ST, [{ title: 'Dokumen yang disiapkan', items: [{ text: 'a', sub: [] }] }, { title: 'Pekerjaan', items: [{ text: 'b', sub: [] }] }]);
    expect(xml).toContain('Dokumen yang disiapkan :');
    const run = (s: string) => new RegExp('<w:r>(?:(?!</w:r>)[\\s\\S])*' + s + '(?:(?!</w:r>)[\\s\\S])*</w:r>').exec(xml)?.[0] ?? '';
    expect(run('Pekerjaan')).toContain('<w:b/>');
    expect(run('Dokumen yang disiapkan :')).not.toContain('<w:b/>');
  });

  it('butir bernomor 1., 2., dan anak butir a., b. (daftar bertingkat)', async () => {
    const { files, xml } = await make(CTX, ST, [{ title: 'Pekerjaan', items: [{ text: 'Utama satu', sub: ['anak a;', 'anak b.'] }, { text: 'Utama dua', sub: [] }] }]);
    const numbering = textOf(files, 'word/numbering.xml');
    expect(numbering).toContain('w:val="decimal"');
    expect(numbering).toContain('w:val="lowerLetter"');
    expect(count(xml, /<w:numPr>/g)).toBe(4); // 2 butir utama + 2 anak butir
  });

  it('kalimat "Perusahaan pelaksana pengukuran ketebalan..." menempel ke butir sebelumnya, tanpa nomor sendiri', async () => {
    const extra = 'Perusahaan pelaksana pengukuran ketebalan harus diakui BKI.';
    const { text, xml } = await make(CTX, ST, [{ title: 'Pekerjaan', items: [{ text: 'Ukur ketebalan plat', sub: [] }, { text: extra, sub: [] }] }]);
    expect(text).toContain(extra);
    expect(count(xml, /<w:numPr>/g)).toBe(1);
  });

  it('istilah asing dimiringkan dan 0,5L ditebalkan, seperti memo contoh', async () => {
    const { xml } = await make(CTX, ST, [{ title: 'Pekerjaan', items: [{ text: 'Lakukan sea trial dan cek chain locker pada 0,5L', sub: [] }] }]);
    const run = (t: string) => new RegExp('<w:r>(?:(?!</w:r>)[\\s\\S])*>' + t + '<(?:(?!</w:r>)[\\s\\S])*</w:r>').exec(xml)?.[0] ?? '';
    expect(run('sea trial')).toContain('<w:i/>');
    expect(run('chain locker')).toContain('<w:i/>');
    expect(run('0,5L')).toContain('<w:b/>');
    expect(run(' dan cek ')).not.toContain('<w:i/>');
  });

  it('karakter khusus XML di butir tidak merusak dokumen', async () => {
    const { text, xml } = await make(CTX, ST, [{ title: 'Pekerjaan', items: [{ text: 'Plat < 8 mm & tebal > 3 mm', sub: [] }] }]);
    expect(xml).toContain('Plat &lt; 8 mm &amp; tebal &gt; 3 mm');
    expect(text).toContain('Plat < 8 mm & tebal > 3 mm');
  });

  it('ukuran kertas A4 dengan margin yang ditetapkan', async () => {
    const { xml } = await make(CTX, ST);
    expect(xml).toContain('w:w="11907"');
    expect(xml).toContain('w:h="16839"');
  });

  it('memakai kop BKI: latar di belakang teks pada header, alamat pada footer', async () => {
    const { files } = await make(CTX, ST);
    const part = (re: RegExp) => Object.keys(files).filter((k) => re.test(k)).map((k) => textOf(files, k)).join('');
    expect(part(/word\/header\d*\.xml$/)).toContain('behindDoc="1"');
    expect(part(/word\/footer\d*\.xml$/)).toContain('PT. Biro Klasifikasi Indonesia (Persero)');
  });
});
