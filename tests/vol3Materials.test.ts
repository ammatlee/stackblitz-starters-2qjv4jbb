import { describe, expect, it } from 'vitest';
import {
  CORROSION_ALLOWANCE,
  PV_MATERIALS,
  pipeClassFor,
  toleranceAllowance,
  auxSteeringTrialSpeed,
  cableLifterMaterial,
  compressorCrankDiameter,
  compressorEquivalentBore,
  copperPipeMinThickness,
  copperSigmaPerm,
  couplingMaterialCheck,
  effectiveClass,
  gearMaterialCheck,
  hydraulicComponentTestPressure,
  peripheralSpeed,
  pipeCertificate,
  pipeWallThickness,
  pressureVesselClass,
  stainlessPipeMinThickness,
  steelPipeMinThickness,
  steelSigmaPerm,
  steeringCastCheck,
  steeringNeedsTwoPowerUnits,
  valveCertificate,
  valveMaterialCheck,
  airPipeMinThickness,
  fuelPipeDesignPressure,
  heatingCoilTestPressure,
  pipeHydroTestPressure,
  AIR_PIPE_LOCATION_LABEL,
  T115_LOCATIONS,
  T115_SYSTEMS,
  airPipeGroupFor,
  pipeGroupFor,
} from '../lib/vol3Materials';

describe('sertifikat material pipa dan valve (Sec. 11 Tabel 11.3)', () => {
  it('pipa: kelas I dan II menurut DN, kelas III selalu C', () => {
    expect(pipeCertificate('I', 80)?.cert).toBe('A');
    expect(pipeCertificate('II', 50)?.cert).toBe('B');
    expect(pipeCertificate('II', 51)?.cert).toBe('A');
    expect(pipeCertificate('III', null)?.cert).toBe('C');
    expect(pipeCertificate('I', null)).toBeNull();
  });

  it('valve baja di atas 300 °C: batas DN 100', () => {
    expect(valveCertificate({ material: 'steel', cls: 'I', tempC: 350, pb: 10, dn: 101 })?.cert).toBe('A');
    expect(valveCertificate({ material: 'cast_steel', cls: 'II', tempC: 350, pb: 10, dn: 100 })?.cert).toBe('B');
  });

  it('valve baja sampai 300 °C: PB × DN 2500 atau DN 250', () => {
    expect(valveCertificate({ material: 'steel', cls: 'I', tempC: 100, pb: 26, dn: 100 })?.cert).toBe('A');
    expect(valveCertificate({ material: 'steel', cls: 'I', tempC: 100, pb: 25, dn: 100 })?.cert).toBe('B');
    expect(valveCertificate({ material: 'nodular', cls: 'II', tempC: 100, pb: 1, dn: 300 })?.cert).toBe('A');
  });

  it('tembaga dan paduan: batas 225 °C dan PB × DN 1500', () => {
    expect(valveCertificate({ material: 'copper', cls: 'II', tempC: 230, pb: 5, dn: 150 })?.cert).toBe('A');
    expect(valveCertificate({ material: 'cuni', cls: 'II', tempC: 100, pb: 16, dn: 100 })?.cert).toBe('A');
    expect(valveCertificate({ material: 'cuni', cls: 'II', tempC: 100, pb: 15, dn: 100 })?.cert).toBe('B');
  });

  it('kelas III semua C; besi kelabu dan plastik tidak ada di kelas I dan II', () => {
    expect(valveCertificate({ material: 'grey', cls: 'III', tempC: null, pb: null, dn: null })?.cert).toBe('C');
    expect(valveCertificate({ material: 'grey', cls: 'II', tempC: 50, pb: 5, dn: 50 })?.cert).toBeNull();
    expect(valveCertificate({ material: 'plastic', cls: 'I', tempC: 50, pb: 5, dn: 50 })?.cert).toBeNull();
  });

  it('data belum lengkap: null, bukan tebakan', () => {
    expect(valveCertificate({ material: 'steel', cls: 'I', tempC: null, pb: 10, dn: 100 })).toBeNull();
    expect(valveCertificate({ material: '', cls: 'I', tempC: 100, pb: 10, dn: 100 })).toBeNull();
  });

  it('sisi kapal menaikkan kelas III ke II', () => {
    expect(effectiveClass('III', true)).toBe('II');
    expect(effectiveClass('I', true)).toBe('I');
    expect(effectiveClass('III', false)).toBe('III');
  });
});

