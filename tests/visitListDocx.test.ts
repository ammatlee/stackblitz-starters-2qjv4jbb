import { describe, expect, it } from 'vitest';
import { VISIT_FLAGS, VISIT_FORM_CODE, sortVisits, visitDayDate, visitItems, visitListDocxBlob, visitListFileName } from '../lib/visitListDocx';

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
