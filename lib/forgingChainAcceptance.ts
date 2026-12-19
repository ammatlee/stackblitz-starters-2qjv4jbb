/** Batas terima baja tempa (Vol.V Juli 2026 Sec. 6 Tabel 6.1–6.4) dan batang rantai jangkar (Sec. 13 Tabel 13.1–13.2). */
import type { AcceptanceSet, AccGrade, AccParam } from './materialAcceptance';

const mx = (key: string, max: number, unit = '%'): AccParam => ({ key, label: key, unit, req: { max } });
const mn = (key: string, min: number, unit = '%', label = key): AccParam => ({ key, label, unit, req: { min } });
const rg = (key: string, min: number, max: number): AccParam => ({ key, label: key, unit: '%', req: { min, max } });
const spec = (key: string, note: string): AccParam => ({ key, label: key, unit: '%', req: {}, info: true, note });

const hullC = [mx('C', 0.23), mx('Si', 0.45), rg('Mn', 0.3, 1.5), mx('P', 0.035), mx('S', 0.035), mx('Cr', 0.3), mx('Mo', 0.15), mx('Ni', 0.4), mx('Cu', 0.3), mx('Total residual', 0.85)];
const hullA = [mx('C', 0.45), mx('Si', 0.45), spec('Mn', 'Sesuai spesifikasi yang disetujui'), mx('P', 0.035), mx('S', 0.035), spec('Cr, Mo, Ni', 'Sesuai spesifikasi yang disetujui'), mx('Cu', 0.3)];
const mcA = [mx('C', 0.45), mx('Si', 0.45), rg('Mn', 0.3, 1.0), mx('P', 0.035), mx('S', 0.035), spec('Cr, Mo, Ni', 'Satu atau lebih harus memenuhi: Cr ≥ 0,40; Mo ≥ 0,15; Ni ≥ 0,40'), mx('Cu', 0.3)];

/** [Rm, ReH, A long, A tang, Z long, Z tang, kekerasan acuan] */
type M = [number, number, number, number, number, number, string?];
const forge = (family: string, type: string, chemistry: AccParam[], temp: string, m: M): AccGrade => {
  const [rm, re, al, at, zl, zt, hb] = m;
  return {
    id: `${family}-${type}-${rm}`, label: `${type} ${rm}`, family, chemistry, mechanical: [],
    build: (ctx) => {
      const tang = ctx.arah === 'tang';
      return {
        chemistry,
        mechanical: [mn('Rm', rm, 'N/mm²'), mn('ReH', re, 'N/mm²'), mn('A5', tang ? at : al, '%'), mn('Z', tang ? zt : zl, '%'), mn('KV', tang ? 18 : 27, 'J', `KV rata-rata, ${temp}`)],
        notes: [
          ...(type === 'C/C-Mn' ? ['C boleh di atas 0,23 bila Ceq ≤ 0,41 %; tempaan bukan untuk las maks. 0,65 %.'] : []),
          ...(family === MC ? ['Poros baling-baling dan baut poros kapal berklas es ES1 sampai ES4 (kontak air laut): uji impak KV semua tipe pada −10 °C, rata-rata min. 20 J, longitudinal; satu nilai boleh di bawah rata-rata asal ≥ 70 % (Tabel 6.4 catatan 2).'] : []),
          hb ? `Kekerasan acuan ${hb} HB (informasi); nilai di gambar atau spesifikasi yang mengikat.` : 'Kekerasan mengikuti gambar atau spesifikasi yang disetujui.',
        ],
      };
    },
  };
};

