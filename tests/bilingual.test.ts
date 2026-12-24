import { describe, expect, it } from 'vitest';
import { SEA_GROUP_EN, SEA_ITEM_EN, SEA_PARAM_EN, TEST_EN } from '../lib/bilingual';
import { PROCEDURES } from '../lib/materialProcedures';
import { SEATRIAL_ITEMS, SEA_GROUPS } from '../lib/newbuildingSeaTrial';

const orphans = (map: Record<string, string>, texts: string[]) => Object.keys(map).filter((k) => !texts.includes(k));

describe('padanan Inggris', () => {
  it('setiap kunci masih ada di data', () => {
    expect(orphans(SEA_ITEM_EN, SEATRIAL_ITEMS.map((i) => i.label))).toEqual([]);
    expect(orphans(SEA_GROUP_EN, SEA_GROUPS.map((g) => g.title))).toEqual([]);
    expect(orphans(SEA_PARAM_EN, SEATRIAL_ITEMS.flatMap((i) => (i.criteria ?? []).map((c) => c.param)))).toEqual([]);
    expect(orphans(TEST_EN, PROCEDURES.flatMap((p) => p.tests.map((t) => t.name)))).toEqual([]);
  });
});
