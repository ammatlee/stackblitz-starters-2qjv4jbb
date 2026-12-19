import { describe, expect, it } from 'vitest';
import { heatInputLimit, HHI_NOT_FOR_550_PLUS, WELDING_AMENDMENT_EFFECTIVE } from '../lib/weldingRules';
import { PLATE_SET, a200HsFor, CEQ_TM_HIGHER, HS_MAXT_NR } from '../lib/steelPlateAcceptance';
import { resolveGrade } from '../lib/materialAcceptance';
import { FORGING_CHAIN } from '../lib/forgingChainAcceptance';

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
