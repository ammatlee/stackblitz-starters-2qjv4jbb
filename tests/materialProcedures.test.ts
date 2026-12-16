import { describe, expect, it } from 'vitest';
import { MATERIAL_ITEMS } from '../lib/materialRules';
import { PROCEDURES, SEC4_AMENDMENT_EFFECTIVE, editionState, pipeTestPressure, procedureById, proceduresForItem, refTiming } from '../lib/materialProcedures';

describe('PROCEDURES (ITS Part C, kelompok H)', () => {
  it('C-H01E sampai C-H12E lalu C-M01E sampai C-M03E, id unik', () => {
    const ids = PROCEDURES.map((p) => p.id);
    expect(ids).toEqual([...Array.from({ length: 12 }, (_, i) => `C-H${String(i + 1).padStart(2, '0')}E`), 'C-M01E', 'C-M02E', 'C-M03E']);
    expect(new Set(ids).size).toBe(15);
  });

  it('setiap tautan item menunjuk item Circular yang ada', () => {
    for (const p of PROCEDURES) {
      for (const l of p.items) {
        const hit = MATERIAL_ITEMS.some((m) => m.no === l.no && (l.kind === undefined || m.kind === l.kind));
        expect(hit, `${p.id} → item ${l.no} ${l.kind ?? ''}`).toBe(true);
      }
    }
  });

  it('acuan "diperbarui" dan "menunggu" selalu punya catatan penjelasnya', () => {
    for (const p of PROCEDURES) {
      for (const t of p.tests) {
        for (const r of t.refs) {
          if (r.status === 'diperbarui' || r.status === 'menunggu') expect(r.note, `${p.id} ${t.name}`).toBeTruthy();
        }
      }
    }
  });

  it('H01: uji mekanik high strength memakai Tabel 4.14, bukan 4.12/4.13 dari ITS lama', () => {
    const row = procedureById('C-H01E')!.tests.find((t) => t.group === 'High strength' && t.name === 'Uji mekanik')!;
    expect(row.refs[0].text).toContain('Tabel 4.14');
    expect(row.refs[0].status).toBe('diperbarui');
    expect(row.refs[0].effectiveFrom).toBe(SEC4_AMENDMENT_EFFECTIVE);
  });

  it('H06 dan H07: Sec. 6 H.3 ditandai diperbarui (Sec. 6 H kini menunjuk Vol.AC)', () => {
    for (const id of ['C-H06E', 'C-H07E']) {
      const r = procedureById(id)!.tests[0].refs[0];
      expect(r.status).toBe('diperbarui');
      expect(r.note).toContain('Vol.AC');
    }
  });
});

describe('Seri M (Vol.III dan Vol.V Juli 2026)', () => {
  it('M01 sampai M03 tertaut ke item Shaft (38), Shaft Liner (40), Propeller (50)', () => {
    expect(proceduresForItem(38).map((p) => p.id)).toEqual(['C-M01E']);
    expect(proceduresForItem(40).map((p) => p.id)).toEqual(['C-M02E']);
    expect(proceduresForItem(50, 'FPP / CPP').map((p) => p.id)).toEqual(['C-M03E']);
  });
  it('M03: uji tarik baja cor stainless memakai Tabel 17.2, bukan 17.3 dari ITS', () => {
    const row = procedureById('C-M03E')!.tests.find((t) => t.group === 'Baja cor stainless' && t.name === 'Uji tarik dan impak')!;
    expect(row.refs[0].text).toContain('Tabel 17.2');
    expect(row.refs[0].status).toBe('diperbarui');
  });
  it('acuan huruf "P" yang tidak ada di Vol.V ditandai diperbarui dan memakai kata penafsiran', () => {
    for (const id of ['C-M01E', 'C-M03E']) {
      const flagged = procedureById(id)!.tests.flatMap((t) => t.refs).filter((r) => (r.note ?? '').includes('huruf P'));
      expect(flagged.length > 0, id).toBe(true);
      for (const r of flagged) expect(r.status).toBe('diperbarui');
    }
  });
});

describe('proceduresForItem', () => {
  it('item tanpa sub-jenis cocok ke semua sub-jenisnya', () => {
    expect(proceduresForItem(11, 'HHP / VHHP').map((p) => p.id)).toEqual(['C-H09E']);
    expect(proceduresForItem(11).map((p) => p.id)).toEqual(['C-H09E']);
  });
  it('item dengan sub-jenis hanya cocok ke sub-jenis itu', () => {
    expect(proceduresForItem(5, 'Watertight door').map((p) => p.id)).toEqual(['C-H10E']);
    expect(proceduresForItem(5, 'Fire door')).toEqual([]);
  });
  it('nomor item bisa punya lebih dari satu prosedur', () => {
    expect(proceduresForItem(1).map((p) => p.id)).toEqual(['C-H01E', 'C-H02E']);
  });
});

describe('editionState', () => {
  it('tanpa tanggal: pakai edisi Juli 2026, tingkat unknown', () => {
    expect(editionState(null, null).level).toBe('unknown');
  });
  it('kontrak sebelum 1 Juli 2026: peringatan', () => {
    expect(editionState('2025-11-03', null).level).toBe('warn');
    expect(editionState('2026-06-30', null).level).toBe('warn');
  });
  it('kontrak sejak 1 Juli 2026: ok', () => {
    expect(editionState('2026-07-01', null).level).toBe('ok');
  });
  it('tanggal kontrak diutamakan; tanggal permohonan jadi cadangan', () => {
    expect(editionState('2026-08-01', '2025-01-01').level).toBe('ok');
    expect(editionState(null, '2025-01-01').level).toBe('warn');
    expect(editionState('', '2026-09-01').level).toBe('ok');
  });
});

describe('refTiming', () => {
  const ref = { text: 'x', status: 'ok' as const, effectiveFrom: '2027-01-01' };
  it('acuan tanpa tanggal selalu berlaku', () => {
    expect(refTiming({ text: 'x', status: 'ok' }, null)).toBe('berlaku');
  });
  it('isi baru belum berlaku sebelum tanggalnya atau bila tanggal belum diisi', () => {
    expect(refTiming(ref, '2026-12-15')).toBe('belum');
    expect(refTiming(ref, null)).toBe('belum');
    expect(refTiming(ref, '2027-01-01')).toBe('berlaku');
  });
});

describe('pipeTestPressure (Vol.V Sec. 5 A.8.8.2)', () => {
  it('≤ 25 bar: 50 bar; di atasnya 80 bar', () => {
    expect(pipeTestPressure(10)?.bar).toBe(50);
    expect(pipeTestPressure(25)?.bar).toBe(50);
    expect(pipeTestPressure(25.1)?.bar).toBe(80);
    expect(pipeTestPressure(60)?.bar).toBe(80);
  });
  it('masukan kosong atau tidak valid: null', () => {
    expect(pipeTestPressure(null)).toBeNull();
    expect(pipeTestPressure(0)).toBeNull();
    expect(pipeTestPressure(Number.NaN)).toBeNull();
  });
});
