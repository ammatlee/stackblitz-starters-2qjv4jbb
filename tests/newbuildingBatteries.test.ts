import { describe, expect, it } from 'vitest';
import { addMonthsIso, dueDate, dueState, emptyBattery, missingFields, summarizeBatteries, ventilation } from '../lib/newbuildingBatteries';
import { parseRoute } from '../lib/newbuildingRoute';
import { NB_TABLES } from '../lib/restoreNbTables';

const b = (x: Partial<ReturnType<typeof emptyBattery>>) => ({ ...emptyBattery('a'), ...x });

describe('daftar baterai (Vol.IV Sec. 2 C.8)', () => {
  it('butir wajib berbeda untuk baterai terpasang dan cadangan', () => {
    expect(missingFields(b({}))).toContain('siklus perawatan/ganti');
    expect(missingFields(b({ is_spare: true }))).toContain('shelf life');
    expect(missingFields(b({ type_name: 'x', voltage: 24, capacity_ah: 200, location: 'l', served: 's', cycle_months: 12, last_date: '2026-01-01' }))).toEqual([]);
  });
  it('tambah bulan menjepit akhir bulan', () => {
    expect(addMonthsIso('2026-01-31', 1)).toBe('2026-02-28');
    expect(addMonthsIso('2026-11-15', 3)).toBe('2027-02-15');
  });
  it('jatuh tempo dan statusnya', () => {
    const x = b({ last_date: '2026-01-10', cycle_months: 12 });
    expect(dueDate(x)).toBe('2027-01-10');
    expect(dueState(x, '2026-12-22')).toBe('dekat');
    expect(dueState(x, '2027-01-11')).toBe('lewat');
    expect(dueState(x, '2026-06-01')).toBe('aman');
    expect(dueState(b({}), '2026-06-01')).toBe('belum');
    expect(dueDate(b({ is_spare: true, mfg_date: '2026-03-01', shelf_months: 6, last_date: '2026-05-01', cycle_months: 1 }))).toBe('2026-09-01');
  });
  it('ventilasi: 110·I·n, VRLA 25 %, hanya di atas 2 kW', () => {
    const x = { charge_kw: 3, cells: 12, charge_a: 40 };
    expect(ventilation(b({ ...x, kind: 'vented' }))).toMatchObject({ status: 'ok', litersPerHour: 52800 });
    expect(ventilation(b({ ...x, kind: 'vrla' }))).toMatchObject({ status: 'ok', litersPerHour: 13200 });
    expect(ventilation(b({ ...x, kind: 'vented', charge_kw: 2 })).status).toBe('tidak_berlaku');
    expect(ventilation(b({ kind: 'vented', charge_kw: 3 })).status).toBe('kurang_data');
    expect(ventilation(b({ ...x, kind: 'lain' })).status).toBe('tidak_berlaku');
  });
  it('ringkasan, rute, dan pemulihan cadangan mengenal fitur ini', () => {
    expect(summarizeBatteries([b({ last_date: '2025-01-01', cycle_months: 1 })], '2026-12-22')).toEqual({ total: 1, incomplete: 1, overdue: 1, soon: 0 });
    expect(parseRoute('?p=1&v=battery').view).toBe('battery');
    expect(NB_TABLES).toContain('nb_batteries');
  });
});
