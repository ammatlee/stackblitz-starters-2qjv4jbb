import { describe, expect, it } from 'vitest';
import { acceptanceFor, evaluate, resolveGrade } from '../lib/materialAcceptance';
import { a200For } from '../lib/steelPlateAcceptance';

const set = acceptanceFor('C-H01E')!;
const grade = (id: string) => set.grades.find((g) => g.id === id)!;
const res = (id: string, ctx: Record<string, string> = {}) => resolveGrade(grade(id), { specimen: 'A5', orient: 'long', ...ctx });
const mech = (id: string, ctx: Record<string, string>, key: string) => res(id, ctx).mechanical.find((p) => p.key === key);
const chem = (id: string, ctx: Record<string, string>, key: string) => res(id, ctx).chemistry.find((p) => p.key === key);

describe('pelat baja: daftar grade (C-H01E)', () => {
  it('4 normal strength dan 12 higher strength', () => {
    expect(set.grades.filter((g) => g.family === 'Normal strength').map((g) => g.id)).toEqual(['KI-A', 'KI-B', 'KI-D', 'KI-E']);
    expect(set.grades.filter((g) => g.family === 'Higher strength')).toHaveLength(12);
    expect(set.grades.map((g) => g.id)).toContain('KI-F40');
  });
  it('tebal kosong: tanpa baris impak, ada peringatan', () => {
    const r = res('KI-D');
    expect(r.mechanical.some((p) => p.key === 'KV')).toBe(false);
    expect(r.warnings?.some((w) => w.includes('tebal pelat'))).toBe(true);
  });
  it('tebal di atas 100 mm: peringatan di luar tabel', () => {
    const r = res('KI-D', { t: '120' });
    expect(r.mechanical.some((p) => p.key === 'KV')).toBe(false);
    expect(r.warnings?.some((w) => w.includes('100 mm'))).toBe(true);
  });
});

describe('energi impak menurut tebal (Tabel 4.7 dan 4.8)', () => {
  it('KI-D: 27/20 sampai 50 mm, 34/24 sampai 70 mm, 41/27 sampai 100 mm', () => {
    expect(mech('KI-D', { t: '50' }, 'KV')?.req.min).toBe(27);
    expect(mech('KI-D', { t: '50.1' }, 'KV')?.req.min).toBe(34);
    expect(mech('KI-D', { t: '70' }, 'KV')?.req.min).toBe(34);
    expect(mech('KI-D', { t: '80' }, 'KV')?.req.min).toBe(41);
    expect(mech('KI-D', { t: '40', orient: 'trans' }, 'KV')?.req.min).toBe(20);
    expect(mech('KI-D', { t: '80', orient: 'trans' }, 'KV')?.req.min).toBe(27);
  });
  it('nilai individu terendah = 70 % dari rata-rata yang disyaratkan', () => {
    expect(mech('KI-D', { t: '40' }, 'KVi')?.req.min).toBe(18.9);
    expect(mech('KI-D', { t: '40', orient: 'trans' }, 'KVi')?.req.min).toBe(14);
  });
  it('suhu uji ada di label: KI-D −20, KI-E −40, KI-F36 −60', () => {
    expect(mech('KI-D', { t: '40' }, 'KV')?.label).toContain('−20 °C');
    expect(mech('KI-E', { t: '40' }, 'KV')?.label).toContain('−40 °C');
    expect(mech('KI-F36', { t: '40' }, 'KV')?.label).toContain('−60 °C');
  });
  it('higher strength: 32 → 31, 36 → 34, 40 → 39 untuk t ≤ 50; 40 mm 100 → 55', () => {
    expect(mech('KI-D32', { t: '30' }, 'KV')?.req.min).toBe(31);
    expect(mech('KI-D36', { t: '30' }, 'KV')?.req.min).toBe(34);
    expect(mech('KI-D40', { t: '30' }, 'KV')?.req.min).toBe(39);
    expect(mech('KI-E40', { t: '90' }, 'KV')?.req.min).toBe(55);
    expect(mech('KI-D36', { t: '60' }, 'KV')?.req.min).toBe(41);
  });
  it('KI-A: tanpa uji impak sampai 50 mm; di atasnya opsional (fine grain normalised)', () => {
    expect(mech('KI-A', { t: '40' }, 'KV')).toBeUndefined();
    expect(mech('KI-A', { t: '60' }, 'KV')?.req.min).toBe(34);
    expect(mech('KI-A', { t: '60' }, 'KV')?.optional).toBe(true);
  });
  it('KI-B tebal ≤ 25 mm: impak opsional; di atasnya wajib', () => {
    expect(mech('KI-B', { t: '20' }, 'KV')?.optional).toBe(true);
    expect(mech('KI-B', { t: '30' }, 'KV')?.optional).toBe(false);
  });
});

describe('kekuatan dan elongasi', () => {
  it('ReH, Rm, A5 normal dan higher strength', () => {
    expect(mech('KI-B', {}, 'ReH')?.req.min).toBe(235);
    expect(mech('KI-B', {}, 'Rm')?.req).toEqual({ min: 400, max: 520 });
    expect(mech('KI-A36', {}, 'ReH')?.req.min).toBe(355);
    expect(mech('KI-A36', {}, 'A5')?.req.min).toBe(21);
    expect(mech('KI-E40', {}, 'Rm')?.req).toEqual({ min: 510, max: 660 });
  });
  it('A200 menurut tebal; di luar 50 mm tidak ada', () => {
    expect(a200For('normal', 5)).toBe(14);
    expect(a200For('normal', 5.1)).toBe(16);
    expect(a200For('36', 30)).toBe(19);
    expect(a200For('40', 50)).toBe(20);
    expect(a200For('normal', 50.1)).toBeNull();
    expect(mech('KI-D', { specimen: 'A200', t: '30' }, 'A200')?.req.min).toBe(20);
    expect(mech('KI-D', { specimen: 'A200', t: '30' }, 'A5')).toBeUndefined();
    expect(mech('KI-D', { specimen: 'A200' }, 'A200')).toBeUndefined();
  });
});

