import { describe, expect, it } from 'vitest';
import { switchboardOutOfRangeText } from '../lib/electricalTests';
import { procedureById } from '../lib/materialProcedures';
import { powerDocWarnings } from '../lib/newbuildingDrawings';
import { SEATRIAL_ITEMS, contractRuleNote } from '../lib/newbuildingSeaTrial';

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

describe('item sea trial dari Vol.IV dan switchboard tegangan menengah', () => {
  it('tiga item baru hanya untuk bangunan baru dan bisa N/A', () => {
    for (const k of ['steering_altpower', 'emergency_source', 'generator_parallel']) {
      expect(item(k).app).toEqual(['NB']);
      expect(item(k).ifAny).toBe(true);
    }
    expect(item('steering_altpower').measure!.limit).toBe(45);
    expect(item('emergency_source').measure!.limit).toBe(45);
  });
  it('di atas 1000 V AC diarahkan ke Sec. 8', () => {
    expect(switchboardOutOfRangeText(6600)).toContain('Sec. 8 D.2.3');
    expect(switchboardOutOfRangeText(1600, true)).toBe('di luar Tabel 5.4');
  });
});

describe('tanggal kontrak dan alarm steering', () => {
  it('batas 1 Juli 2026 dan 1 Januari 2027', () => {
    expect(contractRuleNote(null).level).toBe('kosong');
    expect(contractRuleNote('2026-06-30').level).toBe('lama');
    expect(contractRuleNote('2026-07-01').level).toBe('juli2026');
    expect(contractRuleNote('2026-12-31').level).toBe('juli2026');
    expect(contractRuleNote('2027-01-01').level).toBe('2027');
  });
  it('item alarm steering memuat butir 2027', () => {
    expect(item('steering_alarm').criteria!.filter((c) => c.param.includes('2027')).length).toBe(2);
  });
});
