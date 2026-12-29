import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { PROCEDURES } from '../lib/materialProcedures';
import { TEST_DETAILS, isNdtTestName, testKey } from '../lib/testDetails';

const allKeys = new Set(PROCEDURES.flatMap((p) => p.tests.map((t) => testKey(p.id, t.group, t.name))));
const checklistSource = readFileSync('components/rumus/nb/MachineryChecklist.tsx', 'utf8');

describe('rincian tab Pengujian', () => {
  it('setiap kunci rincian cocok dengan satu baris uji yang ada', () => {
    const stale = Object.keys(TEST_DETAILS).filter((k) => !allKeys.has(k));
    expect(stale).toEqual([]);
  });

  it('setiap baris NDT punya rincian', () => {
    const lacking = PROCEDURES.flatMap((p) => p.tests.filter((t) => isNdtTestName(t.name) && !TEST_DETAILS[testKey(p.id, t.group, t.name)]).map((t) => `${p.id}|${t.name}`));
    expect(lacking).toEqual([]);
  });

  it('tiap rincian berisi sesuatu dan tidak ada teks kosong', () => {
    for (const [k, d] of Object.entries(TEST_DETAILS)) {
      const vals = Object.values(d);
      expect(vals.length > 0).toBe(true);
      for (const x of vals) expect(typeof x === 'string' && x.trim().length > 0).toBe(true);
      expect(k.split('|').length).toBe(3);
    }
  });

  it('baris NDT tanpa batas terima wajib menyebut apa yang belum tersedia', () => {
    for (const [k, d] of Object.entries(TEST_DETAILS)) {
      if (!isNdtTestName(k.split('|')[2])) continue;
      if (!d.acceptance) expect(Boolean(d.missing)).toBe(true);
    }
  });

  it('nama baris checklist yang ditautkan memang ada di MachineryChecklist', () => {
    const missing = Object.values(TEST_DETAILS)
      .map((d) => d.checklist)
      .filter((n): n is string => Boolean(n))
      .filter((n) => !checklistSource.includes(`'${n}'`));
    expect(missing).toEqual([]);
  });
});
