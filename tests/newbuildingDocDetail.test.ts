import { describe, expect, it } from 'vitest';
import { dueState, dueSummary, dueText, missingListText, planBulkMeta, safeLink, summarizeCert } from '../lib/newbuildingCertDocs';
import type { CertCtx, DocRow, DocStatus } from '../lib/newbuildingCertDocs';
import { docsToCSV } from '../lib/newbuildingDocExport';
import { projectOverview } from '../lib/newbuildingOverview';

const TUG: CertCtx = { vesselType: 'Tugboat', propelled: true, loadLine: false, tipe: 'B' };
type Seed = Record<string, Partial<DocRow> & { status: DocStatus }>;
const rowsOf = (m: Seed) => new Map(Object.entries(m).map(([k, v]) => [k, { item_key: k, recv_date: null, note: null, ...v } as DocRow]));
const sumOf = (m: Seed = {}) => summarizeCert(TUG, { docRows: rowsOf(m), matRows: new Map(), interimDone: false });
const pick = (s: ReturnType<typeof sumOf>, keys: string[]) => s.items.filter((r) => keys.includes(r.item.key));

describe('Tautan dokumen', () => {
  it('hanya http(s) yang diterima', () => {
    expect(safeLink('https://drive.example.com/file?id=1')).toBe('https://drive.example.com/file?id=1');
    expect(safeLink('  http://a.co  ')).toBe('http://a.co/');
    for (const bad of ['javascript:alert(1)', 'data:text/html,x', 'ftp://x', 'file:///etc/passwd', 'a.co/x', '', '   ', null, undefined]) expect(safeLink(bad)).toBeNull();
    expect(safeLink('https://a.co/' + 'x'.repeat(2001))).toBeNull();
  });
});

describe('Target tanggal', () => {
  it('terlambat bila sebelum hari ini; segera dalam 7 hari (termasuk hari ini); selebihnya ok', () => {
    expect(dueState('2026-12-02', '2026-12-03')).toBe('terlambat');
    expect(dueState('2026-12-03', '2026-12-03')).toBe('segera');
    expect(dueState('2026-12-10', '2026-12-03')).toBe('segera');
    expect(dueState('2026-12-11', '2026-12-03')).toBe('ok');
    expect(dueState(null, '2026-12-03')).toBeNull();
    expect(dueState('bukan-tanggal', '2026-12-03')).toBeNull();
  });

  it('batas bulan dan tahun dihitung benar', () => {
    expect(dueState('2027-01-01', '2026-12-31')).toBe('segera');
    expect(dueState('2026-12-31', '2027-01-01')).toBe('terlambat');
  });

  it('ringkasan hanya menghitung dokumen yang masih kurang', () => {
    const s = sumOf({ 'p.itp': { status: 'ada' }, 'p.keeldefl': { status: 'menyusul' } });
    const due = new Map<string, string | null>([['p.itp', '2026-12-01'], ['p.keeldefl', '2026-12-01'], ['p.kickoff', '2026-12-05'], ['p.keel', '2027-03-01']]);
    expect(dueSummary(s.items, due, '2026-12-03')).toEqual({ overdue: 1, soon: 1 });
  });

  it('kalimat kartu proyek', () => {
    expect(dueText({ overdue: 2, soon: 1 })).toBe('Target dokumen: 2 terlambat, 1 jatuh tempo dalam 7 hari');
    expect(dueText({ overdue: 0, soon: 3 })).toBe('Target dokumen: 3 jatuh tempo dalam 7 hari');
    expect(dueText({ overdue: 0, soon: 0 })).toBe('');
  });

  it('kartu proyek: docDue null bila target tidak terbaca; terisi bila ada', () => {
    const input = { vesselType: 'Tugboat', propelled: true, tipe: 'B' as const, fpAbove60: null, override: null };
    const certRows = { docRows: new Map([['p.itp', { status: 'ada' as const }]]), matRows: new Map() };
    expect(projectOverview(input, new Map(), new Map(), certRows).docDue).toBeNull();
    expect(projectOverview(input, new Map(), new Map(), certRows, new Map([['p.keel', '2026-12-01']]), '2026-12-03').docDue).toEqual({ overdue: 1, soon: 0 });
    expect(projectOverview(input, new Map(), new Map(), { docRows: null, matRows: null }, new Map(), '2026-12-03').docDue).toBeNull();
  });
});

