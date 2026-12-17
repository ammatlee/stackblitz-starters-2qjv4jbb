/**
 * Kriteria penerimaan produk paduan aluminium tempa (ITS C-H02E).
 * Sumber: Rules for Materials (Pt.1, Vol.V) edisi Juli 2026, Sec. 10 Tabel 10.3 (komposisi kimia), 10.4 (pelat dan strip, t 3,0 sampai 50 mm),
 * 10.5 (profil ekstrusi, batang, dan pipa, t 3,0 sampai 50 mm), dan A.9.5 (uji korosi seri 5xxx H116, H32, H321).
 * Sifat mekanik berlaku untuk specimen longitudinal dan transversal.
 */
import { num } from './classValidity/dateUtils';
import type { AccCtx, AccGrade, AccParam, AcceptanceSet, Req, Resolved } from './materialAcceptance';

/** "≤ 0.45" → {max}; "0.6 – 1.2" → {min,max}; "–" → null (tanpa batas). */
export function parseReq(s: string): Req | null {
  const t = s.trim().replace(/\s+/g, '');
  if (t === '–' || t === '-' || t === '') return null;
  let m = /^≤([\d.]+)$/.exec(t);
  if (m) return { max: Number(m[1]) };
  m = /^([\d.]+)[–-]([\d.]+)$/.exec(t);
  if (m) return { min: Number(m[1]), max: Number(m[2]) };
  throw new Error(`format batas tidak dikenal: ${s}`);
}

type ChemRow = { Si: string; Fe: string; Cu: string; Mn: string; Mg: string; Cr: string; Zn: string; Ti: string; total: number; zr?: string; mnCr?: [number, number] };
const KEYS = ['Si', 'Fe', 'Cu', 'Mn', 'Mg', 'Cr', 'Zn', 'Ti'] as const;

/** Tabel 10.3, urutan kolom dan nilainya seperti tercetak. Other addition: single ≤ 0,05 untuk semua; total seperti kolom `total`. */
export const CHEM: Record<string, ChemRow> = {
  'AW-5059': { Si: '≤0.45', Fe: '≤0.50', Cu: '≤0.25', Mn: '0.6–1.2', Mg: '5.0–6.0', Cr: '≤0.25', Zn: '0.40–0.90', Ti: '≤0.20', total: 0.1, zr: '0.05–0.25' },
  'AW-5083': { Si: '≤0.40', Fe: '≤0.40', Cu: '≤0.10', Mn: '0.4–1.0', Mg: '4.0–4.90', Cr: '0.05–0.25', Zn: '≤0.25', Ti: '≤0.15', total: 0.15 },
  'AW-5086': { Si: '≤0.40', Fe: '≤0.50', Cu: '≤0.10', Mn: '0.2–0.7', Mg: '3.5–4.50', Cr: '0.05–0.25', Zn: '≤0.25', Ti: '≤0.15', total: 0.15 },
  'AW-5383': { Si: '≤0.25', Fe: '≤0.25', Cu: '≤0.20', Mn: '0.7–1.0', Mg: '4.0–5.20', Cr: '≤0.25', Zn: '≤0.40', Ti: '≤0.15', total: 0.15, zr: '≤0.20' },
  'AW-5454': { Si: '≤0.25', Fe: '≤0.40', Cu: '≤0.10', Mn: '0.5–1.0', Mg: '2.4–3.0', Cr: '0.05–0.20', Zn: '≤0.25', Ti: '≤0.20', total: 0.15 },
  'AW-5456': { Si: '≤0.25', Fe: '≤0.40', Cu: '≤0.10', Mn: '0.5–1.0', Mg: '4.7–5.5', Cr: '0.05–0.20', Zn: '≤0.25', Ti: '≤0.20', total: 0.15 },
  'AW-5754': { Si: '≤0.40', Fe: '≤0.40', Cu: '≤0.10', Mn: '≤0.50', Mg: '2.6–3.6', Cr: '≤0.30', Zn: '≤0.20', Ti: '≤0.15', total: 0.15, mnCr: [0.1, 0.6] },
  'AW-6005-A': { Si: '0.5–0.90', Fe: '≤0.35', Cu: '≤0.30', Mn: '≤0.50', Mg: '0.4–0.70', Cr: '≤0.30', Zn: '≤0.20', Ti: '≤0.10', total: 0.15, mnCr: [0.12, 0.5] },
  'AW-6061': { Si: '0.4–0.80', Fe: '≤0.70', Cu: '0.15–0.40', Mn: '≤0.15', Mg: '0.8–1.20', Cr: '0.04–0.35', Zn: '≤0.25', Ti: '≤0.16', total: 0.15 },
  'AW-6082': { Si: '0.7–1.30', Fe: '≤0.50', Cu: '≤0.10', Mn: '0.4–1.0', Mg: '0.6–1.20', Cr: '≤0.25', Zn: '≤0.20', Ti: '≤0.10', total: 0.15 },
  'AW-6106': { Si: '0.3–0.60', Fe: '≤0.35', Cu: '≤0.25', Mn: '0.05–0.20', Mg: '0.4–0.80', Cr: '≤0.20', Zn: '≤0.20', Ti: '–', total: 0.1 },
};

