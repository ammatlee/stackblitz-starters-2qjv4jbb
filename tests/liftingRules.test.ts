import { describe, expect, it } from 'vitest';
import { cargoGearTestAngle, liftingProofLoad, looseGearProofLoad } from '../lib/liftingRules';

describe('beban uji alat angkat (Pt.7 Vol.1)', () => {
  it('Tabel 2.12 dan 3.5', () => {
    expect(liftingProofLoad(10)?.tonnes).toBe(12.5);
    expect(liftingProofLoad(20)?.tonnes).toBe(25);
    expect(liftingProofLoad(30)?.tonnes).toBe(35);
    expect(liftingProofLoad(50)?.tonnes).toBe(55);
    expect(liftingProofLoad(80)?.tonnes).toBe(88);
    expect(liftingProofLoad(0)).toBeNull();
    expect(liftingProofLoad(null)).toBeNull();
  });

  it('batas 20 dan 50 ton tidak melompat', () => {
    expect((liftingProofLoad(20.001)?.tonnes ?? 0) - (liftingProofLoad(20)?.tonnes ?? 0)).toBeCloseTo(0, 1);
    expect((liftingProofLoad(50.001)?.tonnes ?? 0) - (liftingProofLoad(50)?.tonnes ?? 0)).toBeCloseTo(0, 1);
  });

  it('loose gear (Tabel 2.11 dan 3.3)', () => {
    expect(looseGearProofLoad('chain', 5)?.tonnes).toBe(10);
    expect(looseGearProofLoad('single_block', 5)?.tonnes).toBe(20);
    expect(looseGearProofLoad('multi_block', 20)?.tonnes).toBe(40);
    expect(looseGearProofLoad('multi_block', 30)?.tonnes).toBe(50);
    expect(looseGearProofLoad('multi_block', 40)?.tonnes).toBe(60);
    expect(looseGearProofLoad('multi_block', 60)?.tonnes).toBe(90);
    expect(looseGearProofLoad('', 5)).toBeNull();
  });

  it('sudut uji cargo gear', () => {
    expect(cargoGearTestAngle(10)).toBe(15);
    expect(cargoGearTestAngle(10.5)).toBe(25);
    expect(cargoGearTestAngle(null)).toBeNull();
  });
});
