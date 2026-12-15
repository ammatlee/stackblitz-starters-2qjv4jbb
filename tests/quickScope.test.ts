import { describe, it, expect } from 'vitest';
import { quickScope, quickSel } from '../lib/classValidity/quickScope';
import { computeStatus } from '../lib/classValidity/statusCalc';

const base = { vType: 'General Cargo', age: 12, rnPick: null, picked: {}, propelled: true };

describe('quickScope — scope tanpa agenda', () => {
  it('tanpa survei dipilih: tidak ada scope aktif', () => {
    expect(Object.values(quickScope(base).active).some(Boolean)).toBe(false);
  });
  it('Annual saja: hanya annual aktif', () => {
    const a = quickScope({ ...base, picked: { ANN: true } }).active;
    expect(a).toEqual({ annual: true, inter: false, renewal: false, docking: false, shaft: false, machinery: false });
  });
  it('Renewal mengaktifkan annual, docking, mesin; umur 12 → Renewal III', () => {
    const A = quickScope({ ...base, picked: { REN: true } });
    expect(A.active).toMatchObject({ annual: true, renewal: true, docking: true, machinery: true, inter: false });
    expect(A.age).toBe(12);
    expect(A.rn).toBe(3);
  });
  it('sama dengan computeStatus agenda biasa (umur dan nomor Renewal)', () => {
    const full = computeStatus({ vType: 'General Cargo', expiry: '2030-03-01', startDate: '', compDate: '', extension: '', yearBuilt: '2018', annivD: null, annivM: null, sel: quickSel({ REN: true }, true), recDue: '', recDone: '', recAssess: '', lastNo: null, statusInfo: null });
    const q = quickScope({ ...base, age: full.age, picked: { REN: true } });
    expect(q.age).toBe(full.age);
    expect(q.rn).toBe(full.rn);
    expect(q.active).toEqual(full.active);
  });
  it('nomor Renewal manual menang atas umur (termasuk lebih kecil)', () => {
    expect(quickScope({ ...base, age: 22, rnPick: 2, picked: { REN: true } }).rn).toBe(2);
    expect(quickScope({ ...base, age: 4, rnPick: 4, picked: { REN: true } }).rn).toBe(4);
  });
  it('tanpa umur dan tanpa nomor: rn null (UI meminta isian)', () => {
    const A = quickScope({ ...base, age: null, picked: { REN: true } });
    expect(A.age).toBeNull();
    expect(A.rn).toBeNull();
  });
  it('umur 0, negatif, atau bukan angka dianggap belum diisi', () => {
    for (const age of [0, -3, NaN]) expect(quickScope({ ...base, age, picked: { REN: true } }).age).toBeNull();
  });
  it('Propeller Shaft diabaikan untuk kapal tanpa penggerak', () => {
    expect(quickSel({ PS: true }, false).PS).toBe(false);
    expect(quickScope({ ...base, vType: 'Barge', propelled: false, picked: { PS: true } }).active.shaft).toBe(false);
    expect(quickScope({ ...base, picked: { PS: true } }).active.shaft).toBe(true);
  });
  it('Intermediate mengaktifkan annual dan inter', () => {
    expect(quickScope({ ...base, picked: { INT: true } }).active).toMatchObject({ annual: true, inter: true, renewal: false });
  });
});
