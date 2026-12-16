import { describe, expect, it } from 'vitest';
import { acceptanceFor, evaluate, resolveGrade } from '../lib/materialAcceptance';

const set = acceptanceFor('C-H03E')!;
const res = (id: string, ctx: Record<string, string> = {}) => resolveGrade(set.grades.find((g) => g.id === id)!, { application: 'nonwelded', ...ctx });
const mech = (id: string, ctx: Record<string, string>, key: string) => res(id, ctx).mechanical.find((p) => p.key === key);
const chem = (id: string, ctx: Record<string, string>, key: string) => res(id, ctx).chemistry.find((p) => p.key === key);

describe('baja cor (C-H03E): daftar grade', () => {
  it('6 C/C-Mn + 4 paduan (Tabel 7.4) + 4 (Tabel 7.2) + 3 (Tabel 7.3)', () => {
    expect(set.grades).toHaveLength(17);
    expect(set.grades.filter((g) => g.family === 'Tabel 7.4: C dan C-Mn')).toHaveLength(6);
    expect(set.grades.filter((g) => g.family === 'Tabel 7.4: baja paduan')).toHaveLength(4);
    expect(set.grades.filter((g) => g.family === 'Tabel 7.2: EN 10293')).toHaveLength(4);
    expect(set.grades.filter((g) => g.family === 'Tabel 7.3: EN 10213')).toHaveLength(3);
  });
  it('isian jenis konstruksi tidak tampil untuk Tabel 7.3; tebal tidak tampil untuk Tabel 7.4', () => {
    const app = set.inputs!.find((i) => i.key === 'application')!;
    const t = set.inputs!.find((i) => i.key === 't')!;
    expect(app.forFamilies).not.toContain('Tabel 7.3: EN 10213');
    expect(t.forFamilies).not.toContain('Tabel 7.4: C dan C-Mn');
    expect(t.forFamilies).toContain('Tabel 7.3: EN 10213');
  });
});

describe('Tabel 7.4: sifat mekanik', () => {
  it('C-Mn 480: ReH 240, Rm 480–630, A5 20, Z 27, KV 27', () => {
    expect(mech('CMn-480', {}, 'ReH')?.req.min).toBe(240);
    expect(mech('CMn-480', {}, 'Rm')?.req).toEqual({ min: 480, max: 630 });
    expect(mech('CMn-480', {}, 'A5')?.req.min).toBe(20);
    expect(mech('CMn-480', {}, 'Z')?.req.min).toBe(27);
    expect(mech('CMn-480', {}, 'KV')?.req.min).toBe(27);
  });
  it('suhu impak: ambien untuk tanpa las, 0 °C untuk las', () => {
    expect(mech('CMn-400', {}, 'KV')?.label).toContain('ambien');
    expect(mech('CMn-400', { application: 'welded' }, 'KV')?.label).toContain('0 °C');
  });
  it('paduan 550: yield dan A5, Z berbeda untuk coran las', () => {
    expect(mech('Alloy-550', {}, 'ReH')?.req.min).toBe(340);
    expect(mech('Alloy-550', {}, 'A5')?.req.min).toBe(16);
    expect(mech('Alloy-550', {}, 'Z')?.req.min).toBe(35);
    expect(mech('Alloy-550', { application: 'welded' }, 'ReH')?.req.min).toBe(355);
    expect(mech('Alloy-550', { application: 'welded' }, 'A5')?.req.min).toBe(18);
    expect(mech('Alloy-550', { application: 'welded' }, 'Z')?.req.min).toBe(30);
    expect(mech('Alloy-650', {}, 'Z')?.req.min).toBe(32);
    expect(mech('Alloy-650', { application: 'welded' }, 'Z')?.req.min).toBe(30);
  });
});

