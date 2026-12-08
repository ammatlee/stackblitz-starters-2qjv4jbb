import { describe, expect, it } from 'vitest';
import { VISIT_ABOVE_DOCX_TW, VISIT_FLAGS, VISIT_FORM_CODE, VISIT_ROW_MIN_TW, sortVisits, visitDayDate, visitPages, visitItems, visitListDocxBlob, visitListFileName, visitRowTwips, visitWrapLines } from '../lib/visitListDocx';

describe('visitListDocx', () => {
  it('hari/tanggal berformat HARI / dd.mm.yyyy', () => {
    expect(visitDayDate('2026-12-07')).toBe('SENIN / 07.12.2026');
    expect(visitDayDate('')).toBe('');
    expect(visitDayDate('kemarin')).toBe('');
  });

  it('item pemeriksaan: satu baris satu item, huruf besar, awalan "- "', () => {
    expect(visitItems(' Cek plat bottom \n\n propeller P/S ')).toEqual(['- CEK PLAT BOTTOM', '- PROPELLER P/S']);
    expect(visitItems('')).toEqual([]);
  });

  it('kunjungan diurutkan menurut tanggal lalu jam', () => {
    const r = sortVisits([
      { ds: '2026-12-05', ts: '08:00' },
      { ds: '2026-12-02', ts: '13:00' },
      { ds: '2026-12-02', ts: '08:00' },
    ]);
    expect(r.map((x) => x.ds + ' ' + x.ts)).toEqual(['2026-12-02 08:00', '2026-12-02 13:00', '2026-12-05 08:00']);
  });

  it('nama berkas aman dan kode formulir sesuai contoh', () => {
    expect(visitListFileName('KM. Dillah/Samudra VIII')).toBe('Daftar_Kunjungan_Survey_KM_Dillah_Samudra_VIII.docx');
    expect(visitListFileName('')).toBe('Daftar_Kunjungan_Survey_kapal.docx');
    expect(VISIT_FORM_CODE).toBe('FQ.088-2014/Rev.0');
    expect(VISIT_FLAGS.map((f) => f[1])).toEqual(['Hari Kerja', 'Hari Libur', 'Diluar Jam Kerja', 'Luar Dok']);
  });

  it('membuat berkas .docx (zip) tanpa logo maupun dengan logo kosong', async () => {
    const base = {
      vessel: 'KM. Contoh',
      owner: 'PT. Contoh',
      surveyor: 'Budi',
      reportNo: '',
      jenis: 'SURVEY TAHUNAN',
      flags: ['kerja'],
      visits: [{ ds: '2026-12-02', ts: '08:00', de: '2026-12-03', te: '16:00', place: 'Surabaya', act: 'Cek plat\nCek propeller' }],
    };
    for (const logo of [undefined, null, new Uint8Array(0)]) {
      const blob = await visitListDocxBlob({ ...base, logo });
      const head = new Uint8Array(await blob.arrayBuffer()).slice(0, 2);
      expect(blob.size).toBeGreaterThan(1000);
      expect(String.fromCharCode(head[0], head[1])).toBe('PK');
    }
  });
});

describe('visitDateLines', () => {
  it('satu hari: satu baris; lebih dari sehari: mulai, s/d, selesai', async () => {
    const { visitDateLines } = await import('../lib/visitListDocx');
    expect(visitDateLines({ ds: '2026-12-02', de: '2026-12-02' })).toEqual(['RABU / 02.12.2026']);
    expect(visitDateLines({ ds: '2026-12-04', de: '2026-12-05' })).toEqual(['JUMAT / 04.12.2026', 's/d', 'SABTU / 05.12.2026']);
  });
});

describe('tata letak halaman penuh', () => {
  const v = (act: string, place = 'Manggis') => ({ ds: '2026-12-02', ts: '08:00', de: '2026-12-02', te: '10:00', place, act });

  it('perkiraan baris: kata dibungkus sesuai lebar kolom, minimal satu baris', () => {
    expect(visitWrapLines('', 3648)).toBe(1);
    expect(visitWrapLines('- CEK PLAT', 3648)).toBe(1);
    expect(visitWrapLines('- GENERAL CHECK OF HULL & LOAD LINE', 3648)).toBeGreaterThan(1);
  });

  it('tinggi baris kunjungan tidak pernah di bawah minimum dan naik bila item banyak', () => {
    expect(visitRowTwips(v('Cek'), 'AS')).toBe(VISIT_ROW_MIN_TW);
    expect(visitRowTwips(v('a\nb\nc\nd\ne\nf\ng\nh'), 'AS')).toBeGreaterThan(VISIT_ROW_MIN_TW);
  });

  it('pembagian halaman: kunjungan sedikit = satu halaman, banyak = beberapa halaman dengan nomor lanjut dan tiap halaman punya baris pengisi', () => {
    const one = visitPages([v('Cek')], 'AS', VISIT_ABOVE_DOCX_TW);
    expect(one).toHaveLength(1);
    expect(one[0].fill).toBeGreaterThan(1000);

    const many = visitPages(Array.from({ length: 12 }, () => v('')), 'AS', VISIT_ABOVE_DOCX_TW);
    expect(many.length).toBeGreaterThan(1);
    expect(many.flatMap((p) => p.rows.map((r) => r.no))).toEqual(Array.from({ length: 12 }, (_, i) => i + 1));
    many.forEach((p) => expect(p.fill).toBeGreaterThanOrEqual(120));
    // satu halaman tidak pernah melebihi tinggi area isi
    expect(one[0].rows.length * (VISIT_ROW_MIN_TW + 80) + one[0].fill).toBeLessThan(9615 - VISIT_ABOVE_DOCX_TW);
  });

  it('daftar kosong tetap menghasilkan satu halaman kosong berbaris pengisi', () => {
    const p = visitPages([], 'AS', VISIT_ABOVE_DOCX_TW);
    expect(p).toHaveLength(1);
    expect(p[0].rows).toHaveLength(0);
  });
});
