import { describe, expect, it } from 'vitest';
import {
  checkToeAngle,
  checkReinforcement,
  checkFilletSize,
  ALIGN_CHECKS,
  BLOCK_PARAMS,
  BLOCK_TABLE,
  FAIR_BETWEEN,
  FAIR_WITH,
  bandOf,
  checkAlign,
  checkBlock,
  checkDistance,
  checkUndercut,
  isMajorRemedy,
  checkFairBetween,
  checkFairWith,
  checkGap,
  checkMember,
  checkShape,
  checkTwist,
  keelAllowance,
  keelDeflection,
  mainDimension,
} from '../lib/fabricationRules';

describe('bandOf', () => {
  it('Standard, Limit, lalu di luar; nilai negatif dihitung mutlak', () => {
    expect(bandOf(3, 4, 6)).toBe('standard');
    expect(bandOf(-4, 4, 6)).toBe('standard');
    expect(bandOf(5, 4, 6)).toBe('limit');
    expect(bandOf(6.01, 4, 6)).toBe('luar');
    expect(bandOf(null, 4, 6)).toBe('belum');
  });
  it('tanpa Standard: dalam Limit = limit; tanpa Limit: lewat Standard = luar', () => {
    expect(bandOf(2, null, 3)).toBe('limit');
    expect(bandOf(4, null, 3)).toBe('luar');
    expect(bandOf(51, 50, null)).toBe('luar');
  });
});

describe('Keel deflection (Tabel 6.8)', () => {
  it('toleransi ±50 mm per 100 m, diskalakan lurus', () => {
    expect(keelAllowance(100)).toBe(50);
    expect(keelAllowance(60)).toBeCloseTo(30, 9);
    expect(keelAllowance(150)).toBeCloseTo(75, 9);
    expect(keelAllowance(0)).toBeNull();
    expect(keelAllowance(null)).toBeNull();
  });
  it('mengambil simpangan terbesar bertanda dan memberi vonis', () => {
    const r = keelDeflection([5, -12, 20, null, 0], 100);
    expect(r.count).toBe(4);
    expect(r.maxPos).toBe(20);
    expect(r.maxNeg).toBe(-12);
    expect(r.maxAbs).toBe(20);
    expect(r.check.band).toBe('standard');
    expect(keelDeflection([-51], 100).check.band).toBe('luar');
  });
  it('tanpa bacaan atau tanpa panjang: belum diukur', () => {
    expect(keelDeflection([], 100).check.band).toBe('belum');
    expect(keelDeflection([10], null).check.band).toBe('belum');
  });
  it('baris bentuk lambung lain di Tabel 6.8', () => {
    expect(checkShape('fore', 30).band).toBe('standard');
    expect(checkShape('fore', 31).band).toBe('luar');
    expect(checkShape('aft', -20).band).toBe('standard');
    expect(checkShape('floor', 16).band).toBe('luar');
  });
});

describe('Dimensional (Tabel 6.9)', () => {
  it('toleransi ±X/1000 dengan X dalam mm: sama dengan ukuran desain dalam m', () => {
    const r = mainDimension('L', 120, 120.1); // +100 mm, toleransi ±120 mm
    expect(r.tolMm).toBe(120);
    expect(r.deviationMm).toBeCloseTo(100, 6);
    expect(r.check.band).toBe('standard');
    expect(mainDimension('L', 120, 120.13).check.band).toBe('luar');
    expect(mainDimension('B', 20, 19.98).check.band).toBe('standard');
    expect(mainDimension('D', 10, 10.011).check.band).toBe('luar');
  });
  it('di bawah batas berlaku (L 100 m, B 15 m, D 10 m): tidak berlaku', () => {
    expect(mainDimension('L', 99.9, 99.9).check.band).toBe('tidak_berlaku');
    expect(mainDimension('B', 14, 14).applicable).toBe(false);
    expect(mainDimension('D', 9.99, 10).check.band).toBe('tidak_berlaku');
    expect(mainDimension('L', 100, 100).applicable).toBe(true);
  });
  it('ukuran belum diisi: belum diukur', () => {
    expect(mainDimension('L', null, null).check.band).toBe('belum');
    expect(mainDimension('L', 120, null).check.band).toBe('belum');
  });
});

