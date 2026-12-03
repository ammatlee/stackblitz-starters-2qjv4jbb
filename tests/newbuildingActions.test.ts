import { describe, expect, it } from 'vitest';
import { actionItems } from '../lib/newbuildingActions';
import type { ActionInput } from '../lib/newbuildingActions';
import { summarizeCert } from '../lib/newbuildingCertDocs';
import type { CertCtx } from '../lib/newbuildingCertDocs';
import { summarizeFindings } from '../lib/newbuildingFindings';
import { summarizeSeaTrial } from '../lib/newbuildingSeaTrial';
import type { SeaRow, SeaStatus } from '../lib/newbuildingSeaTrial';
import { summarizeTankTests } from '../lib/newbuildingTankTests';

const TUG: CertCtx = { vesselType: 'Tugboat', propelled: true, loadLine: false, tipe: 'B' };
const TODAY = '2026-12-03';
const cert = () => summarizeCert(TUG, { docRows: new Map(), matRows: new Map(), interimDone: false });
const seaRow = (key: string, status: SeaStatus, extra: Partial<SeaRow> = {}): [string, SeaRow] => [key, { item_key: key, status, done_date: null, value: null, note: null, ...extra }];
const base = (over: Partial<ActionInput> = {}): ActionInput => ({ cert: null, due: null, findings: null, tank: null, sea: null, today: TODAY, ...over });

describe('Daftar Perlu tindakan', () => {
  it('kosong bila semua sumber belum terbaca atau bersih', () => {
    expect(actionItems(base())).toEqual([]);
    expect(
      actionItems(base({ cert: cert(), due: new Map(), findings: summarizeFindings([]), tank: summarizeTankTests([]), sea: summarizeSeaTrial(new Map([seaRow('anchor', 'selesai')])) })).filter((a) => a.id !== 'sea-na'),
    ).toEqual([]);
  });

  it('dokumen kurang yang lewat target masuk "doc-overdue"; yang sudah Ada tidak', () => {
    const c = cert();
    const [a, b] = c.items.filter((r) => !r.auto);
    const due = new Map<string, string | null>([[a.item.key, '2026-12-01'], [b.item.key, '2026-12-01']]);
    const withDone = summarizeCert(TUG, { docRows: new Map([[b.item.key, { status: 'ada' as const }]]), matRows: new Map(), interimDone: false });
    const out = actionItems(base({ cert: withDone, due }));
    const late = out.find((x) => x.id === 'doc-overdue')!;
    expect(late.level).toBe('high');
    expect(late.view).toBe('docs');
    expect(late.text.startsWith('1 dokumen melewati target')).toBe(true);
  });

  it('target dalam 7 hari masuk "doc-soon" (med); target jauh tidak masuk', () => {
    const c = cert();
    const [a, b] = c.items.filter((r) => !r.auto);
    const due = new Map<string, string | null>([[a.item.key, '2026-12-08'], [b.item.key, '2027-02-01']]);
    const out = actionItems(base({ cert: c, due }));
    expect(out.map((x) => x.id)).toEqual(['doc-soon']);
    expect(out[0].level).toBe('med');
  });

  it('tanpa data target tidak ada butir dokumen', () => {
    expect(actionItems(base({ cert: cert(), due: null }))).toEqual([]);
  });

  it('uji tangki tidak lulus dan temuan Open', () => {
    const out = actionItems(
      base({
        tank: summarizeTankTests([{ leak_status: 'tidak_lulus', struct_status: 'belum' }, { leak_status: 'lulus', struct_status: 'tidak_lulus' }, { leak_status: 'lulus', struct_status: 'lulus' }]),
        findings: summarizeFindings([{ item_key: null, status: 'open' }, { item_key: 'fabrication.fitup', status: 'closed' }]),
      }),
    );
    expect(out.map((x) => [x.id, x.view])).toEqual([['tank-failed', 'tank'], ['finding-open', 'finding']]);
    expect(out[0].text).toBe('2 kompartemen ada uji yang tidak lulus');
    expect(out[1].text).toBe('1 temuan Open');
  });

  it('sea trial: angka di luar acuan (high) dan N/A wajib tanpa alasan (med)', () => {
    const rows = new Map([seaRow('anchor', 'selesai', { value: 5 }), seaRow('astern', 'tidak_ada'), seaRow('steering', 'tidak_ada', { note: 'tidak ada' })]);
    const sea = summarizeSeaTrial(rows);
    expect(sea.outOfRange.map((i) => i.key)).toContain('anchor');
    expect(sea.naNoReason.map((i) => i.key)).toContain('astern');
    const out = actionItems(base({ sea }));
    expect(out.find((x) => x.id === 'sea-range')?.level).toBe('high');
    expect(out.find((x) => x.id === 'sea-na')?.level).toBe('med');
    expect(out.every((x) => x.view === 'seatrial')).toBe(true);
  });

  it('urutan: yang sudah bermasalah (high) selalu di atas yang med', () => {
    const c = cert();
    const [a, b] = c.items.filter((r) => !r.auto);
    const due = new Map<string, string | null>([[a.item.key, '2026-12-08'], [b.item.key, '2026-11-20']]);
    const out = actionItems(
      base({
        cert: c,
        due,
        findings: summarizeFindings([{ item_key: null, status: 'open' }]),
        tank: summarizeTankTests([{ leak_status: 'tidak_lulus', struct_status: 'belum' }]),
      }),
    );
    const levels = out.map((x) => x.level);
    expect(levels).toEqual([...levels].sort((x, y) => (x === y ? 0 : x === 'high' ? -1 : 1)));
    expect(out.map((x) => x.id)).toEqual(['doc-overdue', 'tank-failed', 'finding-open', 'doc-soon']);
  });
});
