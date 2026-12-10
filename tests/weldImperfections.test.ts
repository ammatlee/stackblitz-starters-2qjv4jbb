import { describe, it, expect } from 'vitest';
import { IMPERFECTIONS, findImperfection, imperfectionLimits, judge, limitText } from '../lib/weldImperfections';

const lim = (key: string, dims: Record<string, number>) => imperfectionLimits(findImperfection(key)!, dims)!;

describe('Batas cacat las ISO 5817 (Annex F)', () => {
  it('key unik dan tiap cacat punya baris tebal', () => {
    const keys = IMPERFECTIONS.map((i) => i.key);
    expect(new Set(keys).size).toBe(keys.length);
  });
  it('undercut t > 3: D 0,2t maks 1, C 0,1t maks 0,5, B 0,05t maks 0,5', () => {
    const l = lim('undercut', { t: 12 });
    expect(l.D).toEqual({ kind: 'max', value: 1 });
    expect(l.C).toEqual({ kind: 'max', value: 0.5 });
    expect(l.B.kind).toBe('max');
    expect((l.B as { value: number }).value).toBeCloseTo(0.5);
    expect((lim('undercut', { t: 6 }).B as { value: number }).value).toBeCloseTo(0.3);
  });
  it('undercut t 0,5 sampai 3: B tidak diizinkan', () => {
    expect(lim('undercut', { t: 3 }).B).toEqual({ kind: 'np' });
  });
  it('excess weld metal: 1 + 0,25b maks 10 / 0,15b maks 7 / 0,1b maks 5', () => {
    const l = lim('excessWeld', { t: 10, b: 20 });
    expect(l.D).toEqual({ kind: 'max', value: 6 });
    expect(l.C).toEqual({ kind: 'max', value: 4 });
    expect(l.B).toEqual({ kind: 'max', value: 3 });
    expect(lim('excessWeld', { t: 10, b: 60 }).B).toEqual({ kind: 'max', value: 5 });
  });
  it('sudut kaki butt: minimum 90 / 100 / 150', () => {
    const l = lim('toeButt', { t: 10 });
    expect(judge(l.C, 120)).toBe(true);
    expect(judge(l.B, 120)).toBe(false);
  });
  it('misalignment t > 3: 0,25t maks 5 / 0,15t maks 4 / 0,1t maks 3', () => {
    const l = lim('misalign', { t: 20 });
    expect(l.D).toEqual({ kind: 'max', value: 5 });
    expect(l.C).toEqual({ kind: 'max', value: 3 });
    expect(l.B).toEqual({ kind: 'max', value: 2 });
  });
  it('celah akar fillet t > 3 mengikuti ISO 5817:2014', () => {
    const l = lim('rootGap', { t: 10, a: 5 });
    expect(l.D).toEqual({ kind: 'max', value: 2.5 });
    expect(l.C).toEqual({ kind: 'max', value: 1.5 });
    expect(l.B).toEqual({ kind: 'max', value: 1 });
  });
  it('throat berlebih: D tanpa batas', () => {
    expect(lim('throatHigh', { t: 10, a: 5 }).D).toEqual({ kind: 'free' });
    expect(judge({ kind: 'free' }, 99)).toBe(true);
  });
  it('null bila t < 0,5 atau ukuran wajib kosong', () => {
    expect(imperfectionLimits(findImperfection('undercut')!, { t: 0.3 })).toBeNull();
    expect(imperfectionLimits(findImperfection('excessWeld')!, { t: 10 })).toBeNull();
  });
  it('teks batas', () => {
    expect(limitText({ kind: 'max', value: 0.5 }, 'mm')).toBe('≤ 0,5 mm');
    expect(limitText({ kind: 'min', value: 110 }, '°')).toBe('≥ 110°');
    expect(limitText({ kind: 'np' }, 'mm')).toBe('Tidak diizinkan');
  });
});
