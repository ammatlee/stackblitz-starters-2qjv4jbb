import { describe, expect, it } from 'vitest';
import { ALL_DOC_ITEMS, planBulk, summarizeCert } from '../lib/newbuildingCertDocs';
import type { CertCtx, DocRow, DocStatus } from '../lib/newbuildingCertDocs';
import { DOC_CSV_HEAD, docsToCSV } from '../lib/newbuildingDocExport';

const TUG: CertCtx = { vesselType: 'Tugboat', propelled: true, loadLine: false, tipe: 'B' };
const rowsOf = (m: Record<string, { status: DocStatus; recv_date?: string | null; note?: string | null }>) =>
  new Map(Object.entries(m).map(([k, v]) => [k, { item_key: k, recv_date: null, note: null, ...v } as DocRow]));
const sumOf = (m: Record<string, { status: DocStatus; recv_date?: string | null; note?: string | null }> = {}) =>
  summarizeCert(TUG, { docRows: rowsOf(m), matRows: new Map(), interimDone: false });
const pick = (s: ReturnType<typeof sumOf>, keys: string[]) => s.items.filter((r) => keys.includes(r.item.key));

describe('Aksi massal', () => {
  it('Ada: tanggal lama dipertahankan, butir tanpa tanggal memakai hari ini', () => {
    const rows = rowsOf({ 'p.itp': { status: 'belum', recv_date: '2026-01-02' } });
    const s = sumOf();
    const plan = planBulk(pick(s, ['p.itp', 'p.keel']), 'ada', rows, '2026-12-03');
    expect(plan.changes.map((c) => [c.item.key, c.recv_date])).toEqual([['p.itp', '2026-01-02'], ['p.keel', '2026-12-03']]);
  });

  it('butir yang sudah berstatus itu dihitung "unchanged", bukan diubah ulang', () => {
    const rows = rowsOf({ 'p.itp': { status: 'ada', recv_date: '2026-01-02' } });
    const plan = planBulk(pick(sumOf(), ['p.itp', 'p.keel']), 'ada', rows, '2026-12-03');
    expect(plan.unchanged).toBe(1);
    expect(plan.changes).toHaveLength(1);
  });

  it('Menyusul dilewati untuk dokumen wajib Interim; boleh untuk yang boleh menyusul', () => {
    const plan = planBulk(pick(sumOf(), ['p.itp', 'p.keeldefl']), 'menyusul', new Map(), '2026-12-03');
    expect(plan.skipped).toBe(1);
    expect(plan.changes.map((c) => c.item.key)).toEqual(['p.keeldefl']);
    expect(plan.changes[0].recv_date).toBeNull();
  });

  it('butir turunan (otomatis) tidak pernah diubah massal', () => {
    const s = sumOf();
    const auto = s.items.filter((r) => r.auto);
    expect(auto.length).toBeGreaterThan(0);
    const plan = planBulk(auto, 'ada', new Map(), '2026-12-03');
    expect(plan.changes).toHaveLength(0);
    expect(plan.skipped).toBe(auto.length);
  });

  it('Belum / N/A menghapus tanggal diterima', () => {
    const rows = rowsOf({ 'p.itp': { status: 'ada', recv_date: '2026-01-02' } });
    const plan = planBulk(pick(sumOf(), ['p.itp']), 'tidak_ada', rows, '2026-12-03');
    expect(plan.changes[0]).toMatchObject({ status: 'tidak_ada', recv_date: null });
  });
});

describe('Ekspor CSV dokumen', () => {
  it('satu baris per butir, kepala kolom sesuai, dan N/A tidak dihitung', () => {
    const m = { 'p.itp': { status: 'ada' as const, recv_date: '2026-11-10', note: 'rev 2' }, 'p.keel': { status: 'tidak_ada' as const } };
    const s = sumOf(m);
    const csv = docsToCSV('KM Contoh', 'permanent', s.items, rowsOf(m));
    const lines = csv.replace(/^﻿/, '').trim().split('\r\n');
    expect(lines[0]).toBe('sep=;');
    expect(lines[3]).toBe(DOC_CSV_HEAD.join(';'));
    expect(lines).toHaveLength(4 + s.items.length);
    const itp = lines.find((l) => l.includes('Inspection and Test Plan'))!;
    expect(itp).toContain('Ada;10-11-2026;');
    expect(itp.endsWith(';rev 2')).toBe(true);
    expect(lines[2]).toContain(`dari ${s.items.length - 1}`);
    expect(ALL_DOC_ITEMS.length).toBeGreaterThan(0);
  });

  it('catatan berawalan rumus dinetralkan', () => {
    const m = { 'p.itp': { status: 'ada' as const, recv_date: '2026-11-10', note: '=HYPERLINK("x")' } };
    const csv = docsToCSV('=cmd', 'interim', sumOf(m).items, rowsOf(m));
    expect(csv).not.toMatch(/;=HYPERLINK/);
    expect(csv).not.toMatch(/: =cmd/);
  });
});
