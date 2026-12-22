import { describe, expect, it } from 'vitest';
import { heatInputLimit, HHI_NOT_FOR_550_PLUS, WELDING_AMENDMENT_EFFECTIVE, hardnessLimitHS, wpsBendMandrelHS, JOINT_APPROVAL, WELDING_CRITERIA } from '../lib/weldingRules';
import { PLATE_SET, a200HsFor, CEQ_TM_HIGHER, HS_MAXT_NR } from '../lib/steelPlateAcceptance';
import { resolveGrade } from '../lib/materialAcceptance';
import { FORGING_CHAIN } from '../lib/forgingChainAcceptance';
import { ACCEPTANCE, zincEquivalent } from '../lib/materialAcceptance';
import { ringExpandMin } from '../lib/pipeRules';

describe('Vol.VI 12.F.9.10: rentang heat input', () => {
  it('batas bawah 25% di bawah heat input uji', () => {
    expect(heatInputLimit(30, 'normal')!.lower).toBeCloseTo(22.5);
    expect(heatInputLimit(60, 'normal')!.lower).toBeCloseTo(45);
  });
  it('baja 890 dan 960: plus minus 10%', () => {
    const r = heatInputLimit(30, 'hs9')!;
    expect(r.limit).toBeCloseTo(33);
    expect(r.lower).toBeCloseTo(27);
    expect(r.by).toBe('ultra');
  });
  it('konstanta tanggal dan catatan HHI ada', () => {
    expect(WELDING_AMENDMENT_EFFECTIVE).toBe('2027-01-01');
    expect(HHI_NOT_FOR_550_PLUS).toContain('550');
  });
});

describe('Vol.V Sec. 4: Tabel 4.4, 4.13 (NR), 4.15', () => {
  const higher = PLATE_SET.grades.find((g) => g.id === 'KI-A32')!;
  const ceq = (ctx: Record<string, string>) => resolveGrade(higher, ctx).chemistry.find((p) => p.key === 'Ceq')!;
  it('Ceq baja TM-rolled dibatasi menurut tebal', () => {
    expect(CEQ_TM_HIGHER['32']).toEqual([0.36, 0.38]);
    expect(ceq({ t: '30', tmRolled: 'true' }).req).toEqual({ max: 0.36 });
    expect(ceq({ t: '80', tmRolled: 'true' }).req).toEqual({ max: 0.38 });
    expect(ceq({ t: '30' }).info).toBe(true);
  });
  it('A200 baja high strength dari Tabel 4.15', () => {
    expect(a200HsFor(420, 12)).toBe(13);
    expect(a200HsFor(420, 30)).toBe(16);
    expect(a200HsFor(690, 30)).toBe(12);
    expect(a200HsFor(500, 80)).toBeNull();
  });
  it('pelat NR maksimum 150 mm', () => {
    expect(HS_MAXT_NR.plate).toBe(150);
    const hs = PLATE_SET.grades.find((g) => g.family.startsWith('High strength'))!;
    const w = resolveGrade(hs, { t: '200', delivery: 'NR', product: 'plate' }).warnings ?? [];
    expect(w.some((x) => x.includes('150 mm') && x.includes('NR'))).toBe(true);
  });
});

describe('Vol.V Sec. 13: residu KI-K3', () => {
  it('KI-K3 memuat unsur residu', () => {
    const chain = FORGING_CHAIN.find((s) => s.procedureId === 'C-H08E')!;
    const k3 = chain.grades.find((g) => g.id === 'KI-K3')!;
    const keys = resolveGrade(k3, {}).chemistry.map((p) => p.key);
    for (const k of ['Nb', 'V', 'N', 'Cr', 'Cu', 'Ni', 'Mo']) expect(keys).toContain(k);
  });
});

