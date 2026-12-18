import { describe, expect, it } from 'vitest';
import { SWITCHBOARD_INSULATION, electricalTests, switchboardHvTest, temperatureRise } from '../lib/electricalTests';
import { procedureById } from '../lib/materialProcedures';
import { STERN_TUBE_TEST_HOLD_MIN } from '../lib/sternTube';

const nos = (k: 'generator' | 'motor', s: 'type' | 'routine') => electricalTests(k, s).map((t) => t.no);

describe('electricalTests (Vol.IV Tabel 20.1)', () => {
  it('generator: type test 12 uji, routine test tanpa beban/heat run, hubung singkat, dan derajat proteksi', () => {
    expect(nos('generator', 'type')).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
    expect(nos('generator', 'routine')).toEqual([1, 2, 3, 5, 7, 8, 9, 11, 12]);
  });
  it('motor: tanpa hubung singkat dan regulator tegangan', () => {
    expect(nos('motor', 'type')).toEqual([1, 2, 3, 4, 5, 7, 8, 9, 10, 11]);
    expect(nos('motor', 'routine')).toEqual([1, 2, 3, 5, 7, 8, 9, 11]);
  });
  it('catatan 4: overload rutin hanya untuk essential services > 100 kW; catatan 6: overspeed motor sangkar tupai N/A', () => {
    expect(electricalTests('generator', 'routine').find((t) => t.no === 5)!.note).toContain('di atas 100 kW');
    expect(electricalTests('generator', 'routine', { essentialOver100: true }).find((t) => t.no === 5)!.note).toBeUndefined();
    expect(electricalTests('motor', 'type', { squirrelCage: true }).find((t) => t.no === 7)!.note).toContain('sangkar tupai');
  });
});

describe('switchboardHvTest (Vol.IV Tabel 5.4 dan 5.5)', () => {
  it('sirkuit utama per rentang Ui', () => {
    expect(switchboardHvTest(60, 'main')?.volts).toBe(1000);
    expect(switchboardHvTest(230, 'main')?.volts).toBe(2000);
    expect(switchboardHvTest(440, 'main')?.volts).toBe(2500);
    expect(switchboardHvTest(690, 'main')?.volts).toBe(2500);
    expect(switchboardHvTest(750, 'main')?.volts).toBe(3000);
    expect(switchboardHvTest(1000, 'main')?.volts).toBe(3500);
  });
  it('di atas 1000 V hanya DC sampai 1500 V', () => {
    expect(switchboardHvTest(1200, 'main')).toBeNull();
    expect(switchboardHvTest(1200, 'main', true)?.volts).toBe(3500);
    expect(switchboardHvTest(1600, 'main', true)).toBeNull();
  });
  it('sirkuit bantu: 250, 500, lalu 2·Ui + 1000 minimal 1500', () => {
    expect(switchboardHvTest(12, 'aux')?.volts).toBe(250);
    expect(switchboardHvTest(24, 'aux')?.volts).toBe(500);
    expect(switchboardHvTest(110, 'aux')?.volts).toBe(1500);
    expect(switchboardHvTest(230, 'aux')?.volts).toBe(1500);
  });
  it('type-approved: rutin boleh 85 %', () => {
    expect(switchboardHvTest(440, 'main')?.routineTypeApproved).toBe(2125);
  });
  it('masukan tidak valid: null; tahanan isolasi 500 V DC dan 1 MΩ', () => {
    expect(switchboardHvTest(null, 'main')).toBeNull();
    expect(switchboardHvTest(0, 'aux')).toBeNull();
    expect(SWITCHBOARD_INSULATION).toEqual({ testVoltageDcMin: 500, minMohm: 1 });
  });
});

