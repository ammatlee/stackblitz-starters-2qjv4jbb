import { describe, expect, it } from 'vitest';
import { procedureById } from '../lib/materialProcedures';
import { powerDocWarnings } from '../lib/newbuildingDrawings';
import { SEATRIAL_ITEMS } from '../lib/newbuildingSeaTrial';

const item = (key: string) => SEATRIAL_ITEMS.find((i) => i.key === key)!;

describe('penyesuaian dengan Vol.IV edisi Juli 2026', () => {
  it('ambang motor dalam kW, generator tetap kVA dengan catatan kedua pasal', () => {
    expect(procedureById('C-E02E')!.title).toContain('100 kW');
    expect(procedureById('C-E01E')!.title).toContain('100 kVA');
    expect(procedureById('C-E01E')!.notes!.join(' ')).toContain('Tabel 1.3');
  });
  it('black-out: 30 detik diutamakan, batas tetap 45 detik', () => {
    const b = item('blackout');
    expect(b.measure!.limit).toBe(45);
    expect(b.criteria![0].value).toContain('30 detik');
    expect(JSON.stringify(b)).not.toContain('belum saya baca');
  });
  it('dead ship merujuk Vol.IV Sect.3', () => {
    expect(item('deadship').ref).toContain('Vol.IV Sect.3 B.1.9');
    expect(item('deadship').notes!.join(' ')).toContain('C.1.4');
  });
  it('tug mendapat peringatan hubung singkat dan koordinasi proteksi; oil tanker tidak', () => {
    expect(powerDocWarnings('TUG').length).toBe(2);
    expect(powerDocWarnings('OIL_TANKER')).toEqual([]);
  });
});
