/* Perbaikan umum Rec. 47 Part A, Tabel 9.11 (lubang salah), 9.12 (insert plate), 9.14 (short bead). */

export type HoleRemedy = { options: string[]; note: string | null };

/** Tabel 9.11: tindakan untuk lubang yang salah buat, menurut diameter D dan jenis member. */
export function erroneousHole(D: number | null, strength: boolean): HoleRemedy | null {
  if (D === null || !Number.isFinite(D) || D <= 0) return null;
  const other = ['Buka lubang lebih dari 300 mm dan pasang insert plate.', 'Atau pasang lap plate: t1 = t2, overlap L minimal 50 mm.'];
  if (!strength) return { options: other, note: null };
  if (D < 200) {
    return {
      options: [
        'Buka lubang minimal Ø75 mm, pasang dan las spigot piece (θ 30–40°, G 4–6 mm, ½t ≤ t1 ≤ t, l = 50 mm). Las fillet dibuat setelah las butt.',
        'Atau buka lubang lebih dari 300 mm dan pasang insert plate.',
      ],
      note: 'Spigot piece di area konsentrasi tegangan tinggi atau fatigue harus disetujui Kelas.',
    };
  }
  return { options: ['Buka lubang dan pasang insert plate.'], note: null };
}

export const INSERT_MIN = 300;

/** Tabel 9.12: ukuran minimum insert plate dan radius sudut R = 5t, minimal 100 mm. */
export function insertPlate(t: number | null, L: number | null, B: number | null) {
  const R = t !== null && t > 0 ? Math.max(5 * t, 100) : null;
  const ok = (v: number | null) => (v === null ? null : v >= INSERT_MIN);
  return { R, okL: ok(L), okB: ok(B) };
}

export type BeadSteel = 'ht' | 'gradeE' | 'tmcpLow';
export type BeadUse = 'scar' | 'bead';

export const BEAD_STEELS: { key: BeadSteel; label: string }[] = [
  { key: 'ht', label: 'HT steel, cast steel, TMCP HT atau low temp dengan Ceq > 0,36%' },
  { key: 'gradeE', label: 'Mild steel grade E' },
  { key: 'tmcpLow', label: 'TMCP HT atau low temp dengan Ceq ≤ 0,36%' },
];

/** Tabel 9.14: panjang minimum short bead (mm). */
export function shortBeadMin(steel: BeadSteel, use: BeadUse): number {
  if (steel === 'ht') return 50;
  if (steel === 'gradeE') return 30;
  return use === 'scar' ? 10 : 30;
}

/** Ceq = C + Mn/6 + (Cr+Mo+V)/5 + (Ni+Cu)/15 (%). */
export const ceq = (c: { C: number; Mn: number; Cr?: number; Mo?: number; V?: number; Ni?: number; Cu?: number }) =>
  c.C + c.Mn / 6 + ((c.Cr ?? 0) + (c.Mo ?? 0) + (c.V ?? 0)) / 5 + ((c.Ni ?? 0) + (c.Cu ?? 0)) / 15;
