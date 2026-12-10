import { describe, it, expect } from 'vitest';
import { clearanceCheck, linerWearCheck, wearDownFinal, dminCheck, rudderCheck, anchorCheck, chainCheck, limitVerdict, hoistingSpeed, rpmRefs, manualSteeringCheck, turningHeelVerdict, inclineGM, lightshipCalc } from '../lib/rumus';
import { DMIN0 } from '../lib/classValidity/surveyRules';
import { seaItems, evalMeasure } from '../lib/newbuildingSeaTrial';
import { materialTipe } from '../lib/materialRules';
import { partCMinHead, governingHead, governingHeadA } from '../lib/newbuildingCriteria';

describe('clearanceCheck — clearance poros mandiri', () => {
  it('open, maksimum, D=100: batas atas 3,5 → 3,5 COMPLIANT, 3,6 NON-COMPLIANT', () => {
    expect(clearanceCheck('open', 'max', 100, null, 3.5, null).v).toBe('COMPLIANT');
    expect(clearanceCheck('open', 'max', 100, null, 3.6, null).v).toBe('NON-COMPLIANT');
  });
  it('oil, baru, D=100: 0,4 – 0,6', () => {
    const c = clearanceCheck('oil', 'new', 100, null, 0.39, null);
    expect(c.lo).toBeCloseTo(0.4, 6);
    expect(c.hi).toBeCloseTo(0.6, 6);
    expect(c.v).toBe('NON-COMPLIANT');
  });
  it('diameter liner didahulukan dari diameter poros', () => {
    expect(clearanceCheck('oil', 'new', 100, 200, 0.65, null).v).toBe('COMPLIANT');
  });
  it('batas manual menggantikan batas atas Rules; fresh water hanya dinilai dengan batas manual', () => {
    expect(clearanceCheck('oil', 'new', 100, null, 0.9, 1.0).v).toBe('COMPLIANT');
    expect(clearanceCheck('fw', 'max', 100, null, 0.9, null).v).toBe('');
    expect(clearanceCheck('fw', 'max', 100, null, 0.9, 1.0).v).toBe('COMPLIANT');
  });
  it('angka belum lengkap → belum dinilai', () => {
    expect(clearanceCheck('open', 'max', null, null, 1, null).v).toBe('');
    expect(clearanceCheck('open', 'max', 100, null, null, null).v).toBe('');
  });
});

describe('linerWearCheck — aus liner sistem oil', () => {
  it('liner 20 mm: bearing maks. 5 mm, packing maks. 10 mm', () => {
    const r = linerWearCheck('oil', 20, 5, 10.1);
    expect(r.maxB).toBeCloseTo(5, 9);
    expect(r.maxP).toBeCloseTo(10, 9);
    expect(r.vb).toBe('COMPLIANT');
    expect(r.vp).toBe('NON-COMPLIANT');
    expect(r.pctB).toBeCloseTo(25, 9);
  });
  it('bukan sistem oil → tidak dinilai', () => {
    expect(linerWearCheck('open', 20, 9, 9).vb).toBe('');
  });
});

describe('wearDownFinal', () => {
  it('0,5 + (0,3 − 0,2) = 0,6', () => expect(wearDownFinal(0.5, 0.2, 0.3)).toBeCloseTo(0.6, 9));
  it('ada angka kosong → null', () => expect(wearDownFinal(0.5, null, 0.3)).toBeNull());
});

describe('dminCheck — diameter minimum', () => {
  it('propeller k=1,22, P=1000, n=300 → 164,6 mm; da 170 COMPLIANT, da 160 NON-COMPLIANT', () => {
    expect(dminCheck({ ...DMIN0 }, 170, 1000, 300, null).dmin).toBeCloseTo(164.605, 2);
    expect(dminCheck({ ...DMIN0 }, 170, 1000, 300, null).v).toBe('COMPLIANT');
    expect(dminCheck({ ...DMIN0 }, 160, 1000, 300, null).v).toBe('NON-COMPLIANT');
  });
  it('da kosong → diameter minimum tetap dihitung, tanpa vonis', () => {
    const r = dminCheck({ ...DMIN0 }, null, 1000, 300, null);
    expect(r.dmin).toBeCloseTo(164.605, 2);
    expect(r.v).toBe('');
  });
});

