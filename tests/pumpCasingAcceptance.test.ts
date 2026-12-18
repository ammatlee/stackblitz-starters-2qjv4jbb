import { describe, expect, it } from 'vitest';
import { acceptanceFor, evaluate, resolveGrade } from '../lib/materialAcceptance';

const set = acceptanceFor('C-M13E')!;
const g = (id: string) => set.grades.find((x) => x.id === id)!;
const mech = (id: string, ctx: Record<string, string>) => resolveGrade(g(id), ctx).mechanical;

describe('C-M13E casing pompa', () => {
  it('menggabungkan baja cor, besi nodular, besi kelabu, dan paduan tembaga', () => {
    const fam = new Set(set.grades.map((x) => x.family));
    expect(fam.has('Besi nodular (Tabel 8.1–8.4)')).toBe(true);
    expect(fam.has('Besi kelabu (Tabel 8.5)')).toBe(true);
    expect(fam.has('Paduan tembaga cor')).toBe(true);
    expect(fam.has('Tabel 7.2: EN 10293')).toBe(true);
    expect(new Set(set.grades.map((x) => x.id)).size).toBe(set.grades.length);
  });
  it('besi nodular 400-18-LT: Tabel 8.1 untuk t ≤ 30 dan Tabel 8.2 untuk tebal lebih besar', () => {
    expect(mech('GJS-400-18-LT', { t: '20' }).map((p) => p.req.min)).toEqual([240, 400, 18, 12]);
    expect(mech('GJS-400-18-LT', { t: '50' }).map((p) => p.req.min)).toEqual([230, 380, 15, 12]);
    expect(mech('GJS-400-18-LT', { t: '100' }).map((p) => p.req.min)).toEqual([220, 360, 12, 10]);
  });
  it('grade yang disepakati dan tebal > 200 tidak punya batas angka', () => {
    expect(mech('GJS-800-2', { t: '50' })).toEqual([]);
    expect(mech('GJS-400-18', { t: '250' })).toEqual([]);
    expect(resolveGrade(g('GJS-400-18'), {}).warnings?.length).toBeGreaterThan(0);
  });
  it('besi kelabu: rentang Type II dan minimum sampel cor-on menurut tebal', () => {
    expect(mech('GJL-250', { sample: 'type2' })[0].req).toEqual({ min: 250, max: 350 });
    expect(mech('GJL-250', { sample: 'caston', t: '30' })[0].req).toEqual({ min: 210 });
    expect(mech('GJL-250', { sample: 'caston', t: '100' })[0].req).toEqual({ min: 170 });
    expect(mech('GJL-350', { sample: 'caston', t: '200' })[0].req).toEqual({ min: 220 });
  });
  it('besi kelabu: derajat kejenuhan Sc dihitung dari C, Si, P', () => {
    const r = resolveGrade(g('GJL-250'), { sample: 'type2' });
    const sc = r.chemistry.find((p) => p.key === 'Sc')!;
    expect(sc.req).toEqual({ max: 1 });
    expect(sc.derive!.fn([3.4, 2, 0.1])).toBeCloseTo(3.4 / (4.3 - 0.33 * 2.1), 6);
  });
  it('paduan tembaga cor memakai Tabel 11.11 menurut kondisi cor', () => {
    expect(mech('G-CuAl10Ni', { kondisi: '0' }).map((p) => p.req.min)).toEqual([270, 600, 13, 140]);
    expect(evaluate).toBeDefined();
  });
});