describe('Tabel 7.1: komposisi kimia', () => {
  it('C-Mn: C 0,40 tanpa las, 0,23 las; Si, Mn, S, P', () => {
    expect(chem('CMn-400', {}, 'C')?.req).toEqual({ max: 0.4 });
    expect(chem('CMn-400', { application: 'welded' }, 'C')?.req).toEqual({ max: 0.23 });
    expect(chem('CMn-400', {}, 'Si')?.req).toEqual({ max: 0.6 });
    expect(chem('CMn-400', {}, 'Mn')?.req).toEqual({ min: 0.5, max: 1.6 });
    expect(chem('CMn-400', {}, 'S')?.req).toEqual({ max: 0.035 });
    expect(chem('CMn-400', {}, 'Cr')?.req).toEqual({ max: 0.3 });
    expect(chem('CMn-400', {}, 'Ni')?.req).toEqual({ max: 0.4 });
    expect(chem('CMn-400', {}, 'Mo')?.req).toEqual({ max: 0.15 });
  });
  it('total residu ≤ 0,8 dihitung dari Cu + Cr + Ni + Mo', () => {
    const p = res('CMn-400').chemistry;
    const row = (v: Record<string, number>) => evaluate(p, v).rows.find((r) => r.param.key === 'Res')!;
    expect(row({ Cu: 0.3, Cr: 0.3, Ni: 0.4, Mo: 0.15 }).verdict).toBe('tidak');
    expect(row({ Cu: 0.2, Cr: 0.2, Ni: 0.2, Mo: 0.1 }).verdict).toBe('lulus');
  });
  it('baja paduan tanpa las: C 0,45, S 0,03; cukup satu unsur paduan memenuhi minimum', () => {
    expect(chem('Alloy-600', {}, 'C')?.req).toEqual({ max: 0.45 });
    expect(chem('Alloy-600', {}, 'S')?.req).toEqual({ max: 0.03 });
    const p = res('Alloy-600').chemistry;
    const ok = (v: Record<string, number>) => evaluate(p, v).rows.find((r) => r.param.key === 'AlloyOk')!;
    expect(ok({ Cu: 0.31, Cr: 0, Ni: 0, Mo: 0 }).verdict).toBe('lulus');
    expect(ok({ Cu: 0, Cr: 0.4, Ni: 0, Mo: 0 }).verdict).toBe('lulus');
    expect(ok({ Cu: 0.1, Cr: 0.1, Ni: 0.1, Mo: 0.1 }).verdict).toBe('tidak');
    expect(ok({ Cu: 0.3 }).verdict).toBe('kosong');
  });
  it('baja paduan las: angka kimia disepakati dengan BKI, sifat mekanik tetap tampil', () => {
    const r = res('Alloy-600', { application: 'welded' });
    expect(r.chemistry).toHaveLength(0);
    expect(r.warnings?.some((w) => w.includes('disepakati dengan BKI'))).toBe(true);
    expect(r.mechanical.length > 0).toBe(true);
  });
  it('coran las C-Mn: ada Ceq (info), tidak ikut hitungan lulus/tidak', () => {
    const p = res('CMn-400', { application: 'welded' }).chemistry;
    const out = evaluate(p, { C: 0.2, Mn: 1.2, Cr: 0.1, Mo: 0.05, V: 0.02, Ni: 0.2, Cu: 0.1 });
    const ceq = out.rows.find((r) => r.param.key === 'Ceq')!;
    expect(ceq.verdict).toBe('info');
    expect(Math.abs((ceq.value ?? 0) - (0.2 + 0.2 + 0.034 + 0.02)) < 0.0001).toBe(true);
  });
});