describe('Block assembly dan levelling (Tabel 6.6)', () => {
  it('twist cubic: flat ±10/±20, curved ±15/±25', () => {
    expect(checkTwist(false, 10).band).toBe('standard');
    expect(checkTwist(false, 11).band).toBe('limit');
    expect(checkTwist(false, 20).band).toBe('limit');
    expect(checkTwist(false, 21).band).toBe('luar');
    expect(checkTwist(true, 15).band).toBe('standard');
    expect(checkTwist(true, -25).band).toBe('limit');
    expect(checkTwist(true, 26).band).toBe('luar');
  });
  it('setiap Limit lebih besar dari Standard dan twist hanya ada di cubic', () => {
    for (const t of Object.keys(BLOCK_TABLE) as (keyof typeof BLOCK_TABLE)[]) {
      for (const p of BLOCK_PARAMS) {
        const l = BLOCK_TABLE[t][p.key];
        if (l) expect(l.lim).toBeGreaterThan(l.std);
      }
    }
    expect(BLOCK_TABLE.flatPlate.twist).toBeUndefined();
    expect(BLOCK_TABLE.curvedPlate.twist).toBeUndefined();
    expect(checkBlock('flatPlate', 'twist', 5).band).toBe('belum');
  });
  it('nilai curved cubic sesuai PDF (hlm. 17 dan 18)', () => {
    expect(BLOCK_TABLE.curvedCubic).toEqual({
      lb: { std: 4, lim: 8 },
      distortion: { std: 10, lim: 20 },
      squareness: { std: 10, lim: 15 },
      interior: { std: 5, lim: 10 },
      twist: { std: 15, lim: 25 },
      upperLower: { std: 7, lim: 15 },
    });
  });
});

describe('Fairness (Tabel 6.10 dan 6.11)', () => {
  it('antar frame: shell paralel 4/8, strength deck covered 7/9', () => {
    expect(checkFairBetween('shellPar', 4).band).toBe('standard');
    expect(checkFairBetween('shellPar', 8).band).toBe('limit');
    expect(checkFairBetween('shellPar', 8.5).band).toBe('luar');
    expect(checkFairBetween('strCov', 9).band).toBe('limit');
    for (const r of FAIR_BETWEEN) expect(r.lim).toBeGreaterThan(r.std);
  });
  it('dengan frame: ±k·l/1000, l minimal 3000 mm', () => {
    const r = checkFairWith('shellPar', 4000, 8);
    expect(r.std).toBe(8);
    expect(r.lim).toBe(12);
    expect(r.band).toBe('standard');
    const short = checkFairWith('shellPar', 2000, 6);
    expect(short.span).toBe(3000);
    expect(short.std).toBe(6);
    expect(checkFairWith('bulkhead', 3000, 15).band).toBe('limit');
    expect(checkFairWith('bulkhead', 3000, 16).band).toBe('luar');
    expect(checkFairWith('shellPar', null, 1).band).toBe('belum');
    expect(FAIR_WITH.length).toBe(5);
  });
});

describe('Deformasi komponen (Tabel 6.1, 6.2, 6.4)', () => {
  it('face plate: d ≤ 3 + a/100 (Standard), 5 + a/100 (Limit)', () => {
    expect(checkMember('facePlate', 200, 5).band).toBe('standard');
    expect(checkMember('facePlate', 200, 6).band).toBe('limit');
    expect(checkMember('facePlate', 200, 7.1).band).toBe('luar');
    expect(checkMember('facePlate', null, 5).band).toBe('belum');
  });
  it('diameter silinder dibatasi 5 mm (Standard) dan 7,5 mm (Limit)', () => {
    expect(checkMember('cylDiameter', 600, 3).band).toBe('standard');
    expect(checkMember('cylDiameter', 2000, 5).band).toBe('standard');
    expect(checkMember('cylDiameter', 2000, 7).band).toBe('limit');
    expect(checkMember('cylDiameter', 2000, 8).band).toBe('luar');
  });
  it('ovality hanya punya Limit 0,02 dmax', () => {
    expect(checkMember('ovality', 500, 10).band).toBe('limit');
    expect(checkMember('ovality', 500, 10.5).band).toBe('luar');
  });
  it('tripping bracket: t/2 dan t', () => {
    expect(checkMember('tripping', 10, 5).band).toBe('standard');
    expect(checkMember('tripping', 10, 10).band).toBe('limit');
    expect(checkMember('tripping', 10, 11).band).toBe('luar');
  });
});