describe('rudderCheck', () => {
  it('neck d=100 → maks. 3 mm', () => {
    expect(rudderCheck('Neck Bearing', 100, 3).mx).toBeCloseTo(3, 9);
    expect(rudderCheck('Neck Bearing', 100, 3).v).toBe('COMPLIANT');
    expect(rudderCheck('Neck Bearing', 100, 3.1).v).toBe('NON-COMPLIANT');
  });
  it('pintle d=80 → maks. 5 mm; d<50 → 3 mm', () => {
    expect(rudderCheck('Pintle Bearing', 80, 5).v).toBe('COMPLIANT');
    expect(rudderCheck('Pintle Bearing', 40, 3.5).v).toBe('NON-COMPLIANT');
  });
});

describe('anchorCheck dan chainCheck', () => {
  it('jangkar 1000 kg → minimum 900 kg', () => {
    expect(anchorCheck(1000, 900).v).toBe('COMPLIANT');
    expect(anchorCheck(1000, 899).v).toBe('NON-COMPLIANT');
    expect(anchorCheck(1000, null).v).toBe('');
  });
  it('rantai Ø50 → minimum 44 mm; panjang 100 m → 4 segel = 110 m', () => {
    const c = chainCheck(50, 44, 100);
    expect(c.min).toBeCloseTo(44, 9);
    expect(c.v).toBe('COMPLIANT');
    expect(c.segels).toBe(4);
    expect(c.lenFinal).toBeCloseTo(110, 9);
    expect(chainCheck(50, 43.9, null).v).toBe('NON-COMPLIANT');
  });
});

describe('sea trial: pembanding angka dan rumus bantu', () => {
  it('limitVerdict', () => {
    expect(limitVerdict(9, '>=', 9)).toBe('ok');
    expect(limitVerdict(8.9, '>=', 9)).toBe('luar');
    expect(limitVerdict(28, '<=', 28)).toBe('ok');
    expect(limitVerdict(null, '<=', 28)).toBeNull();
    expect(limitVerdict(5, undefined, undefined)).toBeNull();
  });
  it('hoisting speed: 55 m dalam 300 detik = 11 m/min', () => {
    expect(hoistingSpeed(300)).toBeCloseTo(11, 9);
    expect(hoistingSpeed(0)).toBeNull();
  });
  it('rpm acuan dari n0=100: 103,2 dan 70', () => {
    const r = rpmRefs(100)!;
    expect(r.overspeed).toBeCloseTo(103.2, 9);
    expect(r.astern).toBeCloseTo(70, 9);
    expect(rpmRefs(null)).toBeNull();
  });
  it('setiap item ber-acuan di daftar Bangunan Baru: limitVerdict sama dengan evalMeasure', () => {
    const items = seaItems('NB').filter((it) => it.measure && it.measure.limit !== undefined);
    expect(items.length).toBeGreaterThan(0);
    for (const it of items) {
      const m = it.measure!;
      for (const v of [m.limit! - 1, m.limit!, m.limit! + 1]) expect(limitVerdict(v, m.op, m.limit)).toBe(evalMeasure(it, v));
    }
  });
});

describe('rumus Bangunan Baru yang dipakai halaman', () => {
  it('tinggi uji Part C: D=5 → 2,26 m; D=10 → dibatasi 2,4 m', () => {
    expect(partCMinHead(5)).toBeCloseTo(2.26, 9);
    expect(partCMinHead(10)).toBeCloseTo(2.4, 9);
  });
  it('top of overflow lebih tinggi menentukan', () => {
    expect(governingHead(5, 3).by).toBe('overflow');
    expect(governingHeadA(2).head).toBeCloseTo(2.4, 9);
  });
  it('tipe material: L(20) → D; tanpa penggerak → C; internasional GT 500 → A', () => {
    expect(materialTipe({ notasiL20: true, propelled: true, international: true, gt: 1000 })).toBe('D');
    expect(materialTipe({ notasiL20: false, propelled: false, international: true, gt: 1000 })).toBe('C');
    expect(materialTipe({ notasiL20: false, propelled: true, international: true, gt: 500 })).toBe('A');
    expect(materialTipe({ notasiL20: false, propelled: true, international: true, gt: null })).toBeNull();
  });
});

