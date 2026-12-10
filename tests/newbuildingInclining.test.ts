import { describe, expect, it } from 'vitest';
import { INCLINING_ITEMS, INCLINING_STAGE_ITEM, INCL_GROUPS, evalInclMeasure, inclCriteriaOf, summarizeInclining } from '../lib/newbuildingInclining';
import type { InclRow, InclStatus } from '../lib/newbuildingInclining';
import { NB_TABS } from '../components/newbuilding/NbTabs';
import { STAGES, stageItemKey } from '../lib/newbuildingStages';

const row = (key: string, status: InclStatus, extra: Partial<InclRow> = {}): [string, InclRow] => [key, { item_key: key, status, done_date: null, value: null, note: null, ...extra }];
const byKey = (k: string) => INCLINING_ITEMS.find((i) => i.key === k)!;

describe('Katalog inclining test (BKI R-31)', () => {
  it('kunci item unik dan tiap item punya grup yang dikenal', () => {
    const keys = INCLINING_ITEMS.map((i) => i.key);
    expect(new Set(keys).size).toBe(keys.length);
    const groups = new Set(INCL_GROUPS.map((g) => g.key));
    for (const it of INCLINING_ITEMS) expect(groups.has(it.group)).toBe(true);
  });

  it('angka acuan sesuai teks R-31', () => {
    expect(byKey('missing').measure).toMatchObject({ op: '<=', limit: 2 }); // 2.2.1
    expect(byKey('surplus').measure).toMatchObject({ op: '<=', limit: 4 }); // 2.2.1
    expect(byKey('heel_min').measure).toMatchObject({ op: '>=', limit: 1 }); // 2.5.3
    expect(byKey('heel_max').measure).toMatchObject({ op: '<=', limit: 4 }); // 2.5.3
    expect(byKey('w_count').measure).toMatchObject({ op: '>=', limit: 4 }); // 2.5.4
    expect(byKey('devices').measure).toMatchObject({ op: '>=', limit: 2 }); // 2.6.1
    expect(byKey('deflect').measure).toMatchObject({ op: '>=', limit: 15 }); // 2.6.1
    expect(byKey('upright').measure).toMatchObject({ op: '<=', limit: 0.5 }); // 2.7.1
    expect(byKey('gm').measure).toMatchObject({ op: '>=', limit: 0.2 }); // 2.7.3
  });

  it('evalInclMeasure: batas inklusif, kosong = tanpa penilaian', () => {
    expect(evalInclMeasure(byKey('missing'), 2)).toBe('ok');
    expect(evalInclMeasure(byKey('missing'), 2.01)).toBe('luar');
    expect(evalInclMeasure(byKey('gm'), 0.2)).toBe('ok');
    expect(evalInclMeasure(byKey('gm'), 0.19)).toBe('luar');
    expect(evalInclMeasure(byKey('gm'), null)).toBeNull();
    expect(evalInclMeasure(byKey('solid'), 5)).toBeNull();
  });

  it('Table 1 memuat empat dan enam beban, sembilan pemindahan masing-masing', () => {
    const c = inclCriteriaOf(byKey('shift'))!;
    expect(c.source).toBe('bkiInclining');
    const rows = c.groups[0].rows;
    expect(rows.filter((r) => r.param.startsWith('Empat'))).toHaveLength(9);
    expect(rows.filter((r) => r.param.startsWith('Enam'))).toHaveLength(9);
  });
});

describe('summarizeInclining', () => {
  it('tanpa data: semua belum, progress 0', () => {
    const s = summarizeInclining(new Map());
    expect(s.progress).toMatchObject({ total: INCLINING_ITEMS.length, done: 0, pct: 0 });
    expect(s.progress.missing).toHaveLength(INCLINING_ITEMS.length);
  });

  it('N/A tidak dihitung ke total; N/A wajib tanpa alasan ditandai, item "jika ada" tidak', () => {
    const s = summarizeInclining(new Map([row('solid', 'selesai'), row('ballast', 'tidak_ada'), row('gangway', 'tidak_ada'), row('safe', 'tidak_ada', { note: 'disetujui BKI' })]));
    expect(s.progress.total).toBe(INCLINING_ITEMS.length - 3);
    expect(s.progress.done).toBe(1);
    expect(s.naNoReason.map((i) => i.key)).toEqual(['gangway']);
  });

  it('angka di luar acuan terdaftar; yang N/A diabaikan', () => {
    const s = summarizeInclining(new Map([row('gm', 'selesai', { value: 0.1 }), row('missing', 'selesai', { value: 1.5 }), row('heel_max', 'tidak_ada', { value: 9 })]));
    expect(s.outOfRange.map((i) => i.key)).toEqual(['gm']);
  });
});

describe('Item Inclining di Tahapan 3D', () => {
  it('ada di tahap commissioning dan kuncinya sama dengan INCLINING_STAGE_ITEM', () => {
    const st = STAGES.find((s) => s.key === 'commissioning')!;
    expect(st.items.some((i) => stageItemKey(st, i) === INCLINING_STAGE_ITEM)).toBe(true);
  });
  it('punya tab di bar pelacak (satu tab untuk setiap layar proyek)', () => {
    expect(NB_TABS.some((t) => t.view === 'inclining')).toBe(true);
  });
});