describe('komposisi kimia (Tabel 4.2 dan 4.3)', () => {
  it('normal strength: C, Si, Mn per grade', () => {
    expect(chem('KI-A', {}, 'C')?.req).toEqual({ max: 0.21 });
    expect(chem('KI-E', {}, 'C')?.req).toEqual({ max: 0.18 });
    expect(chem('KI-A', {}, 'Si')?.req).toEqual({ max: 0.5 });
    expect(chem('KI-D', {}, 'Si')?.req).toEqual({ max: 0.35 });
    expect(chem('KI-D', {}, 'Mn')?.req).toEqual({ min: 0.6 });
    expect(chem('KI-E', {}, 'Mn')?.req).toEqual({ min: 0.7 });
  });
  it('KI-B: Mn min. 0,80, turun ke 0,60 bila diuji impak', () => {
    expect(chem('KI-B', {}, 'Mn')?.req).toEqual({ min: 0.8 });
    expect(chem('KI-B', { impactB: 'true' }, 'Mn')?.req).toEqual({ min: 0.6 });
  });
  it('KI-D: Al wajib hanya untuk tebal > 25 mm; KI-E selalu wajib', () => {
    expect(chem('KI-D', { t: '20' }, 'Al')?.optional).toBe(true);
    expect(chem('KI-D', { t: '30' }, 'Al')?.optional).toBe(false);
    expect(chem('KI-E', {}, 'Al')?.optional).toBeUndefined();
  });
  it('higher strength: Mn 0,70–1,60 sampai 12,5 mm, 0,90–1,60 di atasnya', () => {
    expect(chem('KI-D36', { t: '12.5' }, 'Mn')?.req).toEqual({ min: 0.7, max: 1.6 });
    expect(chem('KI-D36', { t: '13' }, 'Mn')?.req).toEqual({ min: 0.9, max: 1.6 });
    expect(chem('KI-D36', {}, 'Mn')?.req).toEqual({ min: 0.9, max: 1.6 });
  });
  it('grade F: C 0,16, P dan S 0,025, Ni 0,80, ada N; grade lain tanpa N', () => {
    expect(chem('KI-F32', {}, 'C')?.req).toEqual({ max: 0.16 });
    expect(chem('KI-F32', {}, 'P')?.req).toEqual({ max: 0.025 });
    expect(chem('KI-F40', {}, 'Ni')?.req).toEqual({ max: 0.8 });
    expect(chem('KI-F36', {}, 'N')?.req).toEqual({ max: 0.009 });
    expect(chem('KI-E36', {}, 'N')).toBeUndefined();
    expect(chem('KI-E36', {}, 'Ni')?.req).toEqual({ max: 0.4 });
  });
});

describe('parameter turunan', () => {
  it('C + Mn/6 tidak boleh melebihi 0,40 (normal strength)', () => {
    const p = res('KI-B').chemistry;
    expect(evaluate(p, { C: 0.2, Mn: 1.0 }).rows.find((r) => r.param.key === 'CMn')?.verdict).toBe('lulus');
    expect(evaluate(p, { C: 0.21, Mn: 1.2 }).rows.find((r) => r.param.key === 'CMn')?.verdict).toBe('tidak');
    expect(evaluate(p, { C: 0.2 }).rows.find((r) => r.param.key === 'CMn')?.verdict).toBe('kosong');
  });
  it('KI-A: Mn minimal 2,5 × C lewat rasio Mn/C', () => {
    const p = res('KI-A').chemistry;
    expect(evaluate(p, { C: 0.2, Mn: 0.5 }).rows.find((r) => r.param.key === 'MnC')?.verdict).toBe('lulus');
    expect(evaluate(p, { C: 0.2, Mn: 0.49 }).rows.find((r) => r.param.key === 'MnC')?.verdict).toBe('tidak');
  });
  it('Ceq dihitung tetapi tidak ikut hitungan lulus/tidak', () => {
    const p = res('KI-D36').chemistry;
    const out = evaluate(p, { C: 0.15, Mn: 1.2, Cr: 0.1, Mo: 0.05, V: 0.05, Ni: 0.2, Cu: 0.1 });
    const ceq = out.rows.find((r) => r.param.key === 'Ceq')!;
    expect(ceq.verdict).toBe('info');
    expect(Math.abs((ceq.value ?? 0) - 0.41) < 0.0001).toBe(true);
    expect(out.summary.total).toBe(p.length - 1);
  });
  it('Nb + V ≤ 0,12', () => {
    const p = res('KI-D36').chemistry;
    expect(evaluate(p, { Nb: 0.05, V: 0.08 }).rows.find((r) => r.param.key === 'NbV')?.verdict).toBe('tidak');
    expect(evaluate(p, { Nb: 0.03, V: 0.06 }).rows.find((r) => r.param.key === 'NbV')?.verdict).toBe('lulus');
  });
});
