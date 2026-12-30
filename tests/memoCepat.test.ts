import { describe, it, expect } from 'vitest';
import { buildClassMemo, buildQuickMemo, quickMemoCtx, MEMO_SCOPES, MEMO_SHIP_GROUPS, memoScopesFor } from '../lib/memoCepat';
import type { QuickMemoInput } from '../lib/memoCepat';
import { memoSubject, memoText, resolveMemo, MEMO0 } from '../lib/memo';

const BASE: QuickMemoInput = {
  vesselName: 'TEST', vType: 'Tugboat', scope: 'IS', age: null, shaft: false, doubleHull: true, notation: true,
  shaftCount: 1, shaftD: null, rudderD: [null, null], anchorO: null, chainO: null, chainLen: null,
};
const all = (i: QuickMemoInput) => resolveMemo(buildQuickMemo(i), MEMO0).flatMap((s) => s.items.flatMap((x) => [x.text, ...x.sub]));

describe('memo cepat', () => {
  it('semua kombinasi jenis kapal × lingkup menghasilkan butir unik dan tidak kosong', () => {
    for (const vType of MEMO_SHIP_GROUPS.flatMap((g) => g.types))
      for (const s of MEMO_SCOPES)
        for (const doubleHull of [true, false]) {
          const secs = buildQuickMemo({ ...BASE, vType, scope: s.key, doubleHull });
          const ids = secs.flatMap((x) => x.items.flatMap((y) => [y.id, ...(y.sub ?? []).map((z) => z.id)]));
          expect(new Set(ids).size, `${vType} ${s.key}`).toBe(ids.length);
          for (const t of all({ ...BASE, vType, scope: s.key, doubleHull })) expect(t).not.toMatch(/undefined|null|NaN|: \.$/);
        }
  });
  it('perihal IS memuat Survey Antara; pontoon tidak', () => {
    expect(memoSubject(quickMemoCtx(BASE))).toContain('Survey Antara dan Survey Pengedokan');
    expect(memoSubject(quickMemoCtx({ ...BASE, vType: 'Pontoon' }))).not.toContain('Antara');
  });
  it('kapal tanpa penggerak tidak memuat butir mesin penggerak', () => {
    for (const s of MEMO_SCOPES) expect(all({ ...BASE, vType: 'Barge', scope: s.key }).join(' ')).not.toMatch(/crankweb|sea trial|clearance poros/i);
  });
  it('close-up mengikuti nomor SS dan konstruksi lambung', () => {
    const cu = (o: Partial<QuickMemoInput>) => all({ ...BASE, vType: 'Oil Tanker', scope: 'SS2', ...o }).find((t) => t.includes('close-up survey sesuai')) ?? '';
    expect(cu({})).not.toEqual(cu({ scope: 'SS3' }));
    expect(cu({})).not.toEqual(cu({ doubleHull: false }));
    expect(cu({})).not.toMatch(/Single hull/);
  });
  it('note sertifikat sementara hanya pada SS', () => {
    for (const s of MEMO_SCOPES) {
      const i = { ...BASE, scope: s.key };
      const t = memoText(quickMemoCtx(i), MEMO0, resolveMemo(buildQuickMemo(i), MEMO0));
      expect(t.includes('Sertifikat sementara'), s.key).toBe(s.key.startsWith('SS'));
    }
  });
  it('Section 4: IS memuat ketentuan menurut umur', () => {
    const t = (vType: string, age: number | null) => all({ ...BASE, vType, age }).join(' ');
    expect(t('General Cargo', 12)).toMatch(/Seluruh palka dan tween deck/);
    expect(t('Bulk Carrier', null)).toMatch(/Untuk kapal umur di atas 10 tahun/);
    expect(t('Oil Tanker', 7)).not.toMatch(/setara Renewal/);
  });
  it('butir stern bush mengikuti sistem pelumasan poros', () => {
    const t = (shaftSys: 'open' | 'oil') => all({ ...BASE, scope: 'IS', shaftSys }).find((x) => x.includes('(bearing)')) ?? '';
    expect(t('open')).toMatch(/air laut/);
    expect(t('open')).not.toMatch(/oil/i);
    expect(t('oil')).toMatch(/Oil gland/);
  });
  it('Class Validity: IS dengan atau tanpa DS menghasilkan memo tanpa note SS', () => {
    for (const [docking, intermediate] of [[true, true], [false, true]]) {
      const c = { ...quickMemoCtx(BASE), docking, intermediate };
      const secs = resolveMemo(buildClassMemo(c, true), MEMO0);
      expect(secs.flatMap((s) => s.items).length > 0).toBe(true);
      expect(memoText(c, MEMO0, secs)).not.toMatch(/Sertifikat sementara/);
      expect(memoSubject(c)).toMatch(/Antara|Pengedokan/);
      expect(secs.some((s) => s.title === 'LAMBUNG')).toBe(true);
    }
  });
  it('memo SS Class Validity sama dengan Memo Cepat; tug tidak memuat dua butir emergency release', () => {
    for (const vType of ['Tugboat', 'Oil Tanker', 'Bulk Carrier']) {
      const i = { ...BASE, vType, scope: 'SS2' as const, age: 10 };
      expect(buildClassMemo(quickMemoCtx(i), true)).toEqual(buildQuickMemo(i));
    }
    expect(all({ ...BASE, scope: 'SS2' }).filter((t) => /emergency.release/i.test(t)).length).toBe(1);
  });
  it('dock trial / sea trial hanya pada SS kapal berpenggerak', () => {
    for (const s of MEMO_SCOPES) {
      const t = all({ ...BASE, scope: s.key, shaft: true }).join(' ');
      expect(/sea trial|dock trial/i.test(t), s.key).toBe(s.key.startsWith('SS'));
    }
    expect(all({ ...BASE, vType: 'Barge', scope: 'SS2' }).join(' ')).not.toMatch(/sea trial|dock trial/i);
  });
  it('pilihan lingkup: tidak ada DS saja; pontoon tanpa IS', () => {
    expect(memoScopesFor('Tugboat').map((s) => s.label)).toEqual(['DS + IS', 'DS + SS 1', 'DS + SS 2', 'DS + SS 3', 'DS + SS 4']);
    expect(memoScopesFor('Pontoon').map((s) => s.key)).toEqual(['SS1', 'SS2', 'SS3', 'SS4']);
  });
  it('memo pengedokan tidak menawarkan in-water survey', () => {
    for (const s of MEMO_SCOPES) expect(all({ ...BASE, scope: s.key }).join(' '), s.key).not.toMatch(/in-water/i);
  });
  it('container: securing fitting lengkap saat SS, pemeriksaan acak saat IS', () => {
    const t = (scope: 'IS' | 'SS2') => all({ ...BASE, vType: 'Container Ship', scope }).join(' ');
    expect(t('SS2')).toMatch(/cell guide/);
    expect(t('SS2')).toMatch(/test loading condition di hadapan Surveyor/);
    expect(t('IS')).toMatch(/pemeriksaan acak/);
    expect(t('IS')).not.toMatch(/penipisan|test loading/);
    expect(all({ ...BASE, scope: 'SS2' }).join(' ')).not.toMatch(/lashing/i);
  });
  it('crane barge: load test hanya saat SS', () => {
    const t = (scope: 'IS' | 'SS2') => all({ ...BASE, vType: 'Crane Barge', scope }).join(' ');
    expect(t('IS')).toMatch(/rigging plan/);
    expect(t('IS')).not.toMatch(/Load test/);
    expect(t('SS2')).toMatch(/Load test/);
  });
});
