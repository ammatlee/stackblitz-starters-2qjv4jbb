/**
 * Beban uji alat angkat menurut Guidelines for Certification of Lifting Appliances (Pt.7, Vol.1) BKI.
 * Murni fungsi (tanpa React), agar bisa dites.
 */
const ok = (x: number | null | undefined): x is number => x !== null && x !== undefined && Number.isFinite(x) && x > 0;
const round = (n: number) => Math.round(n * 100) / 100;

/** Tabel 2.12 (crane, Sec. 2 E.2.1) dan Tabel 3.5 (cargo gear, Sec. 3 C.3.1): sampai 20 t kelebihan 25 %, 20 sampai 50 t kelebihan 5 t, di atas 50 t kelebihan 10 %. */
export function liftingProofLoad(swlTonnes: number | null): { tonnes: number; basis: string } | null {
  if (!ok(swlTonnes)) return null;
  if (swlTonnes <= 20) return { tonnes: round(swlTonnes * 1.25), basis: 'SWL sampai 20 t: 25 % di atas SWL.' };
  if (swlTonnes <= 50) return { tonnes: round(swlTonnes + 5), basis: 'SWL 20 sampai 50 t: 5 t di atas SWL.' };
  return { tonnes: round(swlTonnes * 1.1), basis: 'SWL di atas 50 t: 10 % di atas SWL.' };
}

export type LooseGear = 'chain' | 'single_block' | 'multi_block';
/** Tabel 2.11 (Sec. 2 E.1) dan Tabel 3.3 (Sec. 3 C.1.1). Pulley block tunggal: 300 % di atas SWL. Multiple sheave: sampai 20 t 100 %, di atas 20 sampai 40 t kelebihan 20 t, di atas 40 t kelebihan 50 %. */
export function looseGearProofLoad(kind: LooseGear | '', swlTonnes: number | null): { tonnes: number; basis: string } | null {
  if (!kind || !ok(swlTonnes)) return null;
  if (kind === 'chain') return { tonnes: round(swlTonnes * 2), basis: 'Rantai, ring, hook, link, shackle, swivel: 100 % di atas SWL.' };
  if (kind === 'single_block') return { tonnes: round(swlTonnes * 4), basis: 'Single sheave block: 300 % di atas SWL (SWL yang ditandai adalah beban dengan tali melewati sheave).' };
  if (swlTonnes <= 20) return { tonnes: round(swlTonnes * 2), basis: 'Multiple sheave block sampai 20 t: 100 % di atas SWL.' };
  if (swlTonnes <= 40) return { tonnes: round(swlTonnes + 20), basis: 'Multiple sheave block 20 sampai 40 t: kelebihan 20 t.' };
  return { tonnes: round(swlTonnes * 1.5), basis: 'Multiple sheave block di atas 40 t: 50 % di atas SWL.' };
}

/** Sec. 3 C.3.2: sudut boom terhadap horizontal saat uji beban cargo gear, maksimum. */
export const cargoGearTestAngle = (swlTonnes: number | null): number | null => (ok(swlTonnes) ? (swlTonnes <= 10 ? 15 : 25) : null);