describe('kesesuaian material valve (Tabel 11.2, B.2)', () => {
  it('besi kelabu: hanya kelas III, tidak di sisi kapal, tidak di atas 220 °C', () => {
    expect(valveMaterialCheck({ material: 'grey', cls: 'III', tempC: 100 })?.level).toBe('ok');
    expect(valveMaterialCheck({ material: 'grey', cls: 'II', tempC: 100 })?.level).toBe('tidak');
    expect(valveMaterialCheck({ material: 'grey', cls: 'III', tempC: 230 })?.level).toBe('tidak');
    expect(valveMaterialCheck({ material: 'grey', cls: 'III', tempC: 50, shipSide: true })?.level).toBe('tidak');
    expect(valveMaterialCheck({ material: 'grey', cls: 'III', tempC: 50, restricted: true })?.level).toBe('tidak');
  });

  it('besi nodular: A5 minimal 15 %, 300 sampai 350 °C dengan persetujuan, lebih dari 350 °C ditolak', () => {
    expect(valveMaterialCheck({ material: 'nodular', cls: 'II', tempC: 100, a5: 14 })?.level).toBe('tidak');
    expect(valveMaterialCheck({ material: 'nodular', cls: 'II', tempC: 100, a5: 15 })?.level).toBe('ok');
    expect(valveMaterialCheck({ material: 'nodular', cls: 'II', tempC: 320 })?.level).toBe('syarat');
    expect(valveMaterialCheck({ material: 'nodular', cls: 'II', tempC: 360 })?.level).toBe('tidak');
  });

  it('batas suhu paduan tembaga dan aluminium', () => {
    expect(valveMaterialCheck({ material: 'copper', cls: 'III', tempC: 201 })?.level).toBe('tidak');
    expect(valveMaterialCheck({ material: 'ht_bronze', cls: 'II', tempC: 260 })?.level).toBe('ok');
    expect(valveMaterialCheck({ material: 'cuni', cls: 'II', tempC: 301 })?.level).toBe('tidak');
    expect(valveMaterialCheck({ material: 'aluminium', cls: 'II', tempC: 150 })?.level).toBe('syarat');
    expect(valveMaterialCheck({ material: 'aluminium', cls: 'II', tempC: 210 })?.level).toBe('tidak');
  });

  it('baja karbon di atas 400 °C butuh jaminan; plastik hanya kelas III', () => {
    expect(valveMaterialCheck({ material: 'steel', cls: 'I', tempC: 410 })?.level).toBe('syarat');
    expect(valveMaterialCheck({ material: 'plastic', cls: 'II', tempC: 30 })?.level).toBe('tidak');
    expect(valveMaterialCheck({ material: 'plastic', cls: 'III', tempC: 30 })?.level).toBe('syarat');
  });
});