type Band = { lo: number; loIncl: boolean; hi: number; reh: Req; rm: Req; a50?: number; a5d?: number };
type Row = { tempers: string[]; bands: Band[] };

const R = (a: [number] | [number, number]): Req => (a.length === 1 ? { min: a[0] } : { min: a[0], max: a[1] });
const B = (lo: number, loIncl: boolean, hi: number, reh: [number] | [number, number], rm: Req, a50?: number, a5d?: number): Band => ({ lo, loIncl, hi, reh: R(reh), rm, a50, a5d });
const u = undefined;

/** Tabel 10.4: pelat dan strip. Elongasi: A50mm (specimen pelat datar), A5d (specimen bulat). */
export const PLATE: Record<string, Row[]> = {
  'AW-5083': [
    { tempers: ['O', 'H111', 'H112'], bands: [B(3, true, 12.5, [125], { min: 275, max: 350 }, 16, u), B(12.5, false, 50, [125], { min: 275, max: 350 }, u, 15)] },
    { tempers: ['H116'], bands: [B(3, true, 12.5, [215], { min: 305 }, 12, u), B(12.5, false, 50, [215], { min: 305 }, u, 10)] },
    { tempers: ['H321'], bands: [B(3, true, 12.5, [215], { min: 305, max: 380 }, 10, u), B(12.5, false, 50, [215], { min: 305, max: 380 }, u, 9)] },
  ],
  'AW-5086': [
    { tempers: ['O', 'H111', 'H112'], bands: [B(3, true, 12.5, [100], { min: 240, max: 310 }, 17, u), B(12.5, false, 50, [100], { min: 240, max: 310 }, u, 16)] },
    { tempers: ['H116'], bands: [B(3, true, 12.5, [195], { min: 275 }, 10, u), B(12.5, false, 50, [195], { min: 275 }, u, 9)] },
    { tempers: ['H321'], bands: [B(3, true, 12.5, [185], { min: 275, max: 335 }, 10, u), B(12.5, false, 50, [185], { min: 275, max: 335 }, u, 9)] },
  ],
  'AW-5754': [
    { tempers: ['O', 'H111', 'H112'], bands: [B(3, true, 12.5, [80], { min: 190, max: 240 }, 18, u), B(12.5, false, 50, [80], { min: 190, max: 240 }, u, 17)] },
    { tempers: ['H32'], bands: [B(3, true, 40, [165], { min: 240 }, u, 10)] },
  ],
  'AW-5456': [
    { tempers: ['O'], bands: [B(3, true, 6.3, [130, 205], { min: 290, max: 365 }, 16, u), B(6.3, false, 50, [125, 205], { min: 285, max: 360 }, 16, 14)] },
    { tempers: ['H116'], bands: [B(3, true, 30, [230], { min: 315 }, 10, 10), B(30, false, 40, [215], { min: 305 }, u, 10), B(40, false, 50, [200], { min: 285 }, u, 10)] },
    { tempers: ['H321'], bands: [B(3, true, 12.5, [230, 315], { min: 315, max: 405 }, 12, u), B(12.5, false, 40, [215, 305], { min: 305, max: 385 }, u, 10), B(40, false, 50, [200, 295], { min: 285, max: 370 }, u, 10)] },
  ],
  'AW-5454': [
    { tempers: ['O', 'H111'], bands: [B(3, true, 40, [85], { min: 215 }, u, 10)] },
    { tempers: ['H32'], bands: [B(3, true, 40, [180], { min: 250 }, u, 10)] },
  ],
  'AW-5383': [
    { tempers: ['O', 'H111'], bands: [B(3, true, 40, [145], { min: 290 }, u, 17)] },
    { tempers: ['H116', 'H321'], bands: [B(3, true, 40, [220], { min: 305 }, u, 10)] },
  ],
  'AW-5059': [
    { tempers: ['O', 'H111'], bands: [B(3, true, 50, [160], { min: 330 }, u, 24)] },
    { tempers: ['H116', 'H321'], bands: [B(3, true, 20, [270], { min: 370 }, u, 10), B(20, false, 40, [260], { min: 360 }, u, 10)] },
  ],
};

