import { describe, expect, it } from 'vitest';
import { ACCEPTANCE, acceptanceFor, checkValue, formatReq, summarize } from '../lib/materialAcceptance';
import { procedureById } from '../lib/materialProcedures';

describe('formatReq dan checkValue', () => {
  it('format rentang, minimum, maksimum', () => {
    expect(formatReq({ min: 52, max: 62 })).toBe('52 – 62');
    expect(formatReq({ max: 0.03 })).toBe('maks. 0,03');
    expect(formatReq({ min: 245 })).toBe('min. 245');
  });
  it('batas termasuk nilainya sendiri', () => {
    expect(checkValue({ min: 52, max: 62 }, 52)).toBe('lulus');
    expect(checkValue({ min: 52, max: 62 }, 62)).toBe('lulus');
    expect(checkValue({ min: 52, max: 62 }, 51.9)).toBe('tidak');
    expect(checkValue({ min: 52, max: 62 }, 62.1)).toBe('tidak');
    expect(checkValue({ min: 245 }, 245)).toBe('lulus');
    expect(checkValue({ min: 245 }, 244.9)).toBe('tidak');
    expect(checkValue({ max: 0.5 }, 0.5)).toBe('lulus');
    expect(checkValue({ max: 0.5 }, 0.51)).toBe('tidak');
  });
  it('batas bawah eksklusif (tanda >): nilai sama tidak lulus', () => {
    expect(formatReq({ min: 270, minExclusive: true })).toBe('> 270');
    expect(checkValue({ min: 270, minExclusive: true }, 270)).toBe('tidak');
    expect(checkValue({ min: 270, minExclusive: true }, 270.1)).toBe('lulus');
  });
  it('kosong atau bukan angka: kosong', () => {
    expect(checkValue({ min: 1 }, null)).toBe('kosong');
    expect(checkValue({ min: 1 }, undefined)).toBe('kosong');
    expect(checkValue({ min: 1 }, Number.NaN)).toBe('kosong');
  });
});

describe('ACCEPTANCE propeller (C-M03E)', () => {
  const set = acceptanceFor('C-M03E')!;
  const g = (id: string) => set.grades.find((x) => x.id === id)!;
  it('terkait ke prosedur yang ada', () => {
    expect(procedureById(set.procedureId)).toBeDefined();
    expect(ACCEPTANCE.map((a) => procedureById(a.procedureId)?.id)).toEqual(['C-H01E', 'C-H02E', 'C-H03E', 'C-M03E']);
  });
  it('8 jenis: CU1–CU4 dan 4 baja cor stainless', () => {
    expect(set.grades.map((x) => x.id)).toEqual(['CU1', 'CU2', 'CU3', 'CU4', '12Cr1Ni', '13Cr4Ni', '16Cr5Ni', '19Cr11Ni']);
    expect(set.grades.filter((x) => x.family === 'Paduan tembaga cor')).toHaveLength(4);
  });
  it('tiap parameter punya minimal satu batas dan min ≤ max', () => {
    for (const x of set.grades) {
      for (const p of [...x.chemistry, ...x.mechanical]) {
        expect(p.req.min !== undefined || p.req.max !== undefined, `${x.id} ${p.key}`).toBe(true);
        if (p.req.min !== undefined && p.req.max !== undefined) expect(p.req.min <= p.req.max, `${x.id} ${p.key}`).toBe(true);
      }
    }
  });
  it('nilai kunci dari Tabel 16.2 dan 17.2', () => {
    const mech = (id: string, key: string) => g(id).mechanical.find((p) => p.key === key)!.req.min;
    expect(mech('CU3', 'Rp02')).toBe(245);
    expect(mech('CU3', 'Rm')).toBe(590);
    expect(mech('CU4', 'A5')).toBe(18);
    expect(mech('13Cr4Ni', 'Rm')).toBe(750);
    expect(mech('19Cr11Ni', 'Rp02')).toBe(180);
  });
  it('nilai kunci dari Tabel 16.1 dan 17.1', () => {
    const c = (id: string, key: string) => g(id).chemistry.find((p) => p.key === key)!.req;
    expect(c('CU1', 'Cu')).toEqual({ min: 52, max: 62 });
    expect(c('CU3', 'Pb')).toEqual({ max: 0.03 });
    expect(c('CU4', 'Mn')).toEqual({ min: 8, max: 20 });
    expect(c('19Cr11Ni', 'Mo')).toEqual({ max: 4 });
    expect(c('16Cr5Ni', 'Cr')).toEqual({ min: 15, max: 17.5 });
  });
  it('KV hanya untuk martensitik dan opsional; austenitik tanpa KV', () => {
    expect(g('12Cr1Ni').mechanical.find((p) => p.key === 'KV')?.optional).toBe(true);
    expect(g('19Cr11Ni').mechanical.some((p) => p.key === 'KV')).toBe(false);
    expect(g('CU2').mechanical.some((p) => p.key === 'KV')).toBe(false);
  });
});

describe('summarize', () => {
  const cu3 = acceptanceFor('C-M03E')!.grades.find((x) => x.id === 'CU3')!;
  it('semua kosong: semua dihitung kurang', () => {
    expect(summarize(cu3.mechanical, {})).toEqual({ total: 3, lulus: 0, tidak: 0, kosong: 3, kurang: 3 });
  });
  it('campuran lulus, tidak, kosong', () => {
    expect(summarize(cu3.mechanical, { Rp02: 250, Rm: 580 })).toEqual({ total: 3, lulus: 1, tidak: 1, kosong: 1, kurang: 1 });
  });
  it('parameter opsional kosong tidak dihitung kurang', () => {
    const ss = acceptanceFor('C-M03E')!.grades.find((x) => x.id === '12Cr1Ni')!;
    const s = summarize(ss.mechanical, { Rp02: 440, Rm: 590, A: 15, Z: 30 });
    expect(s.kosong).toBe(1);
    expect(s.kurang).toBe(0);
    expect(s.lulus).toBe(4);
  });
});
