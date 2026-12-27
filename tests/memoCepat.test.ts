import { describe, it, expect } from 'vitest';
import { buildQuickMemo, quickMemoCtx, MEMO_SCOPES, MEMO_SHIP_GROUPS } from '../lib/memoCepat';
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
    expect(t('Bulk Carrier', null)).toMatch(/Untuk kapal umur 10 tahun ke atas/);
    expect(t('Oil Tanker', 7)).not.toMatch(/setara Renewal/);
  });
});