describe('kelas bejana tekan (Sec. 8 Tabel 8.1)', () => {
  it('udara dan gas', () => {
    expect(pressureVesselClass('steam_air_gas', 7, 170)).toBe('III');
    expect(pressureVesselClass('steam_air_gas', 7.1, 100)).toBe('II');
    expect(pressureVesselClass('steam_air_gas', 16, 300)).toBe('II');
    expect(pressureVesselClass('steam_air_gas', 30, 40)).toBe('I');
    expect(pressureVesselClass('steam_air_gas', 10, 310)).toBe('I');
  });

  it('BBM dan minyak lumas', () => {
    expect(pressureVesselClass('fuel_oil', 7, 60)).toBe('III');
    expect(pressureVesselClass('fuel_oil', 7, 61)).toBe('II');
    expect(pressureVesselClass('fuel_oil', 16, 150)).toBe('II');
    expect(pressureVesselClass('fuel_oil', 16, 151)).toBe('I');
  });

  it('minyak termal dan air', () => {
    expect(pressureVesselClass('thermal_oil', 7, 150)).toBe('III');
    expect(pressureVesselClass('thermal_oil', 7, 160)).toBe('II');
    expect(pressureVesselClass('water', 16, 200)).toBe('III');
    expect(pressureVesselClass('water', 40, 300)).toBe('II');
    expect(pressureVesselClass('water', 41, 100)).toBe('I');
  });

  it('gas cair kelas I; refrigeran menurut grup; data kosong null', () => {
    expect(pressureVesselClass('liquefied', null, null)).toBe('I');
    expect(pressureVesselClass('refrigerant', null, null, 2)).toBe('I');
    expect(pressureVesselClass('refrigerant', null, null, 1)).toBe('II');
    expect(pressureVesselClass('refrigerant', null, null)).toBeNull();
    expect(pressureVesselClass('water', null, 100)).toBeNull();
  });

  it('Tabel 8.2: besi kelabu hanya kelas III', () => {
    const grey = PV_MATERIALS.find((r) => r.product === 'Besi kelabu');
    expect(grey?.I).toBe('—');
    expect(grey?.II).toBe('—');
    expect(grey?.III.startsWith('Minimal grade GG 20')).toBe(true);
  });
});

describe('tebal minimum pipa (Sec. 11 Tabel 11.6 sampai 11.8)', () => {
  it('kelompok N, M, D', () => {
    expect(steelPipeMinThickness(10.2, 'N')).toBe(1.6);
    expect(steelPipeMinThickness(48.3, 'N')).toBe(2.3);
    expect(steelPipeMinThickness(60.3, 'N')).toBe(2.3);
    expect(steelPipeMinThickness(323.9, 'N')).toBe(5.6);
    expect(steelPipeMinThickness(500, 'N')).toBe(6.3);
    expect(steelPipeMinThickness(1000, 'N')).toBe(10);
    expect(steelPipeMinThickness(21.3, 'M')).toBe(3.2);
    expect(steelPipeMinThickness(219.1, 'M')).toBe(5.9);
    expect(steelPipeMinThickness(38, 'D')).toBe(6.3);
    expect(steelPipeMinThickness(457.2, 'D')).toBe(8.8);
  });

  it('di luar tabel: null', () => {
    expect(steelPipeMinThickness(8, 'N')).toBeNull();
    expect(steelPipeMinThickness(15, 'M')).toBeNull();
    expect(steelPipeMinThickness(460, 'D')).toBeNull();
    expect(steelPipeMinThickness(50, '')).toBeNull();
  });

  it('stainless austenitik: baris up to', () => {
    expect(stainlessPipeMinThickness(17.2)).toBe(1.0);
    expect(stainlessPipeMinThickness(17.3)).toBe(1.6);
    expect(stainlessPipeMinThickness(88.9)).toBe(2.0);
    expect(stainlessPipeMinThickness(406)).toBe(3.6);
    expect(stainlessPipeMinThickness(450)).toBe(4.0);
  });

  it('tembaga dan paduan: sela rentang memakai baris yang lebih tebal', () => {
    expect(copperPipeMinThickness(10, 'copper')).toBe(1.0);
    expect(copperPipeMinThickness(11, 'copper')).toBe(1.2);
    expect(copperPipeMinThickness(88.9, 'alloy')).toBe(2.0);
    expect(copperPipeMinThickness(508, 'copper')).toBe(4.5);
    expect(copperPipeMinThickness(7, 'copper')).toBeNull();
    expect(copperPipeMinThickness(600, 'copper')).toBeNull();
  });
});