/** Tabel 10.5: profil ekstrusi, batang, dan pipa. Elongasi: A50mm dan A. */
export const EXTRUDED: Record<string, Row[]> = {
  'AW-5059': [{ tempers: ['H112'], bands: [B(3, true, 50, [200], { min: 330 }, u, 10)] }],
  'AW-5083': [
    { tempers: ['O', 'H111'], bands: [B(3, true, 12.5, [110], { min: 270, max: 350 }, 10, u)] },
    { tempers: ['H112'], bands: [B(12.5, false, 50, [125], { min: 270, minExclusive: true }, u, 12)] },
  ],
  'AW-5086': [
    { tempers: ['O', 'H111'], bands: [B(3, true, 12.5, [95], { min: 240, max: 320 }, 15, u)] },
    { tempers: ['H112'], bands: [B(12.5, false, 50, [95], { min: 240, max: 320 }, u, 18)] },
  ],
  'AW-5383': [
    { tempers: ['O', 'H111'], bands: [B(3, true, 50, [145], { min: 290 }, u, 17)] },
    { tempers: ['H112'], bands: [B(3, true, 50, [190], { min: 310 }, u, 13)] },
  ],
  'AW-6005-A': [{ tempers: ['T5', 'T6'], bands: [B(3, true, 12.5, [215], { min: 260 }, 8, u), B(12.5, false, 50, [215], { min: 260 }, u, 6)] }],
  'AW-6061': [{ tempers: ['T5', 'T6'], bands: [B(3, true, 12.5, [240], { min: 260 }, 10, u), B(12.5, false, 50, [240], { min: 260 }, u, 8)] }],
  'AW-6082': [{ tempers: ['T5', 'T6'], bands: [B(3, true, 12.5, [260], { min: 310 }, 10, u), B(12.5, false, 50, [260], { min: 310 }, u, 8)] }],
};

const tOf = (ctx: AccCtx): number | null => {
  const v = num(ctx.t ?? '');
  return v !== null && v > 0 ? v : null;
};
const inBand = (t: number, b: Band) => (b.loIncl ? t >= b.lo : t > b.lo) && t <= b.hi;
const dm = (n: number) => String(n).replace('.', ',');
const bandText = (b: Band) => `${dm(b.lo)}${b.loIncl ? ' ≤' : ' <'} t ≤ ${dm(b.hi)} mm`;

const E = (key: string, label: string, req: Req, extra: Partial<AccParam> = {}): AccParam => ({ key, label, unit: '%', req, ...extra });

