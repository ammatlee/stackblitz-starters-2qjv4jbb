/** Ringkasan anniversary untuk kartu status: LAMA / BARU / belum dapat ditentukan. */
import type { StatusCalc } from './statusCalc';
import { fmt, fmtDM } from './dateUtils';

export function annivSummary(A: StatusCalc): { label: string; detail: string } {
  const unknown = { label: 'Anniversary: belum dapat ditentukan', detail: '' };
  if (!A.co || A.overall === 'INPUT REQUIRED') return unknown;
  const p = A.newPeriod;
  if (p) {
    const baru = !A.exp || +p.start !== +A.exp;
    const nd = A.c === 'C' || A.c === 'D' ? ' (ND 5b–5c)' : '';
    return {
      label: `Anniversary: ${baru ? 'BARU' : 'LAMA'}, ${fmtDM(p.ad, p.am)}`,
      detail: `Berlaku s/d ${fmt(p.expiry)} · ${baru ? `dari completion ${fmt(p.start)}${nd}` : `dihitung dari expiry ${fmt(p.start)}`}`,
    };
  }
  if (A.overall === 'WITHDRAWN') return unknown;
  const s = A.shift;
  if (s?.shifted && s.nd && s.nm)
    return { label: `Anniversary: BARU, ${fmtDM(s.nd, s.nm)}`, detail: 'Annual lebih awal (ITS Part A 1.1.3); expiry tidak berubah.' };
  return { label: `Anniversary: LAMA, ${fmtDM(A.ad, A.am)}`, detail: '' };
}
