import { describe, expect, it } from 'vitest';
import { VISIT_PRESET_ITEMS, appendVisitItem, duplicateVisit, nowHM, visitItemSuggestions, visitWarnings } from '../lib/visitHelpers';

const v = (id: string, act: string, extra: Partial<{ ds: string; ts: string; de: string; te: string; place: string }> = {}) => ({
  id, ds: '2026-12-02', ts: '09:00', de: '2026-12-02', te: '12:00', place: 'Manggis', act, ...extra,
});

describe('visitItemSuggestions', () => {
  it('riwayat dari kunjungan lain didahulukan (paling sering dulu), lalu item umum, tanpa yang sudah ada', () => {
    const list = [v('a', 'Cek A\nCek B'), v('b', 'cek b\nCek C'), v('c', 'Final check')];
    const s = visitItemSuggestions(list, 'c');
    expect(s.slice(0, 3)).toEqual(['Cek B', 'Cek A', 'Cek C']);
    expect(s).not.toContain('Final check');
    expect(s.length).toBeLessThanOrEqual(6);
  });
  it('tanpa riwayat memakai item umum', () => {
    expect(visitItemSuggestions([v('a', '')], 'a', 10)).toEqual(VISIT_PRESET_ITEMS);
  });
});

describe('appendVisitItem', () => {
  it('menambah baris baru dan tidak menggandakan (abaikan huruf besar/kecil dan spasi)', () => {
    expect(appendVisitItem('', 'Function test')).toBe('Function test');
    expect(appendVisitItem('Cek A\n', 'Function test')).toBe('Cek A\nFunction test');
    expect(appendVisitItem('Cek A\nfunction  test', 'Function test')).toBe('Cek A\nfunction  test');
  });
});

describe('duplicateVisit & nowHM', () => {
  it('salinan: id dan tanggal baru, isi lain sama, belum di web BKI', () => {
    const d = duplicateVisit({ ...v('a', 'Cek'), stage: 'On Progress', surveyor: 'Budi', sent: true }, 'z', '2026-12-09');
    expect(d).toMatchObject({ id: 'z', ds: '2026-12-09', de: '2026-12-09', ts: '09:00', place: 'Manggis', act: 'Cek', surveyor: 'Budi', sent: false });
  });
  it('jam berformat HH:MM dua digit', () => {
    expect(nowHM(new Date(2026, 11, 8, 7, 5))).toBe('07:05');
  });
});

describe('visitWarnings', () => {
  it('menyebut isian yang kosong menurut urutan tanggal', () => {
    const w = visitWarnings([v('b', 'Cek', { ds: '2026-12-05', de: '2026-12-05' }), v('a', '', { ts: '', te: '', place: '' })]);
    expect(w).toEqual(['Kunjungan 1: jam, tempat, item pemeriksaan']);
  });
  it('memperingatkan tanggal selesai sebelum tanggal mulai dan jam pada hari yang sama', () => {
    expect(visitWarnings([v('a', 'Cek', { ds: '2026-12-05', de: '2026-12-04' })])).toEqual([
      'Kunjungan 1: tanggal selesai sebelum tanggal mulai',
    ]);
    expect(visitWarnings([v('a', 'Cek', { ds: '2026-12-05', de: '2026-12-05', ts: '10:00', te: '09:00' })])).toEqual([
      'Kunjungan 1: jam selesai tidak setelah jam mulai',
    ]);
  });
  it('memperingatkan tanggal dan jam yang tidak valid', () => {
    expect(visitWarnings([v('a', 'Cek', { ds: '2026-02-30', de: '2026-02-30', ts: '25:00', te: '09:00' })])).toEqual([
      'Kunjungan 1: tanggal mulai tidak valid, tanggal selesai tidak valid, jam tidak valid',
    ]);
  });
  it('lengkap = tanpa peringatan; lebih dari sehari tidak dibandingkan jamnya', () => {
    expect(visitWarnings([v('a', 'Cek')])).toEqual([]);
    expect(visitWarnings([v('a', 'Cek', { de: '2026-12-03', ts: '15:00', te: '09:00' })])).toEqual([]);
  });
});
