import { describe, expect, it } from 'vitest';
import { MATERIAL_ITEMS, WELDING_ITEMS, itemsRequired, requirementLines, weldingItemsRequired } from '../lib/materialRules';

const item = (no: number, kind?: string) => MATERIAL_ITEMS.find((i) => i.no === no && (kind === undefined || i.kind === kind))!;

describe('requirementLines', () => {
  it('tipe A: satu baris per kolom yang terisi', () => {
    expect(requirementLines(item(1), 'A')).toEqual([
      { col: 'MP', code: 'V', who: 'BKI', notes: [] },
      { col: 'PC', code: 'V', who: 'BKI', notes: [] },
    ]);
  });
  it('kode X = BKI / IACS, nomor catatan ikut terbaca', () => {
    expect(requirementLines(item(1), 'B')).toEqual([{ col: 'PC', code: 'X', who: 'BKI / IACS', notes: [2] }]);
    expect(requirementLines(item(2), 'B')).toEqual([{ col: 'PC', code: 'V', who: 'BKI', notes: [1, 3] }]);
  });
  it('kode M = sertifikat manufaktur', () => {
    expect(requirementLines(item(32), 'C')).toEqual([
      { col: 'TA', code: 'V', who: 'BKI', notes: [6] },
      { col: 'PC', code: 'M', who: 'Sertifikat manufaktur', notes: [] },
    ]);
  });
  it('tipe D: teks syarat apa adanya; "M" dibaca sertifikat manufaktur; "-" kosong', () => {
    expect(requirementLines(item(1), 'D')).toEqual([{ col: null, code: null, who: item(1).D, notes: [] }]);
    expect(requirementLines(item(32), 'D')).toEqual([{ col: null, code: 'M', who: 'Sertifikat manufaktur', notes: [] }]);
    expect(requirementLines(item(2), 'D')).toEqual([]);
  });
  it('item yang tidak disyaratkan pada tipe itu menghasilkan daftar kosong', () => {
    expect(requirementLines(item(2), 'C')).toEqual([]);
  });
  it('item pengelasan membaca penyetujunya per tipe', () => {
    const wps = WELDING_ITEMS.find((i) => i.welding === 'wps')!;
    expect(requirementLines(wps, 'A')[0].who).toBe('Disetujui BKI');
    expect(requirementLines(wps, 'B')[0].who).toBe('Disetujui BKI/IACS');
    expect(requirementLines(wps, 'D')).toEqual([]);
  });
  it('setiap item yang disyaratkan menghasilkan minimal satu baris (konsisten dengan itemsRequired)', () => {
    for (const t of ['A', 'B', 'C', 'D'] as const) {
      for (const it of itemsRequired(t)) expect(requirementLines(it, t).length > 0).toBe(true);
      for (const it of weldingItemsRequired(t)) expect(requirementLines(it, t).length > 0).toBe(true);
    }
  });
});