describe('sea trial domestik: kemudi manual dan oleng cikar', () => {
  it('kemudi manual: stock ≤ 120, ≤ 40 putaran, ≤ 28 detik', () => {
    expect(manualSteeringCheck(100, 38, 27).verdict).toBe('ok');
    expect(manualSteeringCheck(100, 42, 27).verdict).toBe('luar');
    expect(manualSteeringCheck(100, 38, 30).verdict).toBe('luar');
    expect(manualSteeringCheck(130, 30, 20)).toMatchObject({ applies: false, verdict: 'luar' });
    expect(manualSteeringCheck(100, null, 20).verdict).toBeNull();
  });
  it('oleng cikar maks. 12°', () => {
    expect(turningHeelVerdict(12)).toBe('ok');
    expect(turningHeelVerdict(12.5)).toBe('luar');
    expect(turningHeelVerdict(null)).toBeNull();
  });
});

describe('inclining test (BKI R-31)', () => {
  it('GM: Δ=1000 t, w=2 t, d=10 m, pendulum 5 m, defleksi 20 cm → tan=0,04; GM=0,5 m', () => {
    const r = inclineGM({ pendulumM: 5, deflectCm: 20, weightT: 2, shiftM: 10, dispT: 1000 })!;
    expect(r.tan).toBeCloseTo(0.04, 9);
    expect(r.gmFluid).toBeCloseTo(0.5, 9);
    expect(r.heelDeg).toBeCloseTo(2.291, 2);
    expect(r.gm).toBe('ok');
    expect(r.deflect).toBe('ok');
    expect(r.heel).toBe('ok');
  });
  it('koreksi free surface menaikkan GM; KG = KM − GM padat', () => {
    const r = inclineGM({ pendulumM: 5, deflectCm: 20, weightT: 2, shiftM: 10, dispT: 1000, fscM: 0.1, km: 6 })!;
    expect(r.gmSolid).toBeCloseTo(0.6, 9);
    expect(r.kg).toBeCloseTo(5.4, 9);
  });
  it('di luar batas: GM < 0,20, defleksi < 15 cm, heel di luar 1° sampai 4°; isian kurang → null', () => {
    const r = inclineGM({ pendulumM: 5, deflectCm: 10, weightT: 0.3, shiftM: 10, dispT: 1000 })!; // GM = 3 / (1000 × 0,02) = 0,15 m
    expect(r.gm).toBe('luar');
    expect(r.deflect).toBe('luar');
    expect(inclineGM({ pendulumM: 5, deflectCm: 50, weightT: 2, shiftM: 10, dispT: 1000 })!.heel).toBe('luar'); // ±5,7°
    expect(inclineGM({ pendulumM: null, deflectCm: 20, weightT: 2, shiftM: 10, dispT: 1000 })).toBeNull();
  });
  it('lightship: keluarkan 10 t di KG 8 dan tambah 5 t di KG 4 dari Δ=1000, KG=6', () => {
    const r = lightshipCalc({ dispT: 1000, kg: 6, lcg: 50 }, [
      { w: 10, kg: 8, lcg: 40, kind: 'remove' },
      { w: 5, kg: 4, lcg: 60, kind: 'add' },
      { w: null, kg: 1, lcg: 1, kind: 'add' }, // belum lengkap: dilewati
    ])!;
    expect(r.used).toBe(2);
    expect(r.dispLs).toBeCloseTo(995, 9);
    expect(r.kgLs).toBeCloseTo((6000 - 80 + 20) / 995, 9);
    expect(r.lcgLs).toBeCloseTo((50000 - 400 + 300) / 995, 9);
    expect(r.missing).toBe('ok');
    expect(r.surplus).toBe('ok');
  });
  it('bobot kurang > 2% dan lebih > 4% ditandai', () => {
    const r = lightshipCalc({ dispT: 1000, kg: 6, lcg: 0 }, [
      { w: 50, kg: 5, lcg: 0, kind: 'remove' },
      { w: 30, kg: 5, lcg: 0, kind: 'add' },
    ])!;
    expect(r.surplus).toBe('luar');
    expect(r.missing).toBe('luar');
    expect(lightshipCalc({ dispT: null, kg: 1, lcg: 1 }, [])).toBeNull();
  });
});
