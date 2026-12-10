import { describe, it, expect } from 'vitest';
import {
  welderThickness, welderPipeDiameter, mandrelDiameter, welderDates, wpsTestPiece, wpsThickness, throatRangeSingle,
  heatInputLimit, isHighHeatInput, charpyReduced, testPositions, WELDING_CRITERIA, HARDNESS_MAX, ISO5817_LEVEL,
} from '../lib/weldingRules';
import { CRITERIA_SOURCES } from '../lib/newbuildingCriteria';
import { parseD } from '../lib/classValidity/dateUtils';

describe('Welder: rentang kualifikasi (Tabel 3.10 dan 3.12)', () => {
  it('tebal di bawah 3 mm: t sampai 2t', () => {
    expect(welderThickness(2)).toEqual({ lo: 2, hi: 4 });
  });
  it('3 sampai di bawah 12 mm: 3 sampai 2t', () => {
    expect(welderThickness(3)).toEqual({ lo: 3, hi: 6 });
    expect(welderThickness(11)).toEqual({ lo: 3, hi: 22 });
  });
  it('12 mm ke atas: minimal 3 mm tanpa batas atas', () => {
    expect(welderThickness(12)).toEqual({ lo: 3, hi: null });
  });
  it('input kosong atau nol = null', () => {
    expect(welderThickness(null)).toBeNull();
    expect(welderThickness(0)).toBeNull();
  });
  it('pipa D ≤ 25: D sampai 2D; D > 25: 0,5D, minimal 25', () => {
    expect(welderPipeDiameter(20)).toEqual({ lo: 20, hi: 40 });
    expect(welderPipeDiameter(25)).toEqual({ lo: 25, hi: 50 });
    expect(welderPipeDiameter(100)).toEqual({ lo: 50, hi: null });
    expect(welderPipeDiameter(30)).toEqual({ lo: 25, hi: null });
  });
  it('mandrel: baja 4t, YP47 5t, Al 5754 3t, Al lain 6t', () => {
    expect(mandrelDiameter(10, 'steel')).toBe(40);
    expect(mandrelDiameter(10, 'yp47')).toBe(50);
    expect(mandrelDiameter(10, 'al5754')).toBe(30);
    expect(mandrelDiameter(10, 'alOther')).toBe(60);
  });
});

describe('Welder: tanggal sertifikat (Sec. 3 F)', () => {
  const issue = parseD('2026-01-15')!;
  it('tanda tangan berikutnya tiap 6 bulan sejak terbit', () => {
    const r = welderDates(issue, 1, parseD('2026-12-10')!)!;
    expect(r.nextSign.toISOString().slice(0, 10)).toBe('2027-01-15');
  });
  it('opsi 1: habis 3 tahun', () => {
    expect(welderDates(issue, 1, parseD('2026-02-01')!)!.expiry!.toISOString().slice(0, 10)).toBe('2029-01-15');
  });
  it('opsi 2: habis 2 tahun, dua las diambil pada 6 bulan terakhir', () => {
    const r = welderDates(issue, 2, parseD('2026-02-01')!)!;
    expect(r.expiry!.toISOString().slice(0, 10)).toBe('2028-01-15');
    expect(r.weldWindowFrom!.toISOString().slice(0, 10)).toBe('2027-07-15');
  });
  it('opsi 3: tanpa tanggal habis, verifikasi BKI maksimal 3 tahun', () => {
    const r = welderDates(issue, 3, parseD('2026-02-01')!)!;
    expect(r.expiry).toBeNull();
    expect(r.verifyBy!.toISOString().slice(0, 10)).toBe('2029-01-15');
  });
  it('tanpa tanggal terbit = null', () => {
    expect(welderDates(null, 1, new Date())).toBeNull();
  });
});