describe('tegangan izin dan tebal hitung pipa (C.2)', () => {
  it('baja karbon kelas I: min(Rm/2,7; ReH/1,6)', () => {
    const r = steelSigmaPerm({ material: 'carbon', cls: 'I', rm20: 410, yieldT: 235 });
    expect(r?.byTensile).toBeCloseTo(151.9, 1);
    expect(r?.byYield).toBeCloseTo(146.9, 1);
    expect(r?.sigma).toBeCloseTo(146.9, 1);
  });

  it('kelas II dan III memakai B = 1,8', () => {
    const r = steelSigmaPerm({ material: 'carbon', cls: 'III', rm20: 410, yieldT: 235 });
    expect(r?.byYield).toBeCloseTo(130.6, 1);
  });

  it('suhu di atas 350 °C tidak dihitung dengan rumus ini', () => {
    expect(steelSigmaPerm({ material: 'carbon', cls: 'I', rm20: 410, yieldT: 235, tempC: 400 })).toBeNull();
  });

  it('tembaga: interpolasi linier Tabel 11.9', () => {
    expect(copperSigmaPerm('cu', 100)).toBe(40);
    expect(copperSigmaPerm('cu', 137.5)).toBe(37);
    expect(copperSigmaPerm('cu', 225)).toBeNull();
    expect(copperSigmaPerm('cuni30', 300)).toBe(62);
    expect(copperSigmaPerm('cuni30', 40)).toBeNull();
  });

  it('s = s0 + c + b', () => {
    const r = pipeWallThickness({ da: 88.9, pc: 16, sigma: 100, v: 1, c: 1, bendRadius: 200 });
    expect(r?.s0).toBeCloseTo(0.703, 2);
    expect(r?.b).toBeCloseTo(0.125, 2);
    expect(r?.s).toBeCloseTo(1.828, 2);
    expect(pipeWallThickness({ da: 88.9, pc: 16, sigma: null })).toBeNull();
  });
});

describe('roda gigi dan kopling (Sec. 5 B)', () => {
  it('kecepatan keliling', () => {
    expect(peripheralSpeed(1000, 1146)).toBeCloseTo(60, 0);
    expect(peripheralSpeed(null, 1000)).toBeNull();
  });

  it('besi kelabu hanya badan roda, maks. 60 m/s', () => {
    expect(gearMaterialCheck({ material: 'grey', part: 'wheelBody', speed: 59 })?.level).toBe('ok');
    expect(gearMaterialCheck({ material: 'grey', part: 'wheelBody', speed: 61 })?.level).toBe('tidak');
    expect(gearMaterialCheck({ material: 'grey', part: 'pinion', speed: 10 })?.level).toBe('tidak');
    expect(gearMaterialCheck({ material: 'rolled', part: 'pinion', speed: null })?.level).toBe('tidak');
    expect(gearMaterialCheck({ material: 'rolled', part: 'shaft', speed: null })?.level).toBe('ok');
  });

  it('kopling propulsi utama dan genset', () => {
    expect(couplingMaterialCheck({ kind: 'main', material: 'steel', speed: null, externalLight: false })?.level).toBe('ok');
    expect(couplingMaterialCheck({ kind: 'main', material: 'grey', speed: 30, externalLight: false })?.level).toBe('tidak');
    expect(couplingMaterialCheck({ kind: 'main', material: 'grey', speed: 30, externalLight: true })?.level).toBe('ok');
    expect(couplingMaterialCheck({ kind: 'main', material: 'grey', speed: 41, externalLight: true })?.level).toBe('tidak');
    expect(couplingMaterialCheck({ kind: 'genset', material: 'grey', speed: 10, externalLight: false })?.level).toBe('tidak');
    expect(couplingMaterialCheck({ kind: 'aux', material: 'grey', speed: 10, externalLight: false })?.level).toBe('ok');
  });
});