describe('Tabel 7.2 (EN 10293)', () => {
  it('nilai dasar per grade', () => {
    expect(mech('GS-200 (N)', { t: '20' }, 'ReH')?.req.min).toBe(200);
    expect(mech('GS-240 (N)', { t: '20' }, 'Rm')?.req.min).toBe(450);
    expect(mech('G28Mn6 (QT)', { t: '20' }, 'Z')?.req.min).toBe(21);
  });
  it('impak menurut tebal sampel: G28Mn6 N 27 (≤30) atau 22 (>30); QT 27 atau 20; GS-200 selalu 35', () => {
    expect(mech('G28Mn6 (N)', { t: '30' }, 'KV')?.req.min).toBe(27);
    expect(mech('G28Mn6 (N)', { t: '31' }, 'KV')?.req.min).toBe(22);
    expect(mech('G28Mn6 (QT)', { t: '31' }, 'KV')?.req.min).toBe(20);
    expect(mech('GS-200 (N)', { t: '10' }, 'KV')?.req.min).toBe(35);
    expect(mech('GS-200 (N)', { t: '80' }, 'KV')?.req.min).toBe(35);
  });
  it('tebal kosong: tanpa KV dengan peringatan; coran las diarahkan ke Tabel 7.3', () => {
    const r = res('G28Mn6 (N)');
    expect(r.mechanical.some((p) => p.key === 'KV')).toBe(false);
    expect(r.warnings?.some((w) => w.includes('tebal sampel'))).toBe(true);
    expect(res('G28Mn6 (N)', { application: 'welded', t: '20' }).warnings?.some((w) => w.includes('Tabel 7.3'))).toBe(true);
  });
});

describe('Tabel 7.3 (EN 10213)', () => {
  it('GS-20Mn5 (N) t=40: ReH 300 wajib, Rm 500–650, A5 22, KV 55, KV individu 38,5', () => {
    expect(mech('GS-20Mn5 (N)', { t: '40' }, 'ReH')?.req.min).toBe(300);
    expect(mech('GS-20Mn5 (N)', { t: '40' }, 'ReH')?.optional).toBeUndefined();
    expect(mech('GS-20Mn5 (N)', { t: '40' }, 'Rm')?.req).toEqual({ min: 500, max: 650 });
    expect(mech('GS-20Mn5 (N)', { t: '40' }, 'A5')?.req.min).toBe(22);
    expect(mech('GS-20Mn5 (N)', { t: '40' }, 'KV')?.req.min).toBe(55);
    expect(mech('GS-20Mn5 (N)', { t: '40' }, 'KVi')?.req.min).toBe(38.5);
  });
  it('tebal > 100 mm: ReH hanya perkiraan (opsional); KV turun', () => {
    expect(mech('GS-20Mn5 (N)', { t: '120' }, 'ReH')?.optional).toBe(true);
    expect(mech('GS-20Mn5 (N)', { t: '120' }, 'KV')?.req.min).toBe(35);
    expect(mech('GS-20Mn5 (N)', { t: '200' }, 'KV')?.req.min).toBe(27);
    expect(mech('GS-20Mn5 (Q+T)', { t: '60' }, 'KV')?.req.min).toBe(50);
    expect(mech('GS-20Mn5 (Q+T)', { t: '60' }, 'KVi')?.req.min).toBe(35);
    expect(mech('GS-20Mn5 (Q+T)', { t: '30' }, 'A5')?.req.min).toBe(24);
  });
  it('GS-16Mn5: sampai 100 mm; di atasnya di luar tabel', () => {
    expect(mech('GS-16Mn5 (N)', { t: '100' }, 'KV')?.req.min).toBe(45);
    const r = res('GS-16Mn5 (N)', { t: '120' });
    expect(r.mechanical).toHaveLength(0);
    expect(r.warnings?.some((w) => w.includes('di luar cakupan'))).toBe(true);
  });
  it('tebal kosong: tanpa baris, ada peringatan; suhu transisi di catatan', () => {
    expect(res('GS-20Mn5 (N)').mechanical).toHaveLength(0);
    expect(res('GS-20Mn5 (N)').warnings?.some((w) => w.includes('tebal dinding'))).toBe(true);
    expect(res('GS-20Mn5 (N)', { t: '40' }).notes?.some((n) => n.includes('−20 °C'))).toBe(true);
  });
});
