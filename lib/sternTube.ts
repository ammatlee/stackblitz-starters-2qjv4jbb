/**
 * Stern tube (ITS C-M18E, Rules for Machinery Installations Pt.1 Vol.III Sec. 4 D.5 dan E.2).
 * Fungsi murni: angka yang sebelumnya tertanam di MachineryChecklist, dipisah agar bisa dites dan dipakai dua tempat.
 * Material stern tube tidak punya tabel sendiri: ikut C-H03E (baja cor), C-H04E (round bar), C-H05E (pipa), C-H01E (pelat las).
 */

export type BearingKind = 'wm' | 'syn' | 'water' | 'grease';

export const BEARING_LABEL: Record<BearingKind, string> = {
  wm: 'Oli, white metal',
  syn: 'Oli, sintetis',
  water: 'Air (lignum vitae, karet, plastik)',
  grease: 'Grease, besi cor kelabu',
};

/** Faktor panjang bearing × diameter poros da: [belakang, depan]. */
const FACTOR: Record<BearingKind, [number, number]> = { wm: [2, 0.8], syn: [2, 0.8], water: [4, 1.5], grease: [2.5, 1] };
/** Beban kontak (MPa) di bawah batas ini membolehkan bearing belakang oli diperpendek ke 1,5 × da. */
const LOAD_LIMIT: Partial<Record<BearingKind, number>> = { wm: 0.8, syn: 0.6 };

/** Tekanan uji kekedapan stern tube cor (finish machined, sebelum dipasang): 2,0 bar. */
export const STERN_TUBE_TEST_BAR = 2;
/** Waktu tahan tekanan uji: minimal 10 menit, kondisi machined, disaksikan surveyor (Vol.V Sec. 7 B.5.4, IACS UR W8 8.4). */
export const STERN_TUBE_TEST_HOLD_MIN = 10;

export type BearingLength = { aftMm: number; foreMm: number; reducedAftMm: number | null; reducible: boolean };

export function sternTubeBearing(kind: BearingKind | null, daMm: number | null, loadMPa: number | null): BearingLength | null {
  if (!kind || daMm === null || !Number.isFinite(daMm) || daMm <= 0) return null;
  const [a, f] = FACTOR[kind];
  const limit = LOAD_LIMIT[kind];
  const reducible = limit !== undefined && loadMPa !== null && Number.isFinite(loadMPa) && loadMPa < limit;
  return { aftMm: Math.round(a * daMm), foreMm: Math.round(f * daMm), reducedAftMm: reducible ? Math.round(1.5 * daMm) : null, reducible };
}

export const bearingLimit = (kind: BearingKind | null): number | null => (kind ? LOAD_LIMIT[kind] ?? null : null);