describe('crankshaft kompresor (Sec. 2 M.3)', () => {
  it('dk = 0,126 · ∛(D² pc C1 Cw (2H + f L))', () => {
    const dk = compressorCrankDiameter({ d: 100, pc: 30, c1: 1.1, cw: 0.94, h: 80, f: 1, l: 300 });
    // 100² · 30 · 1,1 · 0,94 · (160 + 300) = 1,4266e8 → ∛ ≈ 522,5 → · 0,126 ≈ 65,8
    expect(dk).toBeCloseTo(65.8, 0);
    expect(compressorCrankDiameter({ d: 100, pc: null, c1: 1.1, cw: 0.94, h: 80, f: 1, l: 300 })).toBeNull();
  });

  it('diameter ekuivalen piston diferensial', () => {
    expect(compressorEquivalentBore('single', 100)).toBe(100);
    expect(compressorEquivalentBore('fig218', 100)).toBe(140);
    expect(compressorEquivalentBore('fig219', 100, 200)).toBeCloseTo(173.21, 2);
    expect(compressorEquivalentBore('fig219', 100, 90)).toBeNull();
  });
});

describe('steering gear dan hidrolik (Sec. 14)', () => {
  it('material penerus gaya: elongasi minimal 12 %, Rm maks. 650', () => {
    expect(steeringCastCheck(500, 18)?.ok).toBe(true);
    expect(steeringCastCheck(500, 11)?.ok).toBe(false);
    expect(steeringCastCheck(700, 18)?.ok).toBe(false);
    expect(steeringCastCheck(700, 10)?.issues.length).toBe(2);
    expect(steeringCastCheck(null, 10)).toBeNull();
  });

  it('tekanan uji: 1,5 pc, di atas 200 bar maks. pc + 100', () => {
    expect(hydraulicComponentTestPressure(100)?.bar).toBe(150);
    expect(hydraulicComponentTestPressure(200)?.bar).toBe(300);
    expect(hydraulicComponentTestPressure(250)?.bar).toBe(350);
    expect(hydraulicComponentTestPressure(0)).toBeNull();
  });

  it('kecepatan uji steering bantu: 50 % kecepatan maksimum, minimum 7 knot', () => {
    expect(auxSteeringTrialSpeed(20)).toBe(10);
    expect(auxSteeringTrialSpeed(12)).toBe(7);
    expect(auxSteeringTrialSpeed(null)).toBeNull();
  });

  it('dua power unit: tanker 10.000 GT, kapal lain 70.000 GT', () => {
    expect(steeringNeedsTwoPowerUnits('tanker', 10000)).toBe(true);
    expect(steeringNeedsTwoPowerUnits('tanker', 9999)).toBe(false);
    expect(steeringNeedsTwoPowerUnits('other', 69999)).toBe(false);
    expect(steeringNeedsTwoPowerUnits('other', 70000)).toBe(true);
    expect(steeringNeedsTwoPowerUnits('', 70000)).toBeNull();
  });

  it('cable lifter: batas diameter rantai besi nodular dan kelabu', () => {
    expect(cableLifterMaterial('nodular', 50, 1)?.level).toBe('ok');
    expect(cableLifterMaterial('nodular', 51, 1)?.level).toBe('syarat');
    expect(cableLifterMaterial('nodular', 36, 3)?.level).toBe('syarat');
    expect(cableLifterMaterial('grey', 30, 1)?.level).toBe('ok');
    expect(cableLifterMaterial('grey', 26, 2)?.level).toBe('tidak');
    expect(cableLifterMaterial('cast_steel', null, null)?.level).toBe('ok');
    expect(cableLifterMaterial('grey', null, 1)).toBeNull();
  });
});

