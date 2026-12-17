import { describe, expect, it } from 'vitest';
import { acceptanceFor, checkValue, evaluate, resolveGrade } from '../lib/materialAcceptance';
import { parseReq } from '../lib/aluminiumAcceptance';

const set = acceptanceFor('C-H02E')!;
const res = (id: string, ctx: Record<string, string> = {}) => resolveGrade(set.grades.find((g) => g.id === id)!, { product: 'plate', specimen: 'A50', temper: '', ...ctx });
const mech = (id: string, ctx: Record<string, string>, key: string) => res(id, ctx).mechanical.find((p) => p.key === key);
const chem = (id: string, key: string) => res(id).chemistry.find((p) => p.key === key);

describe('parseReq', () => {
  it('≤, rentang, dan tanpa batas', () => {
    expect(parseReq('≤0.45')).toEqual({ max: 0.45 });
    expect(parseReq('0.6 – 1.2')).toEqual({ min: 0.6, max: 1.2 });
    expect(parseReq('0.4–1.0')).toEqual({ min: 0.4, max: 1 });
    expect(parseReq('–')).toBeNull();
  });
});

describe('paduan aluminium (C-H02E): daftar', () => {
  it('11 paduan: 7 seri 5xxx dan 4 seri 6xxx', () => {
    expect(set.grades).toHaveLength(11);
    expect(set.grades.filter((g) => g.family === 'Seri 5xxx (Al-Mg)')).toHaveLength(7);
    expect(set.grades.filter((g) => g.family === 'Seri 6xxx (Al-Mg-Si)')).toHaveLength(4);
  });
});

describe('Tabel 10.3: komposisi kimia', () => {
  it('AW-5083: Mg 4,0–4,90, Cr 0,05–0,25, Si maks. 0,40', () => {
    expect(chem('AW-5083', 'Mg')?.req).toEqual({ min: 4, max: 4.9 });
    expect(chem('AW-5083', 'Cr')?.req).toEqual({ min: 0.05, max: 0.25 });
    expect(chem('AW-5083', 'Si')?.req).toEqual({ max: 0.4 });
  });
  it('AW-5059: Zn 0,40–0,90 dan Zr 0,05–0,25; total unsur lain 0,10', () => {
    expect(chem('AW-5059', 'Zn')?.req).toEqual({ min: 0.4, max: 0.9 });
    expect(chem('AW-5059', 'Zr')?.req).toEqual({ min: 0.05, max: 0.25 });
    expect(chem('AW-5059', 'OtherTotal')?.req).toEqual({ max: 0.1 });
    expect(chem('AW-5083', 'OtherTotal')?.req).toEqual({ max: 0.15 });
    expect(chem('AW-6106', 'OtherTotal')?.req).toEqual({ max: 0.1 });
  });
  it('AW-6106 tanpa batas Ti; AW-5383 Zr maks. 0,20', () => {
    expect(chem('AW-6106', 'Ti')).toBeUndefined();
    expect(chem('AW-5383', 'Zr')?.req).toEqual({ max: 0.2 });
  });
  it('Mn + Cr: 0,10–0,6 untuk AW-5754; 0,12–0,5 untuk AW-6005-A', () => {
    const row = (id: string, v: Record<string, number>) => evaluate(res(id).chemistry, v).rows.find((r) => r.param.key === 'MnCr')!.verdict;
    expect(row('AW-5754', { Mn: 0.3, Cr: 0.2 })).toBe('lulus');
    expect(row('AW-5754', { Mn: 0.5, Cr: 0.2 })).toBe('tidak');
    expect(row('AW-5754', { Mn: 0.05, Cr: 0.04 })).toBe('tidak');
    expect(row('AW-6005-A', { Mn: 0.1, Cr: 0.01 })).toBe('tidak');
    expect(row('AW-6005-A', { Mn: 0.3, Cr: 0.1 })).toBe('lulus');
  });
  it('unsur lain bersifat opsional', () => {
    expect(chem('AW-5083', 'OtherSingle')?.optional).toBe(true);
    expect(chem('AW-5083', 'OtherTotal')?.optional).toBe(true);
  });
});

