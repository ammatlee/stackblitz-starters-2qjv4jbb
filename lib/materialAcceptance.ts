import { ALUMINIUM_SET } from './aluminiumAcceptance';
import { CAST_SET } from './castSteelAcceptance';
import { PLATE_SET } from './steelPlateAcceptance';

/**
 * Kriteria penerimaan (acceptance criteria) material komponen: angka batas dari Rules, bukan hanya acuannya.
 * Dikaitkan ke prosedur ITS Part C lewat procedureId. Percontohan: C-M03E Propeller.
 *
 * Sumber angka: Rules for Materials (Pt.1, Vol.V) edisi Juli 2026, dicocokkan baris per baris ke tabelnya.
 */
import { LINER } from './linerAcceptance';
import { PUMP_CASING } from './pumpCasingAcceptance';
import { FORGING_CHAIN } from './forgingChainAcceptance';

export type Req = { min?: number; max?: number; /** Batas bawah berarti "lebih besar dari" (tanda > di tabel), bukan "sama dengan atau lebih besar". */ minExclusive?: boolean };

export type AccParam = {
  key: string;
  label: string;
  unit?: string;
  req: Req;
  /** Boleh kosong tanpa dianggap kurang (mis. uji impak yang hanya untuk kelas es tertentu). */
  optional?: boolean;
  note?: string;
  /** Hanya ditampilkan, tanpa batas dan tidak ikut hitungan lulus/tidak (mis. Ceq). */
  info?: boolean;
  /** Dihitung dari parameter lain di daftar yang sama; nilainya tidak diisi manual. */
  derive?: { from: string[]; fn: (v: number[]) => number };
};

/** Isian konteks yang menentukan batas (mis. tebal pelat). Nilai disimpan sebagai teks: angka, pilihan, atau 'true' untuk centang. */
export type AccCtxInput =
  | { key: string; kind: 'number'; label: string; unit?: string; hint?: string; /** Hanya tampil untuk grade di family ini. */ forFamilies?: string[] }
  | { key: string; kind: 'select'; label: string; options: { value: string; label: string }[]; defaultValue: string; forFamilies?: string[] }
  | { key: string; kind: 'check'; label: string; /** Hanya tampil untuk grade ini. */ onlyGrade?: string; forFamilies?: string[] };

export type AccCtx = Record<string, string>;

export type Resolved = { chemistry: AccParam[]; mechanical: AccParam[]; notes?: string[]; warnings?: string[] };

export type AccGrade = {
  id: string;
  label: string;
  family: string;
  chemistry: AccParam[];
  mechanical: AccParam[];
  notes?: string[];
  /** Bila ada, batas dihitung dari konteks (tebal, jenis specimen); chemistry dan mechanical di atas diabaikan. */
  build?: (ctx: AccCtx) => Resolved;
};

export type AcceptanceSet = {
  procedureId: string;
  /** Contoh: "Vol.V Sec. 16 Tabel 16.1 dan 16.2; Sec. 17 Tabel 17.1 dan 17.2 (Juli 2026)". */
  source: string;
  grades: AccGrade[];
  inputs?: AccCtxInput[];
  notes?: string[];
};

export const resolveGrade = (g: AccGrade, ctx: AccCtx): Resolved => (g.build ? g.build(ctx) : { chemistry: g.chemistry, mechanical: g.mechanical, notes: g.notes });

export type Verdict = 'lulus' | 'tidak' | 'kosong';

const fmt = (n: number) => String(n).replace('.', ',');

/** Teks persyaratan: "52 – 62", "maks. 1,0", "min. 245". */
export function formatReq(req: Req): string {
  if (req.min !== undefined && req.max !== undefined) return `${req.minExclusive ? '> ' : ''}${fmt(req.min)} – ${fmt(req.max)}`;
  if (req.min !== undefined) return req.minExclusive ? `> ${fmt(req.min)}` : `min. ${fmt(req.min)}`;
  if (req.max !== undefined) return `maks. ${fmt(req.max)}`;
  return '—';
}

