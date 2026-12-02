import { describe, expect, it } from 'vitest';
import { ALL_DOC_ITEMS, defaultPhase, itemHint, phaseItems, summarizeCert, visibleDocs } from '../lib/newbuildingCertDocs';
import type { CertCtx, DocStatus } from '../lib/newbuildingCertDocs';

const TUG: CertCtx = { vesselType: 'Tugboat', propelled: true, loadLine: false, tipe: 'B' };
const sumOf = (docs: Record<string, DocStatus> = {}, interimDone = false) =>
  summarizeCert(TUG, { docRows: new Map(Object.entries(docs).map(([k, status]) => [k, { status }])), matRows: new Map(), interimDone });

describe('Tampilan daftar dokumen', () => {
  it('fase Interim hanya berisi dokumen wajib Interim; Permanent berisi semuanya', () => {
    const s = sumOf();
    expect(phaseItems(s, 'interim').every((r) => r.item.interim)).toBe(true);
    expect(phaseItems(s, 'permanent')).toHaveLength(s.items.length);
  });

  it('fase awal Interim selama masih kurang; Permanent bila Interim lengkap', () => {
    expect(defaultPhase(sumOf())).toBe('interim');
    const docs: Record<string, DocStatus> = {};
    for (const it of ALL_DOC_ITEMS) docs[it.key] = 'tidak_ada'; // N/A tidak dihitung kurang, termasuk butir turunan
    expect(defaultPhase(sumOf(docs))).toBe('permanent');
  });

  it('"perlu tindakan" menyembunyikan yang Ada dan N/A, kecuali yang baru diubah (keep)', () => {
    const s = sumOf({ 'p.itp': 'ada', 'p.keel': 'tidak_ada' });
    const keys = (v: ReturnType<typeof visibleDocs>) => v.map((r) => r.item.key);
    expect(keys(visibleDocs(s, 'interim', 'perlu', ''))).not.toContain('p.itp');
    expect(keys(visibleDocs(s, 'interim', 'perlu', ''))).not.toContain('p.keel');
    expect(keys(visibleDocs(s, 'interim', 'perlu', '', new Set(['p.itp'])))).toContain('p.itp');
    expect(keys(visibleDocs(s, 'interim', 'semua', ''))).toContain('p.itp');
  });

  it('pencarian cocok pada kode maupun nama, tanpa membedakan huruf besar', () => {
    const s = sumOf();
    expect(visibleDocs(s, 'permanent', 'semua', 'f21.2.35').map((r) => r.item.code)).toEqual(['F21.2.35']);
    expect(visibleDocs(s, 'permanent', 'semua', 'KEEL').length).toBeGreaterThan(0);
    expect(visibleDocs(s, 'permanent', 'semua', 'tidak-ada-nama-ini')).toHaveLength(0);
  });

  it('hint: kalimat berulang dibuang, informasi khusus dipertahankan', () => {
    const by = (k: string) => ALL_DOC_ITEMS.find((i) => i.key === k)!;
    expect(itemHint(by('p.keeldefl'))).toBe('');
    expect(itemHint(by('p.loadtest'))).toBe('Tandai N/A bila tidak ada genset.');
    expect(itemHint(by('f.F21.2.35'))).toBe('');
    expect(itemHint(by('u.particulars'))).toBe('Untuk data register kapal.');
  });
});