describe('Tabel 10.4: pelat dan strip', () => {
  it('tanpa kondisi: peringatan dengan daftar kondisi yang tersedia', () => {
    const r = res('AW-5083');
    expect(r.mechanical).toHaveLength(0);
    expect(r.warnings?.[0]).toContain('H116');
    expect(r.warnings?.[0]).toContain('H321');
  });
  it('kondisi yang tidak ada untuk alloy itu', () => {
    expect(res('AW-5083', { temper: 'H32', t: '10' }).warnings?.[0]).toContain('tidak ada untuk AW-5083');
  });
  it('tebal kosong dan tebal di luar rentang', () => {
    expect(res('AW-5083', { temper: 'H116' }).warnings?.[0]).toContain('Isi tebal');
    expect(res('AW-5059', { temper: 'H116', t: '45' }).warnings?.[0]).toContain('di luar rentang');
    expect(res('AW-5083', { temper: 'H116', t: '2.9' }).warnings?.[0]).toContain('di luar rentang');
  });
  it('AW-5083 H116: Rp0,2 215, Rm ≥ 305, A50 12 (t ≤ 12,5) lalu A5d 10 (t > 12,5)', () => {
    expect(mech('AW-5083', { temper: 'H116', t: '10' }, 'Rp02')?.req).toEqual({ min: 215 });
    expect(mech('AW-5083', { temper: 'H116', t: '10' }, 'Rm')?.req).toEqual({ min: 305 });
    expect(mech('AW-5083', { temper: 'H116', t: '12.5' }, 'A50')?.req.min).toBe(12);
    expect(mech('AW-5083', { temper: 'H116', t: '12.5' }, 'A5d')).toBeUndefined();
    expect(mech('AW-5083', { temper: 'H116', t: '12.6' }, 'A5d')?.req.min).toBe(10);
    expect(mech('AW-5083', { temper: 'H116', t: '12.6' }, 'A50')).toBeUndefined();
  });
  it('AW-5083 H321 dan O/H111/H112', () => {
    expect(mech('AW-5083', { temper: 'H321', t: '10' }, 'Rm')?.req).toEqual({ min: 305, max: 380 });
    expect(mech('AW-5083', { temper: 'H321', t: '10' }, 'A50')?.req.min).toBe(10);
    expect(mech('AW-5083', { temper: 'H321', t: '20' }, 'A5d')?.req.min).toBe(9);
    expect(mech('AW-5083', { temper: 'H111', t: '20' }, 'Rp02')?.req).toEqual({ min: 125 });
    expect(mech('AW-5083', { temper: 'O', t: '20' }, 'A5d')?.req.min).toBe(15);
    expect(mech('AW-5083', { temper: 'H112', t: '20' }, 'Rm')?.req).toEqual({ min: 275, max: 350 });
  });
  it('AW-5456 O: rentang Rp0,2 berbeda menurut tebal; A50 dan A5d dipilih lewat specimen', () => {
    expect(mech('AW-5456', { temper: 'O', t: '5' }, 'Rp02')?.req).toEqual({ min: 130, max: 205 });
    expect(mech('AW-5456', { temper: 'O', t: '5' }, 'Rm')?.req).toEqual({ min: 290, max: 365 });
    expect(mech('AW-5456', { temper: 'O', t: '20' }, 'Rp02')?.req).toEqual({ min: 125, max: 205 });
    expect(mech('AW-5456', { temper: 'O', t: '20' }, 'A50')?.req.min).toBe(16);
    expect(mech('AW-5456', { temper: 'O', t: '20', specimen: 'A5d' }, 'A5d')?.req.min).toBe(14);
    expect(mech('AW-5456', { temper: 'O', t: '20', specimen: 'A5d' }, 'A50')).toBeUndefined();
  });
  it('AW-5456 H116 per tebal; Rm dibaca minimum dengan catatan', () => {
    expect(mech('AW-5456', { temper: 'H116', t: '30' }, 'Rp02')?.req).toEqual({ min: 230 });
    expect(mech('AW-5456', { temper: 'H116', t: '35' }, 'Rp02')?.req).toEqual({ min: 215 });
    expect(mech('AW-5456', { temper: 'H116', t: '45' }, 'Rm')?.req).toEqual({ min: 285 });
    expect(mech('AW-5456', { temper: 'H116', t: '45' }, 'Rm')?.note).toContain('tanpa tanda');
  });
  it('AW-5059 H116: 270/≥370 sampai 20 mm; 260/≥360 di atasnya', () => {
    expect(mech('AW-5059', { temper: 'H116', t: '20' }, 'Rp02')?.req.min).toBe(270);
    expect(mech('AW-5059', { temper: 'H116', t: '20.1' }, 'Rp02')?.req.min).toBe(260);
    expect(mech('AW-5059', { temper: 'H321', t: '30' }, 'Rm')?.req.min).toBe(360);
  });
  it('AW-5754 O/H111/H112: A50 18 lalu A5d 17 dengan catatan "t > 2,5"; H32 A5d 10', () => {
    expect(mech('AW-5754', { temper: 'O', t: '10' }, 'A50')?.req.min).toBe(18);
    expect(mech('AW-5754', { temper: 'O', t: '20' }, 'A5d')?.req.min).toBe(17);
    expect(res('AW-5754', { temper: 'O', t: '20' }).notes?.some((n) => n.includes('t > 2,5'))).toBe(true);
    expect(mech('AW-5754', { temper: 'H32', t: '3' }, 'A5d')?.req.min).toBe(10);
    expect(res('AW-5754', { temper: 'H32', t: '45' }).warnings?.[0]).toContain('di luar rentang');
  });
  it('uji korosi NAMLT ≤ 15 mg/cm² hanya untuk seri 5xxx H116, H32, H321 (pelat)', () => {
    expect(mech('AW-5083', { temper: 'H116', t: '10' }, 'NAMLT')?.req).toEqual({ max: 15 });
    expect(mech('AW-5083', { temper: 'H116', t: '10' }, 'NAMLT')?.optional).toBe(true);
    expect(mech('AW-5754', { temper: 'H32', t: '10' }, 'NAMLT')?.req).toEqual({ max: 15 });
    expect(mech('AW-5083', { temper: 'O', t: '10' }, 'NAMLT')).toBeUndefined();
    expect(mech('AW-5083', { temper: 'H112', t: '20', product: 'extruded' }, 'NAMLT')).toBeUndefined();
  });
  it('seri 6xxx dan AW-6106 tidak punya baris pelat', () => {
    expect(res('AW-6061', { temper: 'T6', t: '10' }).warnings?.[0]).toContain('tidak memiliki baris');
    expect(res('AW-6106', { temper: 'T6', t: '10', product: 'extruded' }).warnings?.[0]).toContain('tidak memiliki baris');
  });
});