describe('Fit-up: alignment', () => {
  const c = (o: Partial<{ strength: boolean; t: number | null; b: number | null; L: number | null }> = {}) => ({ strength: true, t: null, b: null, L: null, ...o });
  it('butt: 0,15t strength, 0,2t lainnya, maksimum 4 mm', () => {
    expect(checkAlign('butt', c({ t: 10 }), 1.5)!.band).toBe('limit');
    expect(checkAlign('butt', c({ t: 10 }), 1.6)!.band).toBe('luar');
    expect(checkAlign('butt', c({ t: 10, strength: false }), 2)!.band).toBe('limit');
    expect(checkAlign('butt', c({ t: 40, strength: false }), 4.1)!.band).toBe('luar');
    expect(checkAlign('butt', c({ t: 40 }), 4)!.band).toBe('limit');
    expect(checkAlign('butt', c({ t: 10 }), 2)!.action).toMatch(/release/i);
  });
  it('fillet: t1/3 strength, t1/2 lainnya, dan tindakan menurut Tabel 9.1', () => {
    expect(checkAlign('fillet', c({ t: 12 }), 4)!.band).toBe('limit');
    expect(checkAlign('fillet', c({ t: 12 }), 5)!.action).toMatch(/10%/);
    expect(checkAlign('fillet', c({ t: 12 }), 7)!.action).toMatch(/50a/);
    expect(checkAlign('fillet', c({ t: 12, strength: false }), 7)!.action).toMatch(/30a/);
    expect(checkAlign('fillet', c({ t: 12, strength: false }), 6)!.band).toBe('limit');
  });
  it('flange T-longitudinal: 0,04b dan 8 mm', () => {
    expect(checkAlign('tflange', c({ b: 100 }), 4)!.band).toBe('standard');
    expect(checkAlign('tflange', c({ b: 100 }), 6)!.band).toBe('bersyarat');
    expect(checkAlign('tflange', c({ b: 100 }), 6)!.action).toMatch(/3a/);
    expect(checkAlign('tflange', c({ b: 100 }), 9)!.band).toBe('luar');
    expect(checkAlign('tflange', c({ b: 100 }), 9)!.action).toMatch(/50a/);
  });
  it('tinggi T-bar: 0,15t / 0,2t dengan Limit 3 mm; tindakan build up sampai 6 mm', () => {
    expect(checkAlign('tbar', c({ t: 10 }), 1.5)!.band).toBe('standard');
    expect(checkAlign('tbar', c({ t: 10 }), 3)!.band).toBe('limit');
    expect(checkAlign('tbar', c({ t: 10 }), 4)!.action).toMatch(/build up/i);
    expect(checkAlign('tbar', c({ t: 10 }), 7)!.action).toMatch(/50a/);
    expect(checkAlign('tbar', c({ t: 10, strength: false }), 7)!.action).toMatch(/30a/);
  });
  it('tanpa ukuran dasar: belum diukur', () => {
    expect(checkAlign('butt', c(), 1)!.band).toBe('belum');
  });
});