describe('Vol.V Sec. 16: zinc equivalent propeller CU1 dan CU2', () => {
  it('rumus: 100 − 100·Cu/(100 + A)', () => {
    // CU1: Cu 58, Sn 0, Al 1, Mn 2, Fe 1, Ni 0,5 → A = 5 − 1 − 0,1 − 1,15 = 2,75
    expect(zincEquivalent(58, 0, 1, 2, 1, 0.5)).toBeCloseTo(100 - (100 * 58) / 102.75, 6);
  });
  it('CU1 dan CU2 punya parameter ZnEq maks. 45, CU3 tidak', () => {
    const grades = ACCEPTANCE.find((a) => a.procedureId === 'C-M03E')!.grades;
    const keys = (id: string) => resolveGrade(grades.find((g) => g.id === id)!, {}).chemistry.map((p) => p.key);
    expect(keys('CU1')).toContain('ZnEq');
    expect(keys('CU2')).toContain('ZnEq');
    expect(keys('CU3')).not.toContain('ZnEq');
    const p = resolveGrade(grades.find((g) => g.id === 'CU1')!, {}).chemistry.find((x) => x.key === 'ZnEq')!;
    expect(p.req).toEqual({ max: 45 });
  });
});

describe('Vol.V Sec. 5: Tabel 5.2 ring expanding', () => {
  it('baja C dan C-Mn menurut rasio ID/OD', () => {
    expect(ringExpandMin('KI-R 360', 'B', 60, 3)).toBe(8); // ID/OD 0,9
    expect(ringExpandMin('KI-R 360', 'B', 60, 6)).toBe(10); // 0,8
    expect(ringExpandMin('KI-R 360', 'B', 60, 12)).toBe(20); // 0,6
    expect(ringExpandMin('KI-R 360', 'B', 60, 25)).toBe(30); // < 0,5
  });
  it('baja paduan dan austenitik', () => {
    expect(ringExpandMin('1Cr0.5Mo', 'C', 60, 3)).toBe(6);
    expect(ringExpandMin('KI-R 3.5 Ni', 'D', 60, 15)).toBe(30);
    expect(ringExpandMin('KI 304TP', 'E', 60, 3)).toBe(30);
  });
});

describe('Vol.VI 12.F.5: baja high strength dan Q&T', () => {
  it('batas kekerasan per ReH (5.6)', () => {
    expect(hardnessLimitHS(420)).toBe(350);
    expect(hardnessLimitHS(460)).toBe(420);
    expect(hardnessLimitHS(690)).toBe(420);
    expect(hardnessLimitHS(890)).toBe(450);
    expect(hardnessLimitHS(960)).toBe(450);
    expect(hardnessLimitHS(800)).toBeNull();
  });
  it('mandrel bend prosedur (5.4)', () => {
    expect(wpsBendMandrelHS(420)).toBe(5);
    expect(wpsBendMandrelHS(500)).toBe(5);
    expect(wpsBendMandrelHS(550)).toBe(6);
    expect(wpsBendMandrelHS(690)).toBe(6);
    expect(wpsBendMandrelHS(890)).toBeNull();
  });
});

describe('Vol.VI Tabel 12.8 dan 9.4.3', () => {
  it('rentang approval jenis sambungan butt', () => {
    expect(JOINT_APPROVAL.A.steel).toEqual(['A', 'C']);
    expect(JOINT_APPROVAL.B.steel).toEqual(['A', 'B', 'C', 'D']);
    expect(JOINT_APPROVAL.C.al).toEqual(['C']);
    expect(JOINT_APPROVAL.D.steel).toEqual(['C', 'D']);
    expect(JOINT_APPROVAL.D.al).toEqual(['A', 'C', 'D']);
  });
  it('baris kriteria untuk Q&T dan jenis sambungan ada, kekerasan memuat GCHAZ', () => {
    const all = JSON.stringify(WELDING_CRITERIA);
    expect(all).toContain('Baja Q&T dengan ReH di atas 400');
    expect(all).toContain('Tabel 12.8');
    expect(all).toContain('GCHAZ');
  });
});