describe('Tabel 10.5: profil ekstrusi, batang, pipa', () => {
  const ex = (id: string, ctx: Record<string, string>, key: string) => mech(id, { product: 'extruded', ...ctx }, key);
  it('AW-5083: O/H111 hanya t ≤ 12,5; H112 hanya t > 12,5', () => {
    expect(ex('AW-5083', { temper: 'O', t: '10' }, 'Rp02')?.req.min).toBe(110);
    expect(ex('AW-5083', { temper: 'O', t: '10' }, 'A50')?.req.min).toBe(10);
    expect(res('AW-5083', { product: 'extruded', temper: 'O', t: '20' }).warnings?.[0]).toContain('di luar rentang');
    expect(res('AW-5083', { product: 'extruded', temper: 'H112', t: '10' }).warnings?.[0]).toContain('di luar rentang');
    expect(ex('AW-5083', { temper: 'H112', t: '20' }, 'Rp02')?.req.min).toBe(125);
    expect(ex('AW-5083', { temper: 'H112', t: '20' }, 'A')).toBeUndefined();
    expect(ex('AW-5083', { temper: 'H112', t: '20' }, 'A5d')?.req.min).toBe(12);
  });
  it('AW-5083 H112: Rm harus lebih besar dari 270 (eksklusif)', () => {
    const rm = ex('AW-5083', { temper: 'H112', t: '20' }, 'Rm')!;
    expect(rm.req).toEqual({ min: 270, minExclusive: true });
    expect(checkValue(rm.req, 270)).toBe('tidak');
    expect(checkValue(rm.req, 271)).toBe('lulus');
  });
  it('seri 6xxx T5/T6: 6005-A 215/≥260, 6061 240/≥260, 6082 260/≥310; A50 lalu A', () => {
    expect(ex('AW-6005-A', { temper: 'T6', t: '10' }, 'Rp02')?.req.min).toBe(215);
    expect(ex('AW-6005-A', { temper: 'T5', t: '10' }, 'A50')?.req.min).toBe(8);
    expect(ex('AW-6005-A', { temper: 'T5', t: '20' }, 'A5d')?.req.min).toBe(6);
    expect(ex('AW-6061', { temper: 'T6', t: '10' }, 'Rp02')?.req.min).toBe(240);
    expect(ex('AW-6061', { temper: 'T6', t: '20' }, 'A5d')?.req.min).toBe(8);
    expect(ex('AW-6082', { temper: 'T6', t: '10' }, 'Rm')?.req.min).toBe(310);
    expect(ex('AW-6082', { temper: 'T6', t: '10' }, 'A50')?.req.min).toBe(10);
  });
  it('AW-5086 dan AW-5383 ekstrusi', () => {
    expect(ex('AW-5086', { temper: 'O', t: '10' }, 'A50')?.req.min).toBe(15);
    expect(ex('AW-5086', { temper: 'H112', t: '20' }, 'A5d')?.req.min).toBe(18);
    expect(ex('AW-5383', { temper: 'H112', t: '30' }, 'Rp02')?.req.min).toBe(190);
    expect(ex('AW-5383', { temper: 'O', t: '30' }, 'A5d')?.req.min).toBe(17);
    expect(ex('AW-5059', { temper: 'H112', t: '30' }, 'Rm')?.req.min).toBe(330);
  });
  it('plat dan ekstrusi berbeda untuk alloy yang sama: AW-5086 O pelat A50 17, ekstrusi 15', () => {
    expect(mech('AW-5086', { temper: 'O', t: '10' }, 'A50')?.req.min).toBe(17);
    expect(ex('AW-5086', { temper: 'O', t: '10' }, 'A50')?.req.min).toBe(15);
  });
});
