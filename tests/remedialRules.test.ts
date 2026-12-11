import { describe, expect, it } from 'vitest';
import { ceq, erroneousHole, insertPlate, shortBeadMin } from '../lib/remedialRules';

describe('remedial Rec. 47 Tabel 9.11, 9.12, 9.14', () => {
  it('lubang salah', () => {
    expect(erroneousHole(null, true)).toBeNull();
    expect(erroneousHole(150, true)!.options[0]).toMatch(/spigot/);
    expect(erroneousHole(150, true)!.note).toMatch(/Kelas/);
    expect(erroneousHole(250, true)!.options).toHaveLength(1);
    expect(erroneousHole(150, false)!.options[1]).toMatch(/lap plate/);
  });
  it('insert plate', () => {
    expect(insertPlate(12, 300, 280)).toEqual({ R: 100, okL: true, okB: false });
    expect(insertPlate(25, null, null).R).toBe(125);
  });
  it('short bead', () => {
    expect(shortBeadMin('ht', 'scar')).toBe(50);
    expect(shortBeadMin('gradeE', 'bead')).toBe(30);
    expect(shortBeadMin('tmcpLow', 'scar')).toBe(10);
    expect(shortBeadMin('tmcpLow', 'bead')).toBe(30);
    expect(ceq({ C: 0.12, Mn: 1.2 })).toBeCloseTo(0.32, 5);
  });
});