describe('kelas pipa dan korosi (Sec. 11 Tabel 11.1, 11.11)', () => {
  it('kelas menurut media', () => {
    expect(pipeClassFor('toxic', null, null)).toBe('I');
    expect(pipeClassFor('refrigerant', null, null)).toBe('II');
    expect(pipeClassFor('open_ended', null, null)).toBe('III');
    expect(pipeClassFor('steam', 7, 170)).toBe('III');
    expect(pipeClassFor('steam', 10, 200)).toBe('II');
    expect(pipeClassFor('steam', 17, 200)).toBe('I');
    expect(pipeClassFor('water_air', 40, 300)).toBe('II');
    expect(pipeClassFor('water_air', 41, 20)).toBe('I');
    expect(pipeClassFor('fuel_oil', 7, 60)).toBe('III');
    expect(pipeClassFor('fuel_oil', 8, 60)).toBe('II');
    expect(pipeClassFor('fuel_oil', 8, 151)).toBe('I');
    expect(pipeClassFor('steam', null, 100)).toBeNull();
  });

  it('toleransi dan tabel korosi', () => {
    expect(toleranceAllowance(2, 12.5)).toBeCloseTo(2.286, 3);
    expect(toleranceAllowance(2, null)).toBeNull();
    expect(CORROSION_ALLOWANCE.find((x) => x.key === 'sw')?.c).toBe(3);
  });
});


describe('pipa BBM, pipa udara, dan uji tekan (Sec. 11 Tabel 11.4, 11.22b, B.4)', () => {
  it('tekanan desain pipa BBM (Tabel 11.4)', () => {
    expect(fuelPipeDesignPressure(2, 50)).toBe(3);
    expect(fuelPipeDesignPressure(5, 90)).toBe(5);
    expect(fuelPipeDesignPressure(7, 90)).toBe(7);
    expect(fuelPipeDesignPressure(10, 50)).toBe(14);
    expect(fuelPipeDesignPressure(20, 50)).toBe(20);
    expect(fuelPipeDesignPressure(10, 80)).toBe(10);
    expect(fuelPipeDesignPressure(null, 50)).toBeNull();
  });

  it('tebal minimum pipa udara, overflow, sounding (Tabel 11.22b)', () => {
    expect(airPipeMinThickness(60.3, 'A')).toBe(4.5);
    expect(airPipeMinThickness(60.3, 'B')).toBe(7.1);
    expect(airPipeMinThickness(88.9, 'B')).toBe(8);
    expect(airPipeMinThickness(114.3, 'C')).toBe(7.1);
    expect(airPipeMinThickness(159, 'A')).toBe(5);
    expect(airPipeMinThickness(219.1, 'B')).toBe(12.5);
    expect(airPipeMinThickness(300, 'C')).toBe(8.8);
    expect(airPipeMinThickness(30, 'A')).toBeNull();
    expect(airPipeMinThickness(500, 'A')).toBeNull();
    expect(airPipeMinThickness(100, '')).toBeNull();
  });

  it('tekanan uji hidrolik pipa', () => {
    expect(pipeHydroTestPressure({ pc: 20 })?.bar).toBe(30);
    expect(pipeHydroTestPressure({ pc: 20, steel: true, tempC: 400, sigma100: 140, sigmaT: 100 })?.bar).toBe(40);
    expect(pipeHydroTestPressure({ pc: 20, steel: true, tempC: 350, sigma100: 140, sigmaT: 120 })?.bar).toBe(35);
    expect(pipeHydroTestPressure({ pc: 20, steel: true, tempC: 400 })).toBeNull();
    expect(pipeHydroTestPressure({ pc: null })).toBeNull();
  });

  it('koil pemanas: minimal 4 bar', () => {
    expect(heatingCoilTestPressure(2)).toBe(4);
    expect(heatingCoilTestPressure(6)).toBe(9);
    expect(heatingCoilTestPressure(null)).toBeNull();
  });
});


