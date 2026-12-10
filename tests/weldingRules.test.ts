import { describe, it, expect } from 'vitest';
import {
  welderThickness, welderPipeDiameter, mandrelDiameter, welderDates, wpsTestPiece, wpsThickness, throatRangeSingle,
  heatInputLimit, isHighHeatInput, charpyReduced, testPositions, WELDING_CRITERIA, HARDNESS_MAX, ISO5817_LEVEL,
  positionRange, testPositionsFor, cruciformShear, wpsPositionRange,
  DISCARD_MM, domesticTestPiece, domesticThickness, domesticDepositMax, domesticTestPositions,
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
  it('panjang pakai = panjang b dikurangi 50 mm di tiap ujung (Fig. 12.1)', () => {
    expect(DISCARD_MM).toBe(50);
    expect(wpsTestPiece(20, 'manual')).toMatchObject({ length: 350, usable: 250 });
    expect(wpsTestPiece(30, 'auto')).toMatchObject({ length: 1000, usable: 900 });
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

describe('Kapal domestik (Pt.8 Vol.I Bab 5)', () => {
  it('sampel uji: a 150 mm; b 250 mm kecuali pipa', () => {
    expect(domesticTestPiece('plate')).toEqual({ a: 150, b: 250 });
    expect(domesticTestPiece('tjoint')).toEqual({ a: 150, b: 250 });
    expect(domesticTestPiece('pipe')).toEqual({ a: 150, b: null });
  });
  it('Tabel 5.2: rentang tebal material induk', () => {
    expect(domesticThickness(10)).toEqual({ lo: 5, hi: 20 });
    expect(domesticThickness(4)).toEqual({ lo: 3, hi: 8 });
    expect(domesticThickness(15)).toEqual({ lo: 5, hi: 30 });
    expect(domesticThickness(40)).toEqual({ lo: 5, hi: 80 });
    expect(domesticThickness(41)).toEqual({ lo: 5, hi: 200 });
    expect(domesticThickness(150)).toEqual({ lo: 5, hi: 200 });
  });
  it('Tabel 5.2: di luar tabel = null', () => {
    expect(domesticThickness(3)).toBeNull();
    expect(domesticThickness(151)).toBeNull();
    expect(domesticThickness(null)).toBeNull();
  });
  it('Tabel 5.2: deposit maksimal', () => {
    expect(domesticDepositMax(10, 6)).toBe(12);
    expect(domesticDepositMax(30, 10)).toBe(20);
    expect(domesticDepositMax(30, 20)).toBe(60);
    expect(domesticDepositMax(60, 25)).toBe(200);
    expect(domesticDepositMax(120, 25)).toBe(300);
    expect(domesticDepositMax(120, 10)).toBe(20);
    expect(domesticDepositMax(2, 1)).toBeNull();
  });
  it('titik uji NDT: A = L(B+H)/46,5, dibagi 2/3 dan 1/3', () => {
    const r = domesticTestPositions(100, 16, 8)!;
    expect(r.A).toBeCloseTo(51.6129, 3);
    expect(r.grade1).toBeCloseTo((r.A * 2) / 3, 6);
    expect(r.grade1 + r.grade2).toBeCloseTo(r.A, 6);
    expect(domesticTestPositions(100, null, 8)).toBeNull();
  });
  it('set acuan domestik memakai sumber Kapal Domestik dan rujukan halaman', () => {
    for (const s of [WELDING_CRITERIA.domWps, WELDING_CRITERIA.domInspect]) {
      expect(s.source).toBe('bkiDomestic');
      expect(CRITERIA_SOURCES[s.source]).toMatch(/Kapal Domestik/);
      for (const g of s.groups) for (const r of g.rows) expect(r.ref).toMatch(/hlm\. /);
    }
  });
});

describe('Tabel acuan las', () => {
  it('semua set seagoing memakai sumber BKI Welding', () => {
    for (const s of [WELDING_CRITERIA.welder, WELDING_CRITERIA.wps, WELDING_CRITERIA.inspect]) {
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

describe('Test piece fillet dan cruciform (12.F.4.3.1, Fig. 12.7 sampai 12.9)', () => {
  it('butt tetap default dan lebarnya 2a', () => {
    expect(wpsTestPiece(20, 'manual')).toMatchObject({ a: 150, width: 300, stem: null, fromT: true });
    expect(wpsTestPiece(20, 'manual', 'butt')).toEqual(wpsTestPiece(20, 'manual'));
  });
  it('T-joint: lebar a = 3t (min 150) untuk manual dan otomatis, tidak dikali dua', () => {
    expect(wpsTestPiece(20, 'manual', 'tjoint')).toMatchObject({ a: 150, width: 150, length: 350, stem: 150, usable: null });
    expect(wpsTestPiece(60, 'manual', 'tjoint')).toMatchObject({ a: 180, width: 180, length: 360 });
    expect(wpsTestPiece(60, 'auto', 'tjoint')).toMatchObject({ a: 180, width: 180, length: 1000 });
    expect(wpsTestPiece(null, 'auto', 'tjoint')).toBeNull();
  });
  it('cruciform: angka tetap dari gambar, tanpa t', () => {
    expect(wpsTestPiece(null, 'manual', 'cruciform')).toEqual({ a: 150, width: 300, length: 350, usable: null, stem: 100, fromT: false });
    expect(wpsTestPiece(null, 'auto', 'cruciform')).toEqual({ a: 150, width: 300, length: 1000, usable: 900, stem: 150, fromT: false });
  });
});

describe('Tabel 12.6: high heat input (catatan 2 dan 8)', () => {
  it('butt single-run pelat tanpa notasi: 0,7t sampai 1,0t', () => {
    const r = wpsThickness(20, 'single', 'butt', 'noNotation')!;
    expect(r.lo).toBeCloseTo(14);
    expect(r.hi).toBeCloseTo(20);
  });
  it('butt single-run pelat bernotasi: 0,7t sampai 1,2t', () => {
    const r = wpsThickness(20, 'single', 'butt', 'notation')!;
    expect(r.lo).toBeCloseTo(14);
    expect(r.hi).toBeCloseTo(24);
  });
  it('multi-run tidak berubah', () => {
    expect(wpsThickness(20, 'multi', 'butt', 'noNotation')).toEqual(wpsThickness(20, 'multi', 'butt'));
  });
  it('fillet single-run pelat tanpa notasi: 0,7t sampai 1,0t; bernotasi tetap seperti tabel', () => {
    const r = wpsThickness(10, 'single', 'fillet', 'noNotation')!;
    expect(r.lo).toBeCloseTo(7);
    expect(r.hi).toBeCloseTo(10);
    expect(wpsThickness(10, 'single', 'fillet', 'notation')).toEqual({ lo: 3, hi: 20 });
  });
  it('throat single-run: batas atas 1,0a atau 1,2a', () => {
    expect(throatRangeSingle(6, 'noNotation')).toEqual({ lo: 4.5, hi: 6 });
    expect(throatRangeSingle(5, 'notation')!.hi).toBeCloseTo(6);
    expect(throatRangeSingle(6)).toEqual({ lo: 4.5, hi: 9 });
  });
});

describe('Domestik Tabel 5.2 baris 3 < t ≤ 12 memakai 0,5t (minimal 3)', () => {
  it('tidak lagi menyebut 1,5t di acuan', () => {
    const text = JSON.stringify(WELDING_CRITERIA.domWps);
    expect(text).not.toContain('1,5t');
    expect(domesticThickness(10)).toEqual({ lo: 5, hi: 20 });
    expect(domesticThickness(4)).toEqual({ lo: 3, hi: 8 });
  });
});

describe('Posisi welder (Tabel 3.13 dan 3.14)', () => {
  it('butt PF (plate) mencakup PA, PB, PF', () => {
    expect(positionRange('butt', 'PF')).toEqual(['PA', 'PB', 'PF']);
  });
  it('butt PE mencakup PA sampai PE; PG hanya PG', () => {
    expect(positionRange('butt', 'PE')).toEqual(['PA', 'PB', 'PC', 'PD', 'PE']);
    expect(positionRange('butt', 'PG')).toEqual(['PG']);
  });
  it('butt pipa H-L045 dan J-L045', () => {
    expect(positionRange('butt', 'H-L045')).toEqual(['PA', 'PB', 'PC', 'PD', 'PE', 'PF', 'PH']);
    expect(positionRange('butt', 'J-L045')).toEqual(['PA', 'PB', 'PC', 'PD', 'PE', 'PG', 'PJ']);
  });
  it('fillet PB mencakup PA, PB; PJ mencakup PA, PB, PD, PE, PG', () => {
    expect(positionRange('fillet', 'PB')).toEqual(['PA', 'PB']);
    expect(positionRange('fillet', 'PJ')).toEqual(['PA', 'PB', 'PD', 'PE', 'PG']);
  });
  it('posisi uji yang tidak ada di tabel = null', () => {
    expect(positionRange('butt', 'PB')).toBeNull();
    expect(testPositionsFor('fillet')).toContain('PD');
  });
});

describe('Tarik cruciform (Tabel 12.4)', () => {
  it('F / (SB × lebar)', () => {
    const r = cruciformShear(147, 10, 35, 'normal')!;
    expect(r.strength).toBeCloseTo(420);
    expect(r).toMatchObject({ min: 350, ok: true });
    expect(cruciformShear(147, 10, 35, 'hs40')).toMatchObject({ min: 450, ok: false });
    expect(cruciformShear(null, 10, 35, 'normal')).toBeNull();
  });
});

describe('Rentang posisi WPS baja (12.F.9.6)', () => {
  it('2G (PC) + 3G naik (PF): semua posisi kecuali PG', () => {
    expect(wpsPositionRange(['PC', 'PF'])).toEqual({ covered: ['PA', 'PB', 'PC', 'PD', 'PE', 'PF'], allButPG: true });
  });
  it('PG hanya bila diuji sendiri', () => {
    expect(wpsPositionRange(['PC', 'PF', 'PG']).covered).toContain('PG');
  });
  it('satu posisi hanya posisi itu; PC juga mencakup PA', () => {
    expect(wpsPositionRange(['PF'])).toEqual({ covered: ['PF'], allButPG: false });
    expect(wpsPositionRange(['PC']).covered).toEqual(['PA', 'PC']);
    expect(wpsPositionRange([]).covered).toEqual([]);
  });
});