function chemParams(alloy: string): AccParam[] {
  const c = CHEM[alloy];
  const out: AccParam[] = [];
  for (const k of KEYS) {
    const req = parseReq(c[k]);
    if (req) out.push(E(k, k, req, alloy === 'AW-5059' && k === 'Ti' ? { note: 'Tabel mencetak "0,2" tanpa tanda ≤. Saya baca sebagai maks. 0,20; konfirmasi.' } : {}));
  }
  if (c.zr) out.push(E('Zr', 'Zr', parseReq(c.zr)!, { note: 'Persyaratan tambahan (kolom Additional requirements).' }));
  if (c.mnCr) out.push({ key: 'MnCr', label: 'Mn + Cr', unit: '%', req: { min: c.mnCr[0], max: c.mnCr[1] }, derive: { from: ['Mn', 'Cr'], fn: ([mn, cr]) => mn + cr }, note: 'Persyaratan tambahan (kolom Additional requirements).' });
  out.push(E('OtherSingle', 'Unsur lain, masing-masing', { max: 0.05 }, { optional: true, note: 'Unsur lain dianggap tambahan yang diizinkan; tidak perlu dispesifikasikan bila batasnya tidak terlampaui (catatan 2).' }));
  out.push(E('OtherTotal', 'Unsur lain, total', { max: c.total }, { optional: true }));
  return out;
}

function mechanicalParams(alloy: string, ctx: AccCtx): { params: AccParam[]; warnings: string[]; notes: string[] } {
  const extruded = ctx.product === 'extruded';
  const rows = (extruded ? EXTRUDED : PLATE)[alloy];
  const table = extruded ? 'Tabel 10.5 (profil ekstrusi, batang, dan pipa)' : 'Tabel 10.4 (pelat dan strip)';
  const warnings: string[] = [];
  const notes: string[] = [`${table}. Sifat mekanik berlaku untuk specimen longitudinal dan transversal; rentang tebal 3,0 sampai 50 mm.`];
  if (!rows) return { params: [], warnings: [`${alloy} tidak memiliki baris di ${table}.`], notes };
  const temper = ctx.temper ?? '';
  const tempers = Array.from(new Set(rows.flatMap((r) => r.tempers)));
  if (temper === '') return { params: [], warnings: [`Pilih kondisi material untuk melihat batas sifat mekanik. Tersedia untuk ${alloy}: ${tempers.join(', ')}.`], notes };
  const row = rows.find((r) => r.tempers.includes(temper));
  if (!row) return { params: [], warnings: [`Kondisi ${temper} tidak ada untuk ${alloy} di ${table}. Tersedia: ${tempers.join(', ')}.`], notes };
  const t = tOf(ctx);
  if (t === null) return { params: [], warnings: ['Isi tebal produk (t) untuk melihat batas sifat mekanik.'], notes };
  const band = row.bands.find((b) => inBand(t, b));
  if (!band) return { params: [], warnings: [`Tebal ${dm(t)} mm di luar rentang tabel untuk ${alloy} ${temper}: ${row.bands.map(bandText).join('; ')}.`], notes };
  const rmNote = band.rm.minExclusive ? 'Tabel mencetak "> 270": harus lebih besar dari nilai itu.' : alloy === 'AW-5456' && temper === 'H116' && !extruded ? 'Tabel mencetak nilai ini tanpa tanda ≥. Saya baca sebagai minimum, seperti kolom Rp0,2; konfirmasi.' : undefined;
  const params: AccParam[] = [
    { key: 'Rp02', label: 'Yield strength Rp0,2', unit: 'N/mm²', req: band.reh },
    { key: 'Rm', label: 'Kekuatan tarik Rm', unit: 'N/mm²', req: band.rm, note: rmNote },
  ];
  const wantA5d = (ctx.specimen ?? 'A50') === 'A5d';
  const a5Label = extruded ? 'A' : 'A5d';
  if (band.a50 !== undefined && band.a5d !== undefined) {
    if (wantA5d) params.push({ key: 'A5d', label: `Elongasi ${a5Label} (specimen bulat)`, unit: '%', req: { min: band.a5d } });
    else params.push({ key: 'A50', label: 'Elongasi A50mm (specimen pelat datar)', unit: '%', req: { min: band.a50 } });
  } else if (band.a50 !== undefined) params.push({ key: 'A50', label: 'Elongasi A50mm (specimen pelat datar)', unit: '%', req: { min: band.a50 } });
  else if (band.a5d !== undefined) params.push({ key: 'A5d', label: `Elongasi ${a5Label}`, unit: '%', req: { min: band.a5d } });
  if (alloy === 'AW-5754' && !extruded && band.lo === 12.5 && temper !== 'H32') {
    notes.push('Tabel 10.4 mencetak baris A5d AW-5754 O/H111/H112 sebagai "t > 2,5". Saya baca sebagai t > 12,5 (pasangan dari t ≤ 12,5); konfirmasi.');
  }
  if (!extruded && alloy.startsWith('AW-5') && ['H116', 'H32', 'H321'].includes(temper)) {
    params.push({
      key: 'NAMLT',
      label: 'Uji korosi intergranular NAMLT (ASTM G67): kehilangan massa',
      unit: 'mg/cm²',
      req: { max: 15 },
      optional: true,
      note: 'Sec. 10 A.9.5: produk rol seri 5xxx kondisi H116, H32, H321. Juga tanpa exfoliation corrosion dan pitting rating PB atau lebih baik pada ASTM G66 (ASSET). Penerimaan batch H116/H321 lewat pembandingan mikrostruktur (A.9.5.3).',
    });
  }
  return { params, warnings, notes };
}