const HULL = 'Tempa lambung', MC = 'Tempa permesinan';
const hC: M[] = [[400, 200, 26, 19, 50, 35], [440, 220, 24, 18, 50, 35], [480, 240, 22, 16, 45, 30], [520, 260, 21, 15, 45, 30], [560, 280, 20, 14, 40, 27], [600, 300, 18, 13, 40, 27]];
const hA: M[] = [[550, 350, 20, 14, 50, 35], [600, 400, 18, 13, 50, 35], [650, 450, 17, 12, 50, 35]];
const mC: M[] = [[400, 200, 26, 19, 50, 35, '110–150'], [440, 220, 24, 18, 50, 35, '125–160'], [480, 240, 22, 16, 45, 30, '135–175'], [520, 260, 21, 15, 45, 30, '150–185'], [560, 280, 20, 14, 40, 27, '160–200'], [600, 300, 18, 13, 40, 27, '175–215'], [640, 320, 17, 12, 40, 27, '185–230'], [680, 340, 16, 12, 35, 24, '200–240'], [720, 360, 15, 11, 35, 24, '210–250'], [760, 380, 14, 10, 35, 24, '225–265']];
const mA: M[] = [[600, 360, 18, 14, 50, 35, '175–215'], [700, 420, 16, 12, 45, 30, '205–245'], [800, 480, 14, 10, 40, 30, '235–275'], [900, 630, 13, 9, 40, 27, '260–320'], [1000, 700, 12, 8, 35, 24, '290–365'], [1100, 770, 11, 7, 35, 24, '320–385']];

const chain = (id: string, c: number, si: [number, number], mnP: AccParam, ps: number, al: number | null, mech: AccParam[]): AccGrade => ({
  id, label: id, family: 'Rolled steel bar',
  chemistry: [mx('C', c), rg('Si', si[0], si[1]), mnP, mx('P', ps), mx('S', ps), ...(al ? [mn('Al total', al)] : [])],
  mechanical: mech,
});

/** KI-K3: unsur residu maksimum (Tabel 13.1 catatan 3). */
const K3_RESIDUALS: AccParam[] = [mx('Nb', 0.05), mx('V', 0.1), mx('N', 0.015), mx('Cr', 0.25), mx('Cu', 0.35), mx('Ni', 0.4), mx('Mo', 0.08)];
const withResiduals = (g: AccGrade): AccGrade => ({ ...g, chemistry: [...g.chemistry, ...K3_RESIDUALS] });

export const FORGING_CHAIN: AcceptanceSet[] = [
  {
    procedureId: 'C-H04E',
    source: 'Vol.V Sec. 6 Tabel 6.1 sampai 6.4, edisi Juli 2026',
    inputs: [{ key: 'arah', kind: 'select', label: 'Arah specimen', options: [{ value: 'long', label: 'Longitudinal' }, { value: 'tang', label: 'Tangensial' }], defaultValue: 'long' }],
    grades: [
      ...hC.map((m) => forge(HULL, 'C/C-Mn', hullC, '0 °C', m)),
      ...hA.map((m) => forge(HULL, 'Alloy', hullA, '0 °C', m)),
      ...mC.map((m) => forge(MC, 'C/C-Mn', hullC, 'suhu ruang', m)),
      ...mA.map((m) => forge(MC, 'Alloy', mcA, 'suhu ruang', m)),
    ],
  },
  {
    procedureId: 'C-H08E',
    source: 'Vol.V Sec. 13 Tabel 13.1 dan 13.2, edisi Juli 2026',
    grades: [
      chain('KI-K1', 0.2, [0.15, 0.35], mn('Mn', 0.4), 0.04, null, [{ key: 'Rm', label: 'Rm', unit: 'N/mm²', req: { min: 370, max: 490 } }, mn('A', 25)]),
      chain('KI-K2', 0.24, [0.15, 0.55], mx('Mn', 1.6), 0.035, 0.02, [mn('ReH', 295, 'N/mm²'), { key: 'Rm', label: 'Rm', unit: 'N/mm²', req: { min: 490, max: 690 } }, mn('A', 22), { ...mn('KV', 27, 'J', 'KV 0 °C'), note: 'Boleh ditiadakan bila rantai disuplai dalam kondisi heat treated.' }]),
      withResiduals(chain('KI-K3', 0.33, [0.15, 0.35], mx('Mn', 1.9), 0.04, 0.065, [mn('ReH', 410, 'N/mm²'), mn('Rm', 690, 'N/mm²'), mn('A', 17), mn('Z', 40), { ...mn('KV', 60, 'J', 'KV 0 °C'), note: 'Alternatif: 35 J pada -20 °C.' }])),
    ],
    notes: ['Hanya batang rolled (bahan rantai). Forged dan cast steel, proof load, dan breaking load dicek terpisah.'],
  },
];
