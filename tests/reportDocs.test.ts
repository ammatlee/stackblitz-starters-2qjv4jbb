import { describe, expect, it } from 'vitest';
import {
  ATT_BY_COL, ATT_CONFIRM, ATT_GENERAL, ATT_OTHER, ATT_TESTS, CATEGORIES, CATEGORY_OF_TYPE, COLS, COL_OF_SURVEY, SPECIAL,
  categoryOfType, formsFor,
} from '../lib/reportDocs';
import type { Att, Col } from '../lib/reportDocs';

const COL_KEYS = COLS.map((c) => c.key);
const CAT_IDS = CATEGORIES.map((c) => c.id);

describe('reportDocs — data checklist laporan survey', () => {
  it('kolom survey: tujuh kolom, tanpa duplikat', () => {
    expect(COL_KEYS).toEqual(['AS', 'IS', 'SS', 'DS', 'PS', 'EC', 'OS']);
    expect(new Set(COL_KEYS).size).toBe(COL_KEYS.length);
  });

  it('semua jenis survey di aplikasi dipetakan ke kolom yang ada di standar', () => {
    for (const [k, col] of Object.entries(COL_OF_SURVEY)) expect(COL_KEYS).toContain(col);
    expect(COL_OF_SURVEY.REN).toBe('SS');
    expect(COL_OF_SURVEY.A1).toBe('AS');
    expect(COL_OF_SURVEY.PS).toBe('PS');
  });

  it('kategori: sembilan, id berurutan 1-9 dan unik', () => {
    expect(CAT_IDS).toEqual(['1', '2', '3', '4', '5', '6', '7', '8', '9']);
  });

  it('jenis kapal → kategori selalu menunjuk kategori yang ada (atau null bila belum ada tabelnya)', () => {
    for (const [type, cat] of Object.entries(CATEGORY_OF_TYPE)) {
      if (cat !== null) expect(CAT_IDS).toContain(cat);
      expect(categoryOfType(type)).toBe(cat); // pencarian langsung konsisten dengan tabelnya
    }
  });

  it('categoryOfType: kosong/tak dikenal = null; kata kunci dikenali', () => {
    expect(categoryOfType(null)).toBeNull();
    expect(categoryOfType(undefined)).toBeNull();
    expect(categoryOfType('')).toBeNull();
    expect(categoryOfType('Jenis Kapal Yang Tidak Ada')).toBeNull();
    expect(categoryOfType('Tugboat')).toBe('3');
    expect(categoryOfType('Pontoon')).toBe('1');
    expect(categoryOfType('Barge')).toBe('2');
  });

  it('Pontoon: tidak punya form Intermediate maupun Propeller Shaft; selaras dengan penanda noIS/noPS', () => {
    for (const c of CATEGORIES) {
      if (c.noIS) expect(formsFor(c.id, 'IS').main).toEqual([]);
      if (c.noPS) expect(formsFor(c.id, 'PS').main).toEqual([]);
    }
    expect(CATEGORIES.find((c) => c.id === '1')?.noIS).toBe(true);
    expect(CATEGORIES.find((c) => c.id === '3')?.noIS).toBe(false);
  });

  it('kategori selain Pontoon: Survey Report, Statement of Survey, dan Lampiran Foto wajib di setiap kolom', () => {
    for (const c of CATEGORIES) {
      if (c.id === '1') continue;
      for (const col of COL_KEYS) {
        const codes = formsFor(c.id, col).main.map((f) => f.code);
        for (const must of ['F21.3.01', 'F21.3.57', 'F21.3.63']) expect(codes).toContain(must);
      }
    }
  });

  it('formsFor: tiap form hanya muncul di kolom yang tercantum, kode tidak ganda dalam satu daftar', () => {
    for (const c of CAT_IDS) {
      for (const col of COL_KEYS as Col[]) {
        const { main, extra } = formsFor(c, col);
        for (const f of [...main, ...extra]) expect(f.on).toContain(col);
        const codes = [...main, ...extra].map((f) => f.code);
        expect(new Set(codes).size).toBe(codes.length);
      }
    }
  });

  it('contoh: Survey Report ada untuk Annual kapal tunda; Class Survey Report poros hanya di SS dan PS', () => {
    expect(formsFor('3', 'AS').main.map((f) => f.code)).toContain('F21.3.01');
    const shaft = COL_KEYS.filter((c) => formsFor('3', c).main.some((f) => f.code === 'F21.3.06'));
    expect(shaft).toEqual(['SS', 'PS']);
  });

  it('form tambahan tidak bocor ke kategori yang tidak membutuhkannya (Pontoon dan Landing craft tanpa form tambahan)', () => {
    for (const col of COL_KEYS) {
      expect(formsFor('1', col).extra).toEqual([]);
      expect(formsFor('7', col).extra).toEqual([]);
    }
  });

  it('kategori tak dikenal: tidak error, hanya form utama lengkap tanpa tambahan', () => {
    const r = formsFor('99', 'AS');
    expect(r.extra).toEqual([]);
    expect(r.main.length).toBeGreaterThan(0);
  });
});