function alloyGrade(alloy: string): AccGrade {
  const build = (ctx: AccCtx): Resolved => {
    const m = mechanicalParams(alloy, ctx);
    return {
      chemistry: chemParams(alloy),
      mechanical: m.params,
      warnings: m.warnings,
      notes: [...m.notes, 'Penyimpangan kecil dari komposisi yang ditetapkan boleh diterima atas kesepakatan BKI selama kesesuaian pemakaian tidak terganggu (A.7.2). Analisis manufaktur umumnya diterima; surveyor berhak meminta analisis pembanding (A.7.3).'],
    };
  };
  return { id: alloy, label: `KI ${alloy}`, family: alloy.startsWith('AW-5') ? 'Seri 5xxx (Al-Mg)' : 'Seri 6xxx (Al-Mg-Si)', chemistry: [], mechanical: [], build };
}

export const ALUMINIUM_SET: AcceptanceSet = {
  procedureId: 'C-H02E',
  source: 'Vol.V Sec. 10 Tabel 10.3, 10.4, 10.5 dan A.9.5, edisi Juli 2026',
  inputs: [
    {
      key: 'product',
      kind: 'select',
      label: 'Bentuk produk',
      defaultValue: 'plate',
      options: [
        { value: 'plate', label: 'Pelat dan strip' },
        { value: 'extruded', label: 'Profil ekstrusi, batang, pipa' },
      ],
    },
    {
      key: 'temper',
      kind: 'select',
      label: 'Kondisi material',
      defaultValue: '',
      options: [
        { value: '', label: 'Pilih kondisi' },
        { value: 'O', label: 'O' },
        { value: 'H111', label: 'H111' },
        { value: 'H112', label: 'H112' },
        { value: 'H116', label: 'H116' },
        { value: 'H321', label: 'H321' },
        { value: 'H32', label: 'H32' },
        { value: 'T5', label: 'T5' },
        { value: 'T6', label: 'T6' },
      ],
    },
    { key: 't', kind: 'number', label: 'Tebal produk t', unit: 'mm', hint: 'Menentukan batas mekanik dan elongasi (rentang tabel 3,0 sampai 50 mm).' },
    {
      key: 'specimen',
      kind: 'select',
      label: 'Specimen elongasi (bila tabel memuat keduanya)',
      defaultValue: 'A50',
      options: [
        { value: 'A50', label: 'A50mm (pelat datar)' },
        { value: 'A5d', label: 'A5d (bulat)' },
      ],
    },
  ],
  grades: Object.keys(CHEM).map(alloyGrade),
  notes: ['Kondisi O, H111, H112 untuk pelat sering tercetak bergabung di tabel (mis. "O/H111/H112"); pilih salah satunya.'],
};
