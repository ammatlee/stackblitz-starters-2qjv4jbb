import { describe, it, expect } from 'vitest';
import { dryCargoItems } from '../lib/classValidity/dryCargoScope';
import { oilTankerItems } from '../lib/classValidity/oilTankerScope';
import { bulkCarrierItems } from '../lib/classValidity/bulkCarrierScope';
import { gasCarrierItems, roroItems, livestockItems, containerItems, craneItems } from '../lib/classValidity/otherTypesScope';
import { fuelInstallItems } from '../lib/classValidity/fuelInstallScope';
import { espItems } from '../lib/classValidity/espGeneralScope';
import { renewalTables } from '../lib/classValidity/surveyRules';
import { VESSEL_TYPES } from '../lib/vesselTypes';

type Fn = (l: 'AN' | 'IN' | 'RN' | 'DK') => { s: string }[];
const ut = (vt: string, rn: number, id: string) => renewalTables(rn, 12, vt).ut.find((r) => r.id === id)?.scope;

describe('item scope per jenis kapal', () => {
  const kinds: [string, Fn][] = [
    ['General Cargo', (l) => dryCargoItems(l, 12, 3)],
    ['Oil Tanker', (l) => oilTankerItems(l, 12, 3)],
    ['Chemical Tanker', (l) => oilTankerItems(l, 12, 3, true)],
    ['Bulk Carrier', (l) => bulkCarrierItems(l, 12, 3)],
    ['Bulk Carrier DS', (l) => bulkCarrierItems(l, 12, 3, true)],
    ['Gas Carrier', (l) => gasCarrierItems(l, 12, 3)],
    ['Ro-Ro', (l) => roroItems(l)],
    ['Livestock Carrier', (l) => livestockItems(l)],
    ['Container Ship', (l) => containerItems(l)],
    ['Crane Barge', (l) => craneItems(l)],
  ];
  it.each(kinds)('%s: Annual dan Renewal punya item, judul tidak kembar', (_n, f) => {
    for (const l of ['AN', 'RN'] as const) {
      const t = f(l).map((i) => i.s);
      expect(t.length).toBeGreaterThan(0);
      expect(new Set(t).size).toBe(t.length);
    }
  });
  it('Docking tidak mendapat item tambahan', () => kinds.forEach(([, f]) => expect(f('DK')).toEqual([])));
  it('Jenis kapal baru ada di database', () => expect(VESSEL_TYPES).toContain('Livestock Carrier'));
});

describe('instalasi bahan bakar gas (Sec. 3.C)', () => {
  it('Annual dan Renewal punya item; Intermediate dan Docking tidak', () => {
    expect(fuelInstallItems('AN').length).toBeGreaterThan(0);
    expect(fuelInstallItems('RN').length).toBeGreaterThan(0);
    expect(fuelInstallItems('IN')).toEqual([]);
    expect(fuelInstallItems('DK')).toEqual([]);
  });
});

describe('ketentuan umum ESP', () => {
  const t = (l: 'AN' | 'IN' | 'RN' | 'DK', age: number | null, rn: number | null) => espItems(l, age, rn).map((i) => i.s);
  it('Dokumen ada di Annual, Intermediate dan Renewal; Docking kosong', () => {
    for (const l of ['AN', 'IN', 'RN'] as const) expect(t(l, 12, 3)).toContain('ESP: Dokumen di Kapal');
    expect(t('DK', 12, 3)).toEqual([]);
  });
  it('Dua surveyor: Renewal mulai III, Intermediate hanya di atas 10 tahun', () => {
    expect(t('RN', 8, 2)).not.toContain('ESP: Dua Surveyor');
    expect(t('RN', 12, 3)).toContain('ESP: Dua Surveyor');
    expect(t('IN', 8, 2)).not.toContain('ESP: Dua Surveyor');
    expect(t('IN', 12, 3)).toContain('ESP: Dua Surveyor');
  });
  it('Thickness firm dan akses hanya untuk Intermediate dan Renewal', () => {
    expect(t('AN', 12, 3)).not.toContain('ESP: Akses Struktur');
    expect(t('RN', 12, 3)).toContain('ESP: Thickness Measurement Firm');
  });
});

describe('UT per jenis kapal (pelat deck dan wind & water strake)', () => {
  it.each(['Oil Tanker', 'Chemical Tanker', 'Gas Carrier'])('%s: U5 dan U8 mulai Renewal II', (vt) => {
    expect([1, 2, 3, 4].map((rn) => ut(vt, rn, 'U5'))).toEqual(['NONE', 'REQUIRED', 'REQUIRED', 'REQUIRED']);
    expect([1, 2, 3, 4].map((rn) => ut(vt, rn, 'U8'))).toEqual(['NONE', 'REQUIRED', 'REQUIRED', 'REQUIRED']);
  });
  it('Bulk Carrier: U5 mulai Renewal III, U8 mulai Renewal II, U2 dua penampang di Renewal II', () => {
    expect([1, 2, 3, 4].map((rn) => ut('Bulk Carrier', rn, 'U5'))).toEqual(['NONE', 'NONE', 'REQUIRED', 'REQUIRED']);
    expect([1, 2, 3, 4].map((rn) => ut('Bulk Carrier', rn, 'U8'))).toEqual(['NONE', 'REQUIRED', 'REQUIRED', 'REQUIRED']);
    expect(ut('Bulk Carrier', 2, 'U2')).toBe('TWO SECTIONS');
  });
  it('Barge tidak berubah: U5 dan U8 hanya Renewal IV', () => {
    expect([1, 2, 3, 4].map((rn) => ut('Barge', rn, 'U5'))).toEqual(['NONE', 'NONE', 'NONE', 'REQUIRED']);
  });
});