describe('Daftar kekurangan dengan rincian', () => {
  it('tanpa rincian: teks sama seperti sebelumnya (tidak ada "PER PIHAK")', () => {
    const t = missingListText('X', sumOf({ 'p.keeldefl': { status: 'menyusul' } }));
    expect(t).not.toMatch(/PER PIHAK/);
    expect(t).toContain('- Keel deflection report (menyusul)');
  });

  it('target tanggal ikut ditulis, dan daftar diulang per pihak (huruf besar/kecil disatukan)', () => {
    const m: Seed = {
      'p.keeldefl': { status: 'menyusul', pihak: 'Galangan', due_date: '2026-12-10' },
      'p.laut': { status: 'belum', pihak: 'galangan' },
      'p.builder': { status: 'belum', pihak: 'Galangan' },
      'p.kickoff': { status: 'belum', pihak: 'Owner' },
    };
    const t = missingListText('X', sumOf(m), rowsOf(m));
    expect(t).toContain('- Keel deflection report (menyusul, target 10/12/2026)');
    const per = t.split('PER PIHAK:')[1];
    expect(per).toMatch(/Galangan \(3\):/); // penulisan terbanyak dipakai
    expect(per).not.toMatch(/\ngalangan \(/);
    expect(per).toMatch(/Owner \(1\):/);
    expect(per.lastIndexOf('Belum ditentukan')).toBeGreaterThan(per.indexOf('Owner (1)'));
  });

  it('butir yang sudah Ada tidak muncul walau punya pihak', () => {
    const m: Seed = { 'p.itp': { status: 'ada', pihak: 'Galangan' }, 'p.kickoff': { status: 'belum', pihak: 'Galangan' } };
    const per = missingListText('X', sumOf(m), rowsOf(m)).split('PER PIHAK:')[1];
    expect(per).toMatch(/Galangan \(1\):/);
    expect(per).not.toMatch(/Inspection and Test Plan/);
  });
});

describe('Aksi massal: penanggung jawab dan target', () => {
  it('hanya dokumen yang masih kurang; Ada, N/A, dan otomatis dilewati; yang sudah sama tidak diubah', () => {
    const m: Seed = { 'p.itp': { status: 'ada' }, 'p.keel': { status: 'tidak_ada' }, 'p.launch': { status: 'belum', pihak: 'Galangan' } };
    const s = sumOf(m);
    const chosen = [...pick(s, ['p.itp', 'p.keel', 'p.launch', 'p.kickoff', 'p.builder']), ...s.items.filter((r) => r.auto)];
    const plan = planBulkMeta(chosen, { pihak: 'Galangan' }, rowsOf(m));
    expect(plan.changes.map((r) => r.item.key).sort()).toEqual(['p.builder', 'p.kickoff']);
    expect(plan.unchanged).toBe(1);
    expect(plan.skipped).toBe(2 + s.items.filter((r) => r.auto).length);
  });

  it('mengosongkan (null) hanya mengubah yang sudah terisi', () => {
    const m: Seed = { 'p.kickoff': { status: 'belum', due_date: '2026-12-10' } };
    const plan = planBulkMeta(pick(sumOf(m), ['p.kickoff', 'p.builder']), { due_date: null }, rowsOf(m));
    expect(plan.changes.map((r) => r.item.key)).toEqual(['p.kickoff']);
    expect(plan.unchanged).toBe(1);
  });
});

describe('Ekspor CSV dengan rincian', () => {
  it('memuat revisi, tautan aman, pihak, dan target (target hanya untuk yang kurang)', () => {
    const m: Seed = {
      'p.itp': { status: 'ada', recv_date: '2026-11-10', rev: 'Rev.2', link: 'https://x.test/itp.pdf', due_date: '2026-11-01' },
      'p.kickoff': { status: 'belum', pihak: 'Owner', due_date: '2026-12-10', link: 'javascript:alert(1)' },
    };
    const csv = docsToCSV('KM X', 'permanent', sumOf(m).items, rowsOf(m));
    const itp = csv.split('\r\n').find((l) => l.includes('Inspection and Test Plan'))!;
    expect(itp).toContain(';Ada;10-11-2026;Rev.2;https://x.test/itp.pdf;;;');
    const ko = csv.split('\r\n').find((l) => l.includes('Kick-off meeting'))!;
    expect(ko).toContain(';Belum;;;;Owner;10-12-2026;');
    expect(csv).not.toContain('javascript:');
  });
});