/** Batas termasuk nilainya sendiri (52 lulus untuk 52 – 62). Nilai kosong atau bukan angka: 'kosong'. */
export function checkValue(req: Req, value: number | null | undefined): Verdict {
  if (value === null || value === undefined || !Number.isFinite(value)) return 'kosong';
  if (req.min !== undefined && (req.minExclusive ? value <= req.min : value < req.min)) return 'tidak';
  if (req.max !== undefined && value > req.max) return 'tidak';
  return 'lulus';
}

export type Summary = { total: number; lulus: number; tidak: number; kosong: number; /** Parameter wajib yang belum diisi. */ kurang: number };

export type Row = { param: AccParam; value: number | null; verdict: Verdict | 'info' };

/** values: key parameter → nilai (angka atau null). Parameter turunan dihitung dari nilai lain bila semuanya sudah terisi. */
export function evaluate(params: AccParam[], values: Record<string, number | null | undefined>): { rows: Row[]; summary: Summary } {
  const summary: Summary = { total: 0, lulus: 0, tidak: 0, kosong: 0, kurang: 0 };
  const rows: Row[] = [];
  for (const p of params) {
    let value: number | null = null;
    if (p.derive) {
      const parts = p.derive.from.map((k) => values[k]);
      if (parts.every((x) => x !== null && x !== undefined && Number.isFinite(x))) value = Math.round(p.derive.fn(parts as number[]) * 10000) / 10000;
    } else {
      const raw = values[p.key];
      value = raw === undefined || raw === null || !Number.isFinite(raw) ? null : raw;
    }
    if (p.info) {
      rows.push({ param: p, value, verdict: 'info' });
      continue;
    }
    const v = checkValue(p.req, value);
    summary.total += 1;
    summary[v] += 1;
    if (v === 'kosong' && !p.optional) summary.kurang += 1;
    rows.push({ param: p, value, verdict: v });
  }
  return { rows, summary };
}

export const summarize = (params: AccParam[], values: Record<string, number | null | undefined>): Summary => evaluate(params, values).summary;

const chem = (key: string, label: string, req: Req, note?: string): AccParam => ({ key, label, unit: '%', req, note });

/** Vol.V Sec. 16 F.2 (IACS UR W24 6.2): zinc equivalent CU1 dan CU2 maks. 45 %. A = Sn + 5·Al − 0,5·Mn − 0,1·Fe − 2,3·Ni. */
export const zincEquivalent = (cu: number, sn: number, al: number, mn: number, fe: number, ni: number): number => 100 - (100 * cu) / (100 + (sn + 5 * al - 0.5 * mn - 0.1 * fe - 2.3 * ni));
const ZN_EQUIVALENT: AccParam = {
  key: 'ZnEq',
  label: 'Zinc equivalent = 100 − 100·Cu/(100 + A)',
  unit: '%',
  req: { max: 45 },
  derive: { from: ['Cu', 'Sn', 'Al', 'Mn', 'Fe', 'Ni'], fn: ([c, sn, al, mn, fe, ni]) => zincEquivalent(c, sn, al, mn, fe, ni) },
  note: 'A = Sn + 5·Al − 0,5·Mn − 0,1·Fe − 2,3·Ni. Terpisah dari ini, fase alpha CU1 dan CU2 minimal 25 %, dibuktikan pabrik pada sample bar (rata-rata 5 hitungan, satu specimen tiap heat).',
};

