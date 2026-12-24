import { describe, it, expect } from 'vitest';
import { computeStatus } from '../lib/classValidity/statusCalc';
import { findDifferences } from '../lib/classValidity/differences';
import { BASE, pick } from './fixtures/cases';

// Fixture: window Annual 1 berakhir 15.06.2024; expiry 15.03.2028.
const src = (key: 'A1' | 'REN', startDate: string, compDate: string) =>
  findDifferences(computeStatus({ ...BASE, sel: pick(key), startDate, compDate })).map((d) => d.source);

describe('findDifferences', () => {
  it('tepat waktu → tanpa catatan', () => expect(src('A1', '2024-06-01', '2024-06-05')).toEqual([]));
  it('Annual mulai saat valid, selesai > 6 bulan → catatan Rules', () => expect(src('A1', '2024-06-10', '2024-12-20')).toEqual(['Rules Sec. 2.B.2.2.1 vs Nota Dinas 87/SVY/III/2020 poin 3']));
  it('Annual mulai saat suspend, withdrawn → masa suspend bisa diperpanjang', () => expect(src('A1', '2024-07-01', '2024-12-20')).toEqual(['Rules Sec. 2.B.4.5']));
  it('Renewal mulai setelah expiry, selesai ≤ 6 bulan → catatan ITS', () => expect(src('REN', '2028-04-01', '2028-05-01')).toEqual(['ITS Part A 1.3.5']));
  it('Renewal mulai saat berlaku, selesai expiry + 7 bulan → catatan Rules dan ITS', () => expect(src('REN', '2028-03-01', '2028-10-15')).toEqual(['Rules Sec. 2.B.2.2.1 vs Nota Dinas 87/SVY/III/2020 poin 4–5c', 'ITS Part A 1.3.4']));
});

describe('Intermediate lebih awal (ITS 3.B.1.2.3)', () => {
  const run = (st: string, co: string) => computeStatus({ ...BASE, sel: pick('INT'), startDate: st, compDate: co });
  it('selesai sebelum window start → anniversary bergeser dan ada catatan ITS 1.2.3', () => {
    const w = computeStatus({ ...BASE, sel: pick('INT'), startDate: '2027-01-01', compDate: '2027-01-05' }).win.INT!;
    const early = new Date(+w.start - 40 * 86400000).toISOString().slice(0, 10);
    const r = run(early, early);
    expect(r.shift?.shifted).toBe(true);
    expect(findDifferences(r).map((d) => d.source)).toContain('ITS Part A 1.2.3');
  });
  it('selesai di dalam window → anniversary tetap', () => expect(run('2027-01-01', '2027-01-05').shift?.shifted ?? false).toBe(false));
});
