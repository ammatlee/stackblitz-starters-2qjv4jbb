import { describe, it, expect } from 'vitest';
import { computeStatus } from '../lib/classValidity/statusCalc';
import { nearbySurveys, nearbySummary } from '../lib/classValidity/nearbySurveys';
import { parseD } from '../lib/classValidity/dateUtils';
import type { Sel, SurveyKey } from '../lib/classValidity/surveyRules';

const NONE: Sel = { A1: false, A2: false, A3: false, A4: false, A5: false, INT: false, D1: false, REN: false, PS: false };
const sel = (...k: SurveyKey[]): Sel => k.reduce((s, x) => ({ ...s, [x]: true }), { ...NONE });
const D = (s: string) => parseD(s)!;

/** Kapal rekaan: expiry 15 Mar 2028; Annual 1–2 dan Intermediate sudah selesai, Docking terakhir 1 Jun 2025. */
const info = { nextAnniv: '2026-03-15', annCount: 2, intDone: true, dock1Done: false, shaftDone: false, lastDock: '2025-06-01', shaftDue: '2028-03-15' };
const calc = (s: Sel, start: string) =>
  computeStatus({ expiry: '2028-03-15', startDate: start, compDate: start, extension: '', yearBuilt: '2010', vType: 'General Cargo', annivD: null, annivM: null, sel: s, recDue: '', recDone: '', recAssess: '', lastNo: 3, statusInfo: info });
const run = (s: Sel, ref: string, candidates: SurveyKey[], extra: Partial<Parameters<typeof nearbySurveys>[0]> = {}) =>
  nearbySurveys({ win: calc(s, ref).win, sel: s, candidates, ref: D(ref), ...extra });

describe('nearbySurveys — hanya yang sudah lewat / dalam window', () => {
  it('Annual 3 dikerjakan 21.10.2026: Annual 4 (window mulai 15.12.2026) belum masuk window → TIDAK diingatkan', () => {
    expect(run(sel('A3'), '2026-10-21', ['A4', 'A5'])).toHaveLength(0);
  });
  it('Annual 3 dikerjakan 20.12.2026: window Annual 4 sudah terbuka → diingatkan (inWindow)', () => {
    const r = run(sel('A3'), '2026-12-20', ['A4']);
    expect(r).toHaveLength(1);
    expect(r[0]).toMatchObject({ key: 'A4', level: 'inWindow', days: 177 });
  });
  it('survei yang window-nya sudah lewat dan belum dipilih → overdue, diurut di atas inWindow', () => {
    const r = run(sel('A3'), '2026-12-20', ['A4', 'A2']);
    expect(r.map((x) => x.key + ':' + x.level)).toEqual(['A2:overdue', 'A4:inWindow']);
  });
  it('tepat di hari window start dan window end masih dihitung dalam window', () => {
    expect(run(sel('A3'), '2026-12-15', ['A4'])[0].level).toBe('inWindow');
    expect(run(sel('A3'), '2027-06-15', ['A4'])[0]).toMatchObject({ level: 'inWindow', days: 0 });
    expect(run(sel('A3'), '2027-06-16', ['A4'])[0].level).toBe('overdue');
  });
});

describe('nearbySurveys — aturan khusus', () => {
  it('Intermediate tidak diingatkan bila Renewal dipilih (dan sebaliknya)', () => {
    expect(run(sel('REN'), '2027-12-01', ['INT'])).toHaveLength(0);
    expect(run(sel('INT'), '2027-12-01', ['REN'])).toHaveLength(0);
  });
  it('Annual tidak direkomendasikan terpisah bila Intermediate atau Renewal sudah dipilih karena scope Annual sudah tercakup', () => {
    expect(run(sel('INT'), '2026-12-20', ['A4'])).toHaveLength(0);
    expect(run(sel('REN'), '2026-12-20', ['A4'])).toHaveLength(0);
  });
  it('survei yang sudah dicentang tidak diingatkan', () => expect(run(sel('A3'), '2026-12-20', ['A3'])).toHaveLength(0));
  it('survei di daftar skip (sudah terlewat otomatis / reinstatement) tidak diulang', () => {
    expect(run(sel('A3'), '2026-12-20', ['A2', 'A4'], { skip: ['A2'] }).map((x) => x.key)).toEqual(['A4']);
  });
  it('Propeller Shaft: lebih dari 3 bulan sebelum jatuh tempo → tidak; ≤ 3 bulan → inWindow; lewat → overdue', () => {
    const due = D('2028-03-15');
    expect(run(sel('A4'), '2027-11-20', ['PS'], { shaftDue: due })).toHaveLength(0);
    expect(run(sel('A4'), '2028-01-10', ['PS'], { shaftDue: due })[0]).toMatchObject({ key: 'PS', level: 'inWindow', days: 65 });
    expect(run(sel('A4'), '2028-04-10', ['PS'], { shaftDue: due })[0]).toMatchObject({ key: 'PS', level: 'overdue', days: 26 });
  });
  it('tanpa data window / jatuh tempo poros → tidak ada pengingat', () => {
    expect(nearbySurveys({ win: {}, sel: sel('A1'), candidates: ['A2', 'PS'], ref: D('2026-12-20') })).toHaveLength(0);
  });
});

describe('nearbySummary', () => {
  it('kosong bila tidak ada pengingat', () => expect(nearbySummary([])).toBe(''));
  it('mengelompokkan per tingkat', () => {
    const r = run(sel('A3'), '2026-12-20', ['A4', 'A2']);
    expect(nearbySummary(r)).toBe('Sudah lewat window: Annual Year 2 · Sedang dalam window: Annual Year 4');
  });
});