describe('Fit-up: gap dan jarak las', () => {
  it('gap bracket: 2/3 mm dan tindakan bertahap', () => {
    expect(checkGap('bracket', 2, null).band).toBe('standard');
    expect(checkGap('bracket', 3, null).band).toBe('limit');
    expect(checkGap('bracket', 3, null).action).toBeNull();
    expect(checkGap('bracket', 4, null).action).toMatch(/kaki las/);
    expect(checkGap('bracket', 7, null).action).toMatch(/Chamfer/);
    expect(checkGap('bracket', 12, null).action).toMatch(/collar/);
  });
  it('gap butt: 3/5 mm; di atas 25 mm atau 1,5t memakai insert plate', () => {
    expect(checkGap('buttNoBack', 3, 10).band).toBe('standard');
    expect(checkGap('buttNoBack', 5, 10).band).toBe('limit');
    expect(checkGap('buttNoBack', 8, 10).action).toMatch(/backing/);
    expect(checkGap('buttNoBack', 16, 10).action).toMatch(/insert plate/);
    expect(checkGap('buttNoBack', 8, 4).action).toMatch(/Square butt/);
  });
  it('gap butt dengan backing strip: Standard 3 sampai 9, Limit 16', () => {
    expect(checkGap('buttBack', 6, 12).band).toBe('standard');
    expect(checkGap('buttBack', 2, 12).band).toBe('kelas');
    expect(checkGap('buttBack', 12, 12).band).toBe('limit');
    expect(checkGap('buttBack', 17, 12).band).toBe('remedial');
  });
  it('tee fillet: tindakan Tabel 9.6', () => {
    expect(checkGap('tee', 4, 12).action).toMatch(/Rule/);
    expect(checkGap('tee', 10, 12).action).toMatch(/Chamfer/);
    expect(checkGap('tee', 17, 12).action).toMatch(/insert plate/);
    expect(checkGap('tee', 10, 6).action).toMatch(/insert plate/); // 10 > 1,5 × 6
  });
  it('SAW: 0,8 dan 2 mm', () => {
    expect(checkGap('saw', 0.8, null).band).toBe('standard');
    expect(checkGap('saw', 2, null).band).toBe('limit');
    expect(checkGap('saw', 2.1, null).band).toBe('luar');
  });
  it('jarak minimum antar las', () => {
    expect(checkDistance('scallopStrength', 5).band).toBe('standard');
    expect(checkDistance('scallopStrength', 4).band).toBe('remedial');
    expect(checkDistance('scallopStrength', 4).action).toMatch(/gerinda/);
    expect(checkDistance('margin', 300).band).toBe('standard');
    expect(checkDistance('margin', 200).band).toBe('limit');
    expect(checkDistance('margin', 149).band).toBe('luar');
    expect(checkDistance('cutout', 30).band).toBe('standard');
    expect(checkDistance('cutout', 29).band).toBe('luar');
    expect(checkDistance('cutout', 29).limitMin).toBeNull();
    expect(checkDistance('cutout', null).band).toBe('belum');
  });
});

describe('Empat zona: Standard, Limit, remedial, perbaikan besar', () => {
  it('gap tee: lokal sampai 16 mm (atau 1,5t) = remedial, insert plate = luar (perbaikan besar)', () => {
    expect(checkGap('tee', 2, 12).band).toBe('standard');
    expect(checkGap('tee', 3, 12).band).toBe('limit');
    expect(checkGap('tee', 4, 12).band).toBe('remedial');
    expect(checkGap('tee', 16, 12).band).toBe('remedial');
    expect(checkGap('tee', 17, 12).band).toBe('luar');
    expect(checkGap('tee', 10, 6).band).toBe('luar'); // 10 > 1,5 × 6
  });
  it('gap butt tanpa backing: 5 mm Limit, sampai 1,5t (maks 25) remedial, di atasnya insert plate', () => {
    expect(checkGap('buttNoBack', 5, 20).band).toBe('limit');
    expect(checkGap('buttNoBack', 12, 20).band).toBe('remedial');
    expect(checkGap('buttNoBack', 25, 20).band).toBe('remedial');
    expect(checkGap('buttNoBack', 31, 20).band).toBe('luar');
  });
  it('alignment: throat naik 10% = remedial, release and adjust = luar', () => {
    const ctx = { strength: true, t: 12, b: null, L: null };
    expect(checkAlign('fillet', ctx, 5)!.band).toBe('remedial');
    expect(checkAlign('fillet', ctx, 7)!.band).toBe('luar');
  });
  it('undercut: Limit, lalu gerinda atau isi las sampai 1 mm, lalu isi las', () => {
    expect(checkUndercut('butt', true, 0.5).band).toBe('limit');
    expect(checkUndercut('butt', true, 0.8).band).toBe('remedial');
    expect(checkUndercut('butt', true, 1).action).toMatch(/gerinda/);
    expect(checkUndercut('butt', true, 1.2).action).toMatch(/isi las/);
    expect(checkUndercut('butt', false, 0.8).band).toBe('limit');
    expect(checkUndercut('fillet', true, 0.9).band).toBe('remedial');
    expect(checkUndercut('fillet', true, 1.5).band).toBe('remedial');
    expect(checkUndercut('fillet', true, null).band).toBe('belum');
  });
  it('perbaikan besar dikenali dari tindakannya', () => {
    expect(isMajorRemedy('Pasang insert plate, lebar minimal 300 mm.')).toBe(true);
    expect(isMajorRemedy('Lepas dan sesuaikan ulang pada jarak minimal 50a.')).toBe(true);
    expect(isMajorRemedy('Perbesar gap sekitar 50 mm dan pasang collar plate.')).toBe(true);
    expect(isMajorRemedy('Member harus disejajarkan ulang.')).toBe(true);
    expect(isMajorRemedy('Chamfer 30° sampai 45°, bangun dengan pengelasan.')).toBe(false);
    expect(isMajorRemedy(null)).toBe(false);
  });
});