describe('kelompok tebal pipa menurut sistem dan lokasi (Tabel 11.5, 11.22a)', () => {
  const sys = (n: string) => T115_SYSTEMS.indexOf(n as (typeof T115_SYSTEMS)[number]);
  const loc = (n: string) => T115_LOCATIONS.indexOf(n as (typeof T115_LOCATIONS)[number]);
  it('ukuran matriks: 13 sistem, 16 lokasi', () => {
    expect(T115_SYSTEMS.length).toBe(13);
    expect(T115_LOCATIONS.length).toBe(16);
    for (let l = 0; l < 16; l++) for (let s = 0; s < 13; s++) expect(pipeGroupFor(s, l)).toBeTruthy();
  });
  it('sel yang jelas di gambar', () => {
    expect(pipeGroupFor(sys('Bilge'), loc('Kamar mesin'))?.group).toBe('M');
    expect(pipeGroupFor(sys('BBM'), loc('Kamar mesin'))?.group).toBe('N');
    expect(pipeGroupFor(sys('Hidrolik'), loc('Kamar mesin'))?.group).toBe('N');
    expect(pipeGroupFor(sys('Uap'), loc('Cofferdam / ruang kosong'))?.group).toBe('M');
    expect(pipeGroupFor(sys('Bilge'), loc('Palka kargo'))?.group).toBe('M');
    expect(pipeGroupFor(sys('Ballast'), loc('Palka kargo'))?.group).toBe('D');
    expect(pipeGroupFor(sys('Bilge'), loc('Tangki ballast'))?.group).toBe('D');
    expect(pipeGroupFor(sys('Ballast'), loc('Tangki ballast'))?.group).toBe('M');
    expect(pipeGroupFor(sys('BBM'), loc('Tangki BBM dan changeover'))?.group).toBe('N');
    expect(pipeGroupFor(sys('Minyak lumas'), loc('Tangki minyak lumas'))?.group).toBe('N');
    expect(pipeGroupFor(sys('Air minum'), loc('Tangki air minum'))?.group).toBe('N');
    expect(pipeGroupFor(sys('Bilge'), loc('Geladak cuaca'))?.text).toBe('Hanya dengan persetujuan khusus BKI');
    expect(pipeGroupFor(sys('Hidrolik'), loc('Geladak cuaca'))?.group).toBe('N');
    expect(pipeGroupFor(sys('Uap'), loc('Akomodasi'))?.group).toBe('N');
    expect(pipeGroupFor(sys('Air laut'), loc('Akomodasi'))?.group).toBe('M');
  });
  it('X dan tanda lain', () => {
    expect(pipeGroupFor(sys('Minyak lumas'), loc('Tangki ballast'))?.group).toBeNull();
    expect(pipeGroupFor(sys('Minyak lumas'), loc('Tangki ballast'))?.text).toBe('Pipa tidak boleh dipasang di lokasi ini');
    expect(pipeGroupFor(sys('Ballast'), loc('Tangki kargo kapal tanker'))?.text).toBe('Lihat Sec. 15 B.4.3');
    expect(pipeGroupFor(sys('Minyak lumas'), loc('Palka kargo'))?.text).toBe('Hanya dengan persetujuan khusus BKI');
    expect(pipeGroupFor(null, 1)).toBeNull();
    expect(pipeGroupFor(0, 99)).toBeNull();
  });
  it('pipa udara, overflow, sounding (Tabel 11.22a)', () => {
    expect(airPipeGroupFor('same_tanks')).toBe('A');
    expect(airPipeGroupFor('other_tanks')).toBe('C');
    expect(airPipeGroupFor('above_weather')).toBe('C');
    expect(airPipeGroupFor('below_weather')).toBe('A');
    expect(airPipeGroupFor('cargo_holds')).toBe('A');
    expect(airPipeGroupFor('machinery')).toBe('A');
    expect(airPipeGroupFor('')).toBeNull();
    expect(Object.keys(AIR_PIPE_LOCATION_LABEL).length).toBe(6);
  });
});