describe('WPS: test piece, rentang tebal, heat input (Sec. 12 F)', () => {
  it('test piece manual: a = 3t (min 150), panjang 6t (min 350)', () => {
    expect(wpsTestPiece(20, 'manual')).toMatchObject({ a: 150, width: 300, length: 350 });
    expect(wpsTestPiece(60, 'manual')).toMatchObject({ a: 180, width: 360, length: 360 });
  });
  it('test piece otomatis: a = 4t (min 200), panjang minimal 1000', () => {
    expect(wpsTestPiece(30, 'auto')).toMatchObject({ a: 200, width: 400, length: 1000 });
    expect(wpsTestPiece(60, 'auto')).toMatchObject({ a: 240, width: 480, length: 1000 });
  });
  it('Tabel 12.6 butt multi-run', () => {
    expect(wpsThickness(10, 'multi', 'butt')).toEqual({ lo: 3, hi: 20 });
    expect(wpsThickness(20, 'multi', 'butt')).toEqual({ lo: 10, hi: 40 });
    expect(wpsThickness(120, 'multi', 'butt')).toEqual({ lo: 50, hi: 240 });
  });
  it('Tabel 12.6 butt single-run', () => {
    expect(wpsThickness(10, 'single', 'butt')).toEqual({ lo: 5, hi: 13 });
    expect(wpsThickness(5, 'single', 'butt')).toEqual({ lo: 3, hi: 6.5 });
    const r = wpsThickness(20, 'single', 'butt')!;
    expect(r.lo).toBeCloseTo(10);
    expect(r.hi).toBeCloseTo(22);
    const q = wpsThickness(50, 'single', 'butt')!;
    expect(q.lo).toBeCloseTo(35);
    expect(q.hi).toBeCloseTo(55);
    expect(wpsThickness(120, 'single', 'butt')).toBeNull();
  });
  it('Tabel 12.6 fillet', () => {
    expect(wpsThickness(10, 'multi', 'fillet')).toEqual({ lo: 3, hi: 20 });
    expect(wpsThickness(30, 'multi', 'fillet')).toEqual({ lo: 5, hi: null });
  });
  it('di luar tabel (t ≤ 3) = null', () => {
    expect(wpsThickness(3, 'multi', 'butt')).toBeNull();
  });
  it('throat single-run 0,75a sampai 1,5a', () => {
    expect(throatRangeSingle(6)).toEqual({ lo: 4.5, hi: 9 });
  });
  it('heat input: 25% atau 55 kJ/cm, mana lebih kecil', () => {
    expect(heatInputLimit(30, 'normal')).toMatchObject({ limit: 37.5, by: 'pct', high: false });
    expect(heatInputLimit(45, 'normal')).toMatchObject({ limit: 55, by: 'cap' });
  });
  it('high heat input (> 50 kJ/cm): hanya 10% di atas', () => {
    expect(isHighHeatInput(60, 'normal')).toBe(true);
    expect(heatInputLimit(60, 'normal')!.limit).toBeCloseTo(66);
  });
  it('QT: batas 38,5 dan high heat input mulai 35 kJ/cm', () => {
    expect(heatInputLimit(30, 'hsQT')).toMatchObject({ limit: 37.5, by: 'pct' });
    expect(heatInputLimit(32, 'hsQT')).toMatchObject({ limit: 38.5, by: 'cap' });
    expect(isHighHeatInput(36, 'hsQT')).toBe(true);
    expect(isHighHeatInput(36, 'hs')).toBe(false);
  });
  it('Charpy specimen kecil (Tabel 12.3)', () => {
    expect(charpyReduced(47, 10)).toBe(47);
    expect(charpyReduced(47, 7.5)).toBeCloseTo(39.17, 2);
    expect(charpyReduced(47, 5)).toBeCloseTo(31.33, 2);
  });
  it('kekerasan maksimum', () => {
    expect(HARDNESS_MAX).toEqual({ standard: 350, bca: 380 });
  });
});

describe('Inspeksi: jumlah titik uji (12.I.6.3)', () => {
  const base = { L: 100, B: 16, H: 8, ship: 'dry' as const, frame: 'transverse' as const, reduce70: false };
  it('contoh hitung: kapal kargo kering L=100 B=16 H=8, gading melintang', () => {
    const r = testPositions(base)!;
    expect(r.a0).toBeCloseTo(0.68, 5);
    expect(r.AL).toBeCloseTo(100 / (16 * 0.68), 5);
    const expected = 0.8 * (100 / (16 * 0.68)) * 1.5 * ((16 / 2.5) * 1.3 + (8 / 2.5) * 0.5);
    expect(r.A).toBeCloseTo(expected, 5);
    expect(r.grade1 + r.grade2).toBeCloseTo(r.A, 5);
    expect(r.grade1).toBeCloseTo((r.A * 2) / 3, 5);
  });
  it('a0 dibatasi 1,5', () => {
    expect(testPositions({ ...base, L: 600 })!.a0).toBe(1.5);
  });
  it('kapal < 65 m: 70%', () => {
    const full = testPositions(base)!.A;
    expect(testPositions({ ...base, reduce70: true })!.A).toBeCloseTo(full * 0.7, 5);
  });
  it('input kosong = null', () => {
    expect(testPositions({ ...base, B: null })).toBeNull();
  });
  it('grade 1, 2, 3 = ISO 5817 B, C, D', () => {
    expect(ISO5817_LEVEL).toEqual({ 1: 'B', 2: 'C', 3: 'D' });
  });
});

describe('Tabel acuan las', () => {
  it('semua set memakai sumber BKI Welding', () => {
    for (const s of Object.values(WELDING_CRITERIA)) {
      expect(s.source).toBe('bkiWelding');
      expect(CRITERIA_SOURCES[s.source]).toMatch(/Rules for Welding/);
    }
  });
  it('tiap baris punya rujukan halaman dan tidak ada param ganda dalam satu grup', () => {
    for (const s of Object.values(WELDING_CRITERIA)) {
      for (const g of s.groups) {
        const seen = new Set<string>();
        for (const r of g.rows) {
          expect(r.ref).toMatch(/hlm\. /);
          expect(seen.has(r.param)).toBe(false);
          seen.add(r.param);
        }
      }
    }
  });
});
