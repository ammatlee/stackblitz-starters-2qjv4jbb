import { describe, expect, it } from 'vitest';
import { countFleet, groupFleet, isFleetItemIncomplete } from '../lib/fleet';
import type { FleetItem, Pending } from '../lib/fleet';

const pend = (days: number, urgency: Pending['urgency'] = days < 0 ? 'OVERDUE' : 'DALAM WINDOW'): Pending => ({ kind: 'Annual 1', urgency, deadline: new Date(Date.UTC(2026, 11, 9 + days)), days, windowStart: null });
const item = (name: string, pending: Pending[], expiry: Date | null = new Date(Date.UTC(2028, 0, 1))): FleetItem => ({ id: name, owner: 'u1', name, type: 'Tug', expiry, pending, next: pending[0] ?? null });

describe('groupFleet', () => {
  it('membagi menurut urgensi dan membuang kelompok kosong', () => {
    const s = groupFleet([item('A', [pend(-5)]), item('B', [pend(10)]), item('C', [pend(200, 'AKAN DATANG')]), item('D', [])]);
    expect(s.map((x) => x.key)).toEqual(['overdue', 'd30', 'other', 'nodata']);
    expect(groupFleet([item('B', [pend(10)])]).map((x) => x.key)).toEqual(['d30']);
    expect(groupFleet([])).toEqual([]);
  });
  it('kapal yang punya survei overdue DAN yang lain tetap masuk Overdue (satu kali saja)', () => {
    const s = groupFleet([item('A', [pend(-5), pend(10)])]);
    expect(s).toHaveLength(1);
    expect(s[0].key).toBe('overdue');
  });
  it('mempertahankan urutan masukan di dalam kelompok', () => {
    const s = groupFleet([item('B', [pend(20)]), item('A', [pend(5)])]);
    expect(s[0].items.map((i) => i.name)).toEqual(['B', 'A']);
  });
  it('survei 31–90 hari masuk Lainnya', () => {
    expect(groupFleet([item('A', [pend(45)])])[0].key).toBe('other');
  });
});


describe('kelengkapan data armada', () => {
  it('menganggap tanggal sertifikat atau jenis kapal yang kosong sebagai data belum lengkap', () => {
    const complete = item('Lengkap', [pend(10)]);
    const noExpiry = item('Tanpa expiry', [pend(10)], null);
    const noType = { ...item('Tanpa jenis', [pend(10)]), type: '   ' };
    expect(isFleetItemIncomplete(complete)).toBe(false);
    expect(isFleetItemIncomplete(noExpiry)).toBe(true);
    expect(isFleetItemIncomplete(noType)).toBe(true);
    expect(countFleet([complete, noExpiry, noType]).noData).toBe(2);
  });

  it('jumlah kartu data perlu dilengkapi sama dengan jumlah filter data perlu dilengkapi', () => {
    const items = [
      item('Lengkap', [pend(10)]),
      { ...item('Tanpa jenis', [pend(10)]), type: '' },
    ];
    expect(countFleet(items).noData).toBe(items.filter(isFleetItemIncomplete).length);
  });
});