const cu = (
  id: string,
  label: string,
  c: [Req, Req, Req, Req, Req, Req, Req, Req],
  mech: [number, number, number],
): AccGrade => ({
  id,
  label,
  family: 'Paduan tembaga cor',
  chemistry: [
    chem('Cu', 'Cu', c[0]),
    chem('Al', 'Al', c[1]),
    chem('Mn', 'Mn', c[2]),
    chem('Zn', 'Zn', c[3]),
    chem('Fe', 'Fe', c[4]),
    chem('Ni', 'Ni', c[5]),
    chem('Sn', 'Sn', c[6]),
    chem('Pb', 'Pb', c[7]),
    ...(id === 'CU1' || id === 'CU2' ? [ZN_EQUIVALENT] : []),
  ],
  mechanical: [
    { key: 'Rp02', label: 'Proof stress Rp0,2', unit: 'N/mm²', req: { min: mech[0] } },
    { key: 'Rm', label: 'Kekuatan tarik Rm', unit: 'N/mm²', req: { min: mech[1] } },
    { key: 'A5', label: 'Elongasi A5', unit: '%', req: { min: mech[2] } },
  ],
  notes: ['Sampel uji dicor terpisah (separately cast sample pieces).'],
});

const ss = (
  id: string,
  label: string,
  c: { C: number; Mn: number; Cr: [number, number]; Mo: number; Ni: Req },
  m: { rp: number; rm: number; a: number; z: number; kv?: number; rpNote?: string },
): AccGrade => ({
  id,
  label,
  family: 'Baja cor stainless',
  chemistry: [
    chem('C', 'C', { max: c.C }),
    chem('Mn', 'Mn', { max: c.Mn }),
    chem('Cr', 'Cr', { min: c.Cr[0], max: c.Cr[1] }),
    chem('Mo', 'Mo', { max: c.Mo }, 'Nilai minimum mengikuti standar nasional atau internasional yang diakui.'),
    chem('Ni', 'Ni', c.Ni),
  ],
  mechanical: [
    { key: 'Rp02', label: 'Proof stress Rp0,2', unit: 'N/mm²', req: { min: m.rp }, note: m.rpNote },
    { key: 'Rm', label: 'Kekuatan tarik Rm', unit: 'N/mm²', req: { min: m.rm } },
    { key: 'A', label: 'Elongasi A', unit: '%', req: { min: m.a } },
    { key: 'Z', label: 'Reduksi penampang Z', unit: '%', req: { min: m.z } },
    ...(m.kv !== undefined
      ? [
          {
            key: 'KV',
            label: 'Energi impak KV',
            unit: 'J',
            req: { min: m.kv },
            optional: true,
            note: 'Tidak disyaratkan untuk general service dan notasi kelas es terendah. Untuk notasi kelas es lain, uji pada −10 °C.',
          } as AccParam,
        ]
      : []),
  ],
  notes: ['Sampel uji menyatu dengan baling-baling (integrally cast sample bars). Martensitik: austenitized dan tempered; austenitik: solution treated.'],
});

