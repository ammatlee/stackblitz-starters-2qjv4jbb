import { describe, expect, it } from 'vitest';
import { STERN_TUBE_TEST_BAR, bearingLimit, sternTubeBearing } from '../lib/sternTube';
import { COMPONENT_MATERIALS, MATERIAL_KIND, baseProcedures, catalogRows, relatedProcedures, standaloneProcedures } from '../lib/materialCatalog';
import { MATERIAL_ITEMS } from '../lib/materialRules';
import { procedureById } from '../lib/materialProcedures';

describe('sternTubeBearing (Vol.III Sec. 4 D.5.2)', () => {
  it('oli white metal: belakang 2 × da, depan 0,8 × da', () => {
    expect(sternTubeBearing('wm', 200, null)).toEqual({ aftMm: 400, foreMm: 160, reducedAftMm: null, reducible: false });
  });
  it('beban di bawah batas: belakang boleh 1,5 × da (white metal 0,8; sintetis 0,6 MPa)', () => {
    expect(sternTubeBearing('wm', 200, 0.7)?.reducedAftMm).toBe(300);
    expect(sternTubeBearing('syn', 200, 0.7)?.reducedAftMm).toBeNull();
    expect(sternTubeBearing('syn', 200, 0.5)?.reducedAftMm).toBe(300);
  });
  it('air 4 × da dan 1,5 × da; grease 2,5 × da dan 1 × da; tanpa batas beban', () => {
    expect(sternTubeBearing('water', 100, 0.1)).toMatchObject({ aftMm: 400, foreMm: 150, reducible: false });
    expect(sternTubeBearing('grease', 100, null)).toMatchObject({ aftMm: 250, foreMm: 100 });
    expect(bearingLimit('water')).toBeNull();
  });
  it('masukan kosong atau tidak valid: null', () => {
    expect(sternTubeBearing(null, 100, null)).toBeNull();
    expect(sternTubeBearing('wm', 0, null)).toBeNull();
    expect(sternTubeBearing('wm', null, null)).toBeNull();
  });
  it('uji kekedapan stern tube cor 2,0 bar', () => expect(STERN_TUBE_TEST_BAR).toBe(2));
});

describe('materialCatalog', () => {
  it('stern tube (item 43) menautkan M18 langsung dan H03, H04, H05, H01 sebagai material dasar', () => {
    const r = relatedProcedures(43);
    expect(r.direct.map((p) => p.id)).toEqual(['C-M18E']);
    expect(r.base.map((p) => p.id).sort()).toEqual(['C-H01E', 'C-H03E', 'C-H04E', 'C-H05E']);
  });
  it('setiap material dasar komponen menunjuk prosedur yang ada', () => {
    for (const [id, kinds] of Object.entries(COMPONENT_MATERIALS)) {
      expect(procedureById(id), id).toBeTruthy();
      for (const k of kinds) expect(procedureById(MATERIAL_KIND[k][1]), `${id} → ${k}`).toBeTruthy();
    }
  });
  it('steering gear (item 62) menautkan material dasar tiller, round bar, pipa, dan silinder hidrolik', () => {
    expect(relatedProcedures(62).base.map((p) => p.id).sort()).toEqual(['C-H03E', 'C-H04E', 'C-H05E', 'C-M05E']);
  });
  it('baseProcedures tidak memuat prosedur itu sendiri', () => {
    expect(baseProcedures(procedureById('C-M18E')!).some((p) => p.id === 'C-M18E')).toBe(false);
  });
  it('katalog memuat semua baris Circular; material dasar tanpa item tetap terdaftar', () => {
    expect(catalogRows().length).toBe(MATERIAL_ITEMS.length);
    expect(standaloneProcedures().map((p) => p.id)).toEqual(['C-H03E', 'C-H04E', 'C-M05E', 'C-M08E']);
  });
});