describe('acuan yang dicocokkan ke Rules Juli 2026', () => {
  it('M14: NDT tiller di Vol.V Sec. 7 H Tabel 7.14 (bukan 7.30)', () => {
    const r = procedureById('C-M14E')!.tests.find((t) => t.name.startsWith('NDT'))!.refs[0];
    expect(r.text).toContain('Tabel 7.14');
    expect(r.status).toBe('diperbarui');
  });
  it('M18: UT las tidak lagi memakai Vol.VI Sec. 12 I.6.5 sebagai acuan utama; kekedapan 2 bar ditahan 10 menit', () => {
    const t = procedureById('C-M18E')!.tests;
    expect(t.find((x) => x.name.startsWith('NDT'))!.refs[0].text).toContain('I.6.13');
    expect(t.find((x) => x.name.startsWith('Uji kekedapan'))!.refs.some((r) => r.text.includes('B.5.4'))).toBe(true);
    expect(STERN_TUBE_TEST_HOLD_MIN).toBe(10);
  });
  it('E03: acuan uji pabrik switchboard cocok (status ok)', () => {
    for (const t of procedureById('C-E03E')!.tests) expect(t.refs.some((r) => r.status === 'ok'), t.name).toBe(true);
  });
});

import { machineHvTest, machineInsulation, overloadCriterion, overspeedCriterion } from '../lib/electricalTests';

describe('kriteria mesin listrik (Vol.W Sec. 3 T.3.13)', () => {
  it('tegangan uji belitan Tabel 3.26: 2U + 1000 V, minimal 1500 V; ulangan 80 %', () => {
    expect(machineHvTest(440, 250)).toMatchObject({ volts: 1880, repeatVolts: 1504 });
    expect(machineHvTest(100, 150)).toMatchObject({ volts: 1500 });
    expect(machineHvTest(6600, 12000)).toMatchObject({ volts: 14200 });
    expect(machineHvTest(60, 0.5)).toMatchObject({ volts: 620 });
    expect(machineHvTest(12000, 12000)).toBeNull();
    expect(machineHvTest(null, 100)).toBeNull();
  });
  it('tahanan isolasi Tabel 3.27', () => {
    expect(machineInsulation(230)).toEqual({ measureV: 460, minMohm: 1, basis: expectBasis(230) });
    expect(machineInsulation(440)).toMatchObject({ measureV: 500, minMohm: 1 });
    expect(machineInsulation(6600)).toMatchObject({ measureV: 1000, minMohm: 7.6 });
    expect(machineInsulation(11000)).toMatchObject({ measureV: 5000, minMohm: 12 });
    expect(machineInsulation(16000)).toBeNull();
  });
  it('overload dan overspeed', () => {
    expect(overloadCriterion('generator')).toContain('1,5 × arus nominal selama 30 detik');
    expect(overloadCriterion('motor', 'syn_cyl')).toContain('1,35 × torsi');
    expect(overloadCriterion('motor', 'syn_salient')).toContain('1,5 × torsi nominal selama 15 detik');
    expect(overloadCriterion('motor', 'induction')).toContain('1,6 × torsi');
    expect(overloadCriterion('motor', 'windlass')).toContain('2 menit');
    expect(overspeedCriterion('generator', { drive: 'own' })).toContain('1,2 ×');
    expect(overspeedCriterion('generator', { drive: 'propulsion' })).toContain('1,25 ×');
    expect(overspeedCriterion('generator', { drive: 'shaft' })).toContain('perhitungan');
    expect(overspeedCriterion('motor', { motor: 'dc_series' })).toContain('1,5 × kecepatan nominal');
  });
});

function expectBasis(un: number): string { return machineInsulation(un)!.basis; }

describe('Tabel 3.25 kenaikan suhu', () => {
  it('belitan AC kelas F 100 K, acuan 90 K; kelas B 75 K', () => {
    expect(temperatureRise('ac', 'F')).toMatchObject({ limitK: 100, referenceK: 90, method: 'R' });
    expect(temperatureRise('ac', 'B')!.limitK).toBe(75);
  });
  it('belitan medan rotor silinder tidak ada untuk kelas A dan E', () => {
    expect(temperatureRise('cyl', 'A')).toBeNull();
    expect(temperatureRise('cyl', 'H')!.limitK).toBe(125);
  });
  it('komutator kelas A 55 K dan lapis tunggal kelas A 60 K', () => {
    expect(temperatureRise('slip', 'A')!.limitK).toBe(55);
    expect(temperatureRise('single', 'A')!.limitK).toBe(60);
  });
});