export const ACCEPTANCE: AcceptanceSet[] = [
  PLATE_SET,
  ALUMINIUM_SET,
  CAST_SET,
  {
    procedureId: 'C-M03E',
    source: 'Vol.V Sec. 16 Tabel 16.1 dan 16.2 (paduan tembaga); Sec. 17 Tabel 17.1 dan 17.2 (baja cor stainless), edisi Juli 2026',
    grades: [
      cu('CU1', 'CU1 (Mn-bronze)', [{ min: 52, max: 62 }, { min: 0.5, max: 3.0 }, { min: 0.5, max: 4.0 }, { min: 35, max: 40 }, { min: 0.5, max: 2.5 }, { max: 1.0 }, { max: 1.5 }, { max: 0.5 }], [175, 440, 20]),
      cu('CU2', 'CU2 (Mn-Ni-bronze)', [{ min: 50, max: 57 }, { min: 0.5, max: 2.0 }, { min: 1.0, max: 4.0 }, { min: 33, max: 38 }, { min: 0.5, max: 2.5 }, { min: 3.0, max: 8.0 }, { max: 1.5 }, { max: 0.5 }], [175, 440, 20]),
      cu('CU3', 'CU3 (Ni-Al-bronze)', [{ min: 77, max: 82 }, { min: 7.0, max: 11.0 }, { min: 0.5, max: 4.0 }, { max: 1.0 }, { min: 2.0, max: 6.0 }, { min: 3.0, max: 6.0 }, { max: 0.1 }, { max: 0.03 }], [245, 590, 16]),
      cu('CU4', 'CU4 (Mn-Al-bronze)', [{ min: 70, max: 80 }, { min: 6.5, max: 9.0 }, { min: 8.0, max: 20.0 }, { max: 6.0 }, { min: 2.0, max: 5.0 }, { min: 1.5, max: 3.0 }, { max: 1.0 }, { max: 0.05 }], [275, 630, 18]),
      ss('12Cr1Ni', '12Cr1Ni (martensitik)', { C: 0.15, Mn: 2.0, Cr: [11.5, 17.0], Mo: 0.5, Ni: { max: 2.0 } }, { rp: 440, rm: 590, a: 15, z: 30, kv: 20 }),
      ss('13Cr4Ni', '13Cr4Ni (martensitik)', { C: 0.06, Mn: 2.0, Cr: [11.5, 17.0], Mo: 1.0, Ni: { min: 3.5, max: 5.0 } }, { rp: 550, rm: 750, a: 15, z: 35, kv: 30 }),
      ss('16Cr5Ni', '16Cr5Ni (martensitik)', { C: 0.06, Mn: 2.0, Cr: [15.0, 17.5], Mo: 1.5, Ni: { min: 3.5, max: 6.0 } }, { rp: 540, rm: 760, a: 15, z: 35, kv: 30 }),
      ss('19Cr11Ni', '19Cr11Ni (austenitik)', { C: 0.12, Mn: 1.6, Cr: [16.0, 21.0], Mo: 4.0, Ni: { min: 8.0, max: 13.0 } }, { rp: 180, rm: 440, a: 30, z: 40, rpNote: 'Bila yang dipakai Rp1,0: minimum 205 N/mm².' }),
    ],
    notes: [
      'Manufaktur menyimpan catatan analisis kimia tiap cor produksi dan menyediakannya untuk surveyor.',
      'Vol.III Sec. 6 B.1: material propeller tahan air laut dengan Rm minimum 440 N/mm². Sec. 6 B.4: tetap diuji menurut Vol.V pada propulsi utama di bawah 300 kW dan thruster di bawah 500 kW.',
      'Cw (Vol.III Sec. 6 Tabel 6.1, N/mm²): Cu1 440, Cu2 440, Cu3 590, Cu4 630; Fe1 440, Fe2 440, Fe3 dan Fe4 (martensitik) 600, Fe5 (ferit-austenit 24/8) 600, Fe6 (austenitik 18/8-11) 500. CU1 sampai CU4 sama dengan Cu 1 sampai Cu 4; padanan 12Cr1Ni, 13Cr4Ni, 16Cr5Ni, 19Cr11Ni ke Fe3 sampai Fe6 perlu Anda konfirmasi.',
      'Kapal kelas es (Vol.III Sec. 13 C.4.1): komponen yang terpapar air laut (daun propeller, hub, badan thruster) wajib elongasi minimal 15 %. Charpy V untuk material selain perunggu dan baja austenitik: rata-rata 20 J dari tiga uji pada −10 °C. Komponen pada suhu air laut seperti baut daun, mekanisme CP, baut poros (C.4.2): material ulet, Charpy V rata-rata 20 J pada −10 °C, kecuali komponen dengan pengerasan permukaan.',
      'σexp untuk kelas es (Vol.III Sec. 13 Tabel 13.24): CU1 72, CU2 72, CU3 110, CU4 80 MPa; martensitik 12Cr1Ni 95, 13Cr1Ni dan 13Cr6Ni 120, 16Cr5Ni 131, austenitik 19Cr10Ni 105 MPa.',
    ],
  },
];

export const acceptanceFor = (procedureId: string): AcceptanceSet | undefined => [...ACCEPTANCE, ...FORGING_CHAIN, ...LINER, ...PUMP_CASING].find((a) => a.procedureId === procedureId);