describe('perbaikan logika fit-up (Des 2026)', () => {
  const c = (o: Partial<{ strength: boolean; t: number | null; b: number | null; L: number | null }>) => ({ strength: true, t: null, b: null, L: null, ...o });
  it('T-bar: tidak ada tindakan selama a ≤ 3 mm', () => {
    const r = checkAlign('tbar', c({ t: 10 }), 2.5)!;
    expect(r.band).toBe('limit');
    expect(r.action).toBeNull();
    expect(checkAlign('tbar', c({ t: 10 }), 4)!.band).toBe('remedial');
  });
  it('T-bar tebal: Standard dibatasi 3 mm dan ada peringatan', () => {
    expect(checkAlign('tbar', c({ t: 25 }), 3.5)!.band).toBe('remedial');
    expect(checkAlign('tbar', c({ t: 25 }), 3)!.std).toBe(3);
    expect(ALIGN_CHECKS.find((x) => x.key === 'tbar')!.warn!(c({ t: 25 }))).toMatch(/Limit 3 mm/);
    expect(ALIGN_CHECKS.find((x) => x.key === 'tbar')!.warn!(c({ t: 10 }))).toBeNull();
  });
  it('Flange T kecil: dalam 8 mm tetapi > 0,08b tidak lagi hijau', () => {
    const r = checkAlign('tflange', c({ b: 50 }), 5)!;
    expect(r.band).toBe('bersyarat');
    expect(r.action).toMatch(/50a/);
  });
  it('Gap beam-frame 3 sampai 5 mm: bersyarat', () => {
    expect(checkGap('beamFrame', 4, null).band).toBe('bersyarat');
    expect(checkGap('beamFrame', 3, null).band).toBe('limit');
  });
  it('Gap butt dengan backing di bawah 3 mm: keputusan Kelas', () => {
    expect(checkGap('buttBack', 2, null).band).toBe('kelas');
    expect(checkGap('buttBack', 5, null).band).toBe('standard');
  });
});


describe('gap tee tambahan dan profil las', () => {
  it('single bevel tee tanpa Limit', () => {
    expect(checkGap('sbTee', 3, null).band).toBe('standard');
    expect(checkGap('sbTee', 4, null).band).toBe('remedial');
    expect(checkGap('sbTee', 20, null).band).toBe('luar');
  });
  it('J bevel tee di bawah 2,5 mm: keputusan Kelas', () => {
    expect(checkGap('jTee', 2, null).band).toBe('kelas');
    expect(checkGap('jTee', 3, null).band).toBe('standard');
  });
  it('double bevel tee 3 sampai 5 mm: tanpa remedial, keputusan Kelas', () => {
    const r = checkGap('dbTee', 4, null);
    expect(r.band).toBe('luar');
    expect(r.action).toBeNull();
    expect(checkGap('dbTee', 8, null).band).toBe('remedial');
  });
  it('toe angle', () => {
    expect(checkToeAngle('butt', 55).band).toBe('standard');
    expect(checkToeAngle('butt', 80).band).toBe('limit');
    expect(checkToeAngle('fillet', 95).band).toBe('remedial');
    expect(checkReinforcement(7).band).toBe('luar');
  });
  it('ukuran fillet minimal 0,9 desain', () => {
    expect(checkFilletSize(6, 5.4).band).toBe('limit');
    expect(checkFilletSize(6, 5).band).toBe('remedial');
  });
});