describe('reportDocs — dokumen lampiran pendukung', () => {
  const groups: [string, Att[]][] = [
    ['ATT_GENERAL', ATT_GENERAL],
    ['ATT_CONFIRM', ATT_CONFIRM],
    ['ATT_TESTS', ATT_TESTS],
    ['ATT_OTHER', ATT_OTHER],
    ...Object.entries(ATT_BY_COL).map(([k, v]) => ['ATT_BY_COL.' + k, v as Att[]] as [string, Att[]]),
    ...SPECIAL.map((g) => ['SPECIAL.' + g.id, g.items] as [string, Att[]]),
  ];

  it('ATT_BY_COL hanya memakai kolom yang ada', () => {
    for (const k of Object.keys(ATT_BY_COL)) expect(COL_KEYS).toContain(k);
  });

  it('setiap butir punya id dan label berisi; id tidak ganda di dalam satu daftar', () => {
    for (const [name, list] of groups) {
      const ids = list.map((a) => a.id);
      if (name !== 'ATT_BY_COL.AS' && name !== 'ATT_BY_COL.EC' && name !== 'ATT_BY_COL.OS') expect(list.length).toBeGreaterThan(0); // AS/EC/OS memang tidak punya lampiran khusus
      for (const a of list) {
        expect(a.id.trim().length).toBeGreaterThan(0);
        expect(a.label.trim().length).toBeGreaterThan(0);
      }
      expect(new Set(ids).size).toBe(ids.length);
      if (new Set(ids).size !== ids.length) throw new Error('id ganda di ' + name);
    }
  });

  it('id yang sama di beberapa kolom (mis. IS dan SS) harus berlabel sama, karena daftar digabung menurut id', () => {
    const byId = new Map<string, Set<string>>();
    for (const list of Object.values(ATT_BY_COL)) for (const a of (list ?? []) as Att[]) byId.set(a.id, (byId.get(a.id) ?? new Set<string>()).add(a.label));
    for (const [id, labels] of Array.from(byId.entries())) {
      if (labels.size > 1) throw new Error('id "' + id + '" punya label berbeda antar kolom: ' + Array.from(labels).join(' / '));
    }
  });

  it('butir umum tidak bentrok id dengan butir per kolom (keduanya digabung dalam satu daftar)', () => {
    const general = new Set(ATT_GENERAL.map((a) => a.id));
    for (const list of Object.values(ATT_BY_COL)) for (const a of (list ?? []) as Att[]) expect(general.has(a.id)).toBe(false);
  });

  it('butir khusus kapal tanpa penggerak punya keterangannya (condNp) yang tidak kosong', () => {
    for (const [, list] of groups) for (const a of list) if (a.condNp !== undefined) expect(a.condNp.trim().length).toBeGreaterThan(0);
  });

  it('kelompok khusus: id dan judul unik', () => {
    const ids = SPECIAL.map((g) => g.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const g of SPECIAL) expect(g.title.trim().length).toBeGreaterThan(0);
  });
});
