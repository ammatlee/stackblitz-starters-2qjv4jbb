/* Perhitungan penerimaan tahap Fabrication menurut IACS Rec. 47 Rev.10 Corr.1 (Oct 2025).
   Fungsi murni (tanpa React/Supabase). Angka disalin dari PDF; periksa ulang bila menambah baris.
   Rec. 47 Sec. 1.2: nilai dalam Standard = target; di luar Standard tetapi dalam Limit = boleh diterima;
   bila Limit tidak dicantumkan, nilai di luar Standard diputuskan Kelas. */

/** standard, limit: diterima. remedial: di luar Limit tetapi Rec. 47 punya perbaikan lokal (Tabel 9.x).
 *  luar: di luar batas tanpa perbaikan lokal (perbaikan besar atau keputusan Kelas). */
export type Band = 'standard' | 'limit' | 'bersyarat' | 'kelas' | 'remedial' | 'luar' | 'tidak_berlaku' | 'belum';

export const BAND_LABEL: Record<Band, string> = {
  standard: 'Dalam Standard',
  limit: 'Dalam Limit (diterima)',
  bersyarat: 'Dalam Limit, tetap perlu tindakan',
  kelas: 'Di luar Standard: keputusan Kelas',
  remedial: 'Di luar Limit: perlu perbaikan',
  luar: 'Di luar batas',
  tidak_berlaku: 'Tidak berlaku',
  belum: 'Belum diukur',
};

/** Teks tindakan Rec. 47 yang termasuk perbaikan besar (insert plate, lepas dan sesuaikan ulang, collar plate). */
const MAJOR_REMEDY = /insert plate|collar plate|lepas dan sesuaikan|disejajarkan ulang/i;
export const isMajorRemedy = (action: string | null): boolean => action !== null && MAJOR_REMEDY.test(action);

/** Di luar Limit dengan perbaikan lokal yang tercantum di Rec. 47 = band 'remedial'; perbaikan besar tetap 'luar'. */
/** Dalam Limit tetapi Tabel 9.x tetap meminta tindakan = band 'bersyarat' (tidak ditandai hijau). */
function withRemedy<T extends { band: Band }>(chk: T, action: string | null): T {
  if (action === null) return chk;
  if (chk.band === 'limit') return { ...chk, band: 'bersyarat' };
  return chk.band === 'luar' && !isMajorRemedy(action) ? { ...chk, band: 'remedial' } : chk;
}

/** Nilai mutlak terhadap Standard dan Limit. std null = tabel tidak punya Standard; lim null = tabel tidak punya Limit. */
export function bandOf(absValue: number | null, std: number | null, lim: number | null): Band {
  if (absValue === null || !Number.isFinite(absValue)) return 'belum';
  const v = Math.abs(absValue);
  const eps = 1e-9;
  if (std !== null && v <= std + eps) return 'standard';
  if (lim !== null && v <= lim + eps) return 'limit';
  if (std === null && lim === null) return 'belum';
  return 'luar';
}

/** Pesan pendek untuk band 'luar' menurut ada tidaknya Limit. */
export const outsideNote = (lim: number | null): string =>
  lim === null ? 'Tabel tidak memuat Limit: keputusan ada di Kelas (Rec. 47 Sec. 1.2).' : 'Melewati Limit: perbaiki sesuai Rec. 47 Tabel 9.x atau ajukan ke Kelas.';

export type Check = { band: Band; std: number | null; lim: number | null; value: number | null };

const make = (value: number | null, std: number | null, lim: number | null): Check => ({ band: bandOf(value, std, lim), std, lim, value });

/* ------------------------------------------------------------------ Keel deflection (Tabel 6.8) */

/** Tabel 6.8, "Deformation for the whole length": ±50 mm per 100 m terhadap garis keel sighting. */
export const KEEL_MM_PER_100M = 50;

/** Toleransi seluruh panjang (mm), diskalakan lurus terhadap panjang L (m). Skala ini tafsiran dari "per 100 m". */
export const keelAllowance = (lengthM: number | null): number | null => (lengthM === null || lengthM <= 0 ? null : (KEEL_MM_PER_100M * lengthM) / 100);

export type KeelResult = { count: number; maxPos: number | null; maxNeg: number | null; maxAbs: number | null; allowed: number | null; check: Check };

/** readings: simpangan terhadap garis sighting (mm), bertanda (+ di atas garis, - di bawah). null diabaikan. */
export function keelDeflection(readings: (number | null)[], lengthM: number | null): KeelResult {
  const v = readings.filter((x): x is number => x !== null && Number.isFinite(x));
  const allowed = keelAllowance(lengthM);
  if (v.length === 0) return { count: 0, maxPos: null, maxNeg: null, maxAbs: null, allowed, check: make(null, allowed, null) };
  const maxPos = Math.max(0, ...v);
  const maxNeg = Math.min(0, ...v);
  const maxAbs = Math.max(Math.abs(maxPos), Math.abs(maxNeg));
  return { count: v.length, maxPos, maxNeg, maxAbs, allowed, check: make(allowed === null ? null : maxAbs, allowed, null) };
}

/** Baris lain di Tabel 6.8 (bentuk lambung). Hanya Standard, tanpa Limit. */
export const SHAPE_CHECKS: { key: string; label: string; std: number; hint: string }[] = [
  { key: 'bulkheads', label: 'Deformasi antara dua sekat berdekatan', std: 15, hint: 'Rec. 47 Tabel 6.8' },
  { key: 'fore', label: 'Cocking-up fore body', std: 30, hint: 'Diukur dari garis desain.' },
  { key: 'aft', label: 'Cocking-up aft body', std: 20, hint: 'Diukur dari garis desain.' },
  { key: 'floor', label: 'Rise of floor di midship', std: 15, hint: 'Diukur dari garis desain.' },
];

export const checkShape = (key: string, measured: number | null): Check => {
  const row = SHAPE_CHECKS.find((r) => r.key === key);
  return make(measured, row ? row.std : null, null);
};

/* ------------------------------------------------------------------ Dimensional (Tabel 6.9) */

export type MainDim = 'L' | 'B' | 'D';

export const MAIN_DIMS: { key: MainDim; label: string; minM: number; where: string }[] = [
  { key: 'L', label: 'Length between perpendiculars (L)', minM: 100, where: 'Berlaku untuk kapal panjang 100 m ke atas. Titik pertemuan keel dengan lengkung steven boleh menggantikan fore perpendicular.' },
  { key: 'B', label: 'Moulded breadth di midship (B)', minM: 15, where: 'Berlaku untuk lebar 15 m ke atas, diukur di upper deck.' },
  { key: 'D', label: 'Moulded depth di midship (D)', minM: 10, where: 'Berlaku untuk depth 10 m ke atas, diukur sampai upper deck.' },
];

export type MainDimResult = { applicable: boolean; deviationMm: number | null; tolMm: number | null; check: Check };

/** Toleransi ±X/1000 dengan X dalam mm; X = ukuran desain, jadi nilainya (mm) sama dengan ukuran desain dalam m. */
export function mainDimension(kind: MainDim, designM: number | null, measuredM: number | null): MainDimResult {
  const def = MAIN_DIMS.find((d) => d.key === kind)!;
  if (designM === null || designM <= 0) return { applicable: true, deviationMm: null, tolMm: null, check: make(null, null, null) };
  const tol = designM; // (designM * 1000 mm) / 1000
  const dev = measuredM === null ? null : (measuredM - designM) * 1000;
  if (designM < def.minM) return { applicable: false, deviationMm: dev, tolMm: null, check: { band: 'tidak_berlaku', std: null, lim: null, value: dev } };
  return { applicable: true, deviationMm: dev, tolMm: tol, check: make(dev, tol, null) };
}

/* ------------------------------------------------------------------ Block assembly (Tabel 6.6) */

export type BlockType = 'flatPlate' | 'curvedPlate' | 'flatCubic' | 'curvedCubic';
export type BlockParam = 'lb' | 'distortion' | 'squareness' | 'interior' | 'twist' | 'upperLower';

export const BLOCK_TYPES: { key: BlockType; label: string; cubic: boolean; note?: string }[] = [
  { key: 'flatPlate', label: 'Flat plate assembly', cubic: false },
  { key: 'curvedPlate', label: 'Curved plate assembly', cubic: false, note: 'Diukur sepanjang girth.' },
  { key: 'flatCubic', label: 'Flat cubic assembly', cubic: true },
  { key: 'curvedCubic', label: 'Curved cubic assembly', cubic: true, note: 'Diukur sepanjang girth.' },
];

export const BLOCK_PARAMS: { key: BlockParam; label: string; cubicOnly?: boolean }[] = [
  { key: 'lb', label: 'Length and breadth' },
  { key: 'distortion', label: 'Distortion' },
  { key: 'squareness', label: 'Squareness' },
  { key: 'interior', label: 'Deviation of interior members from plate' },
  { key: 'twist', label: 'Twist', cubicOnly: true },
  { key: 'upperLower', label: 'Deviation between upper and lower plate', cubicOnly: true },
];

type StdLim = { std: number; lim: number };

/** Tabel 6.6 (hlm. 17 dan 18). Semua nilai ± mm; "Deviation of interior members" tertulis tanpa ± di dokumen. */
export const BLOCK_TABLE: Record<BlockType, Partial<Record<BlockParam, StdLim>>> = {
  flatPlate: { lb: { std: 4, lim: 6 }, distortion: { std: 10, lim: 20 }, squareness: { std: 5, lim: 10 }, interior: { std: 5, lim: 10 } },
  curvedPlate: { lb: { std: 4, lim: 8 }, distortion: { std: 10, lim: 20 }, squareness: { std: 10, lim: 15 }, interior: { std: 5, lim: 10 } },
  flatCubic: { lb: { std: 4, lim: 6 }, distortion: { std: 10, lim: 20 }, squareness: { std: 5, lim: 10 }, interior: { std: 5, lim: 10 }, twist: { std: 10, lim: 20 }, upperLower: { std: 5, lim: 10 } },
  curvedCubic: { lb: { std: 4, lim: 8 }, distortion: { std: 10, lim: 20 }, squareness: { std: 10, lim: 15 }, interior: { std: 5, lim: 10 }, twist: { std: 15, lim: 25 }, upperLower: { std: 7, lim: 15 } },
};

export const blockLimits = (t: BlockType, p: BlockParam): StdLim | null => BLOCK_TABLE[t][p] ?? null;

export function checkBlock(t: BlockType, p: BlockParam, measured: number | null): Check {
  const l = blockLimits(t, p);
  return l ? make(measured, l.std, l.lim) : make(measured, null, null);
}

/** Levelling = twist pada cubic assembly (Tabel 6.6). */
export const checkTwist = (curved: boolean, measured: number | null): Check => checkBlock(curved ? 'curvedCubic' : 'flatCubic', 'twist', measured);

/** Selisih ukuran terhadap ukuran desain (mm), untuk Length and Breadth block. */
export const sizeDeviation = (designMm: number | null, measuredMm: number | null): number | null => (designMm === null || measuredMm === null ? null : measuredMm - designMm);

/* ------------------------------------------------------------------ Fairness pelat (Tabel 6.10 dan 6.11) */

/** Tabel 6.10: fairness pelat antar frame, nilai maksimum lenturan (mm). */
export const FAIR_BETWEEN: { key: string; label: string; std: number; lim: number }[] = [
  { key: 'shellPar', label: 'Shell plate, bagian paralel (sisi dan dasar)', std: 4, lim: 8 },
  { key: 'shellEnd', label: 'Shell plate, bagian haluan dan buritan', std: 5, lim: 8 },
  { key: 'tankTop', label: 'Tank top plate', std: 4, lim: 8 },
  { key: 'bulkhead', label: 'Bulkhead (longitudinal, transversal, swash)', std: 6, lim: 8 },
  { key: 'strPar', label: 'Strength deck, bagian paralel', std: 4, lim: 8 },
  { key: 'strEnd', label: 'Strength deck, haluan dan buritan', std: 6, lim: 9 },
  { key: 'strCov', label: 'Strength deck, bagian tertutup (covered)', std: 7, lim: 9 },
  { key: 'secBare', label: 'Second deck, bare', std: 6, lim: 8 },
  { key: 'secCov', label: 'Second deck, covered', std: 7, lim: 9 },
  { key: 'fcBare', label: 'Forecastle / poop deck, bare', std: 4, lim: 8 },
  { key: 'fcCov', label: 'Forecastle / poop deck, covered', std: 6, lim: 9 },
  { key: 'ssBare', label: 'Superstructure deck, bare', std: 4, lim: 6 },
  { key: 'ssCov', label: 'Superstructure deck, covered', std: 7, lim: 9 },
  { key: 'hwOut', label: 'House wall, outside', std: 4, lim: 6 },
  { key: 'hwIn', label: 'House wall, inside', std: 6, lim: 8 },
  { key: 'hwCov', label: 'House wall, covered', std: 7, lim: 9 },
  { key: 'interior', label: 'Interior member (web girder, dll.)', std: 5, lim: 7 },
  { key: 'dbFloor', label: 'Floor dan girder di double bottom', std: 5, lim: 8 },
];

export const checkFairBetween = (key: string, measured: number | null): Check => {
  const r = FAIR_BETWEEN.find((x) => x.key === key);
  return make(measured, r ? r.std : null, r ? r.lim : null);
};

/** Tabel 6.11: fairness pelat dengan frame, ±k·l/1000. k null = tidak dicantumkan. */
export const FAIR_WITH: { key: string; label: string; kStd: number | null; kLim: number }[] = [
  { key: 'shellPar', label: 'Shell plate, bagian paralel', kStd: 2, kLim: 3 },
  { key: 'shellEnd', label: 'Shell plate, haluan dan buritan', kStd: 3, kLim: 4 },
  { key: 'strDeck', label: 'Strength deck (tanpa cross deck) dan top plate double bottom', kStd: 3, kLim: 4 },
  { key: 'bulkhead', label: 'Bulkhead', kStd: null, kLim: 5 },
  { key: 'accom', label: 'Akomodasi di atas strength deck dan lainnya', kStd: 5, kLim: 6 },
];

/** Panjang l minimum 3000 mm (span frame, diukur satu transverse space). */
export const FAIR_WITH_MIN_SPAN = 3000;

export function checkFairWith(key: string, spanMm: number | null, measured: number | null): Check & { span: number | null } {
  const r = FAIR_WITH.find((x) => x.key === key);
  if (!r || spanMm === null || spanMm <= 0) return { ...make(null, null, null), span: null };
  const l = Math.max(spanMm, FAIR_WITH_MIN_SPAN);
  const std = r.kStd === null ? null : (r.kStd * l) / 1000;
  const lim = (r.kLim * l) / 1000;
  return { ...make(measured, std, lim), span: l };
}

/* ------------------------------------------------------------------ Deformasi komponen (Tabel 6.1, 6.2, 6.4) */

export type MemberNeed = 'a' | 't' | 'D' | 'dmax';
export type MemberCheck = {
  key: string;
  label: string;
  unit: string;
  needs: MemberNeed | null;
  /** Keterangan satuan acuan ("per 100 mm", "per 10 m"): isi nilai yang sudah dinormalkan ke acuan itu. */
  basis?: string;
  std: (p: number | null) => number | null;
  lim: (p: number | null) => number | null;
  ref: string;
};

const need = (p: number | null, f: (x: number) => number): number | null => (p === null ? null : f(p));

export const MEMBER_CHECKS: MemberCheck[] = [
  { key: 'flangeBreadth', label: 'Lebar flange longitudinal / bracket (selisih dari ukuran benar)', unit: 'mm', needs: null, std: () => 3, lim: () => 5, ref: 'Tabel 6.1, hlm. 11' },
  { key: 'flangeAngle', label: 'Sudut flange-web terhadap template', unit: 'mm', needs: null, basis: 'per 100 mm lebar flange', std: () => 3, lim: () => 5, ref: 'Tabel 6.1, hlm. 11' },
  { key: 'flangeStraight', label: 'Kelurusan flanged longitudinal dalam bidang flange dan web', unit: 'mm', needs: null, basis: 'per 10 m', std: () => 10, lim: () => 25, ref: 'Tabel 6.1, hlm. 11' },
  { key: 'builtTilt', label: 'Built-up frame / longitudinal: kemiringan flange terhadap web', unit: 'mm', needs: null, basis: 'per 100 mm lebar flange (a)', std: () => 1.5, lim: () => 3, ref: 'Tabel 6.2, hlm. 12' },
  { key: 'facePlate', label: 'Distorsi face plate d', unit: 'mm', needs: 'a', basis: 'a = lebar face plate (mm)', std: (a) => need(a, (x) => 3 + x / 100), lim: (a) => need(a, (x) => 5 + x / 100), ref: 'Tabel 6.2, hlm. 12' },
  { key: 'builtStraight', label: 'Distorsi built-up longitudinal, frame, girder, web dalam bidang web dan flange', unit: 'mm', needs: null, basis: 'per 10 m panjang', std: () => 10, lim: () => 25, ref: 'Tabel 6.2, hlm. 12' },
  { key: 'pillar', label: 'Lengkung pillar antar geladak', unit: 'mm', needs: null, std: () => 4, lim: () => 6, ref: 'Tabel 6.4, hlm. 15' },
  { key: 'cylDiameter', label: 'Selisih diameter struktur silinder (pillar, mast, post)', unit: 'mm', needs: 'D', basis: 'D = diameter (mm)', std: (d) => need(d, (x) => Math.min(x / 200, 5)), lim: (d) => need(d, (x) => Math.min(x / 150, 7.5)), ref: 'Tabel 6.4, hlm. 15' },
  { key: 'tripping', label: 'Distorsi tepi bebas tripping bracket / small stiffener (a)', unit: 'mm', needs: 't', basis: 't = tebal (mm)', std: (t) => need(t, (x) => x / 2), lim: (t) => t, ref: 'Tabel 6.4, hlm. 15' },
  { key: 'ovality', label: 'Ovality struktur silinder (dmax − dmin)', unit: 'mm', needs: 'dmax', basis: 'dmax = diameter terbesar (mm)', std: () => null, lim: (d) => need(d, (x) => 0.02 * x), ref: 'Tabel 6.4, hlm. 15' },
];

export function checkMember(key: string, param: number | null, measured: number | null): Check {
  const m = MEMBER_CHECKS.find((x) => x.key === key);
  if (!m) return make(null, null, null);
  if (m.needs !== null && param === null) return make(null, null, null);
  return make(measured, m.std(param), m.lim(param));
}

/* ------------------------------------------------------------------ Fit-up: alignment, gap, jarak las (Tabel 7.x, 8.x, 9.x) */

export type AlignCtx = { strength: boolean; t: number | null; b: number | null; L: number | null };
export type AlignNeed = 't' | 'b' | 'L';

export type AlignCheck = {
  key: string;
  label: string;
  needs: AlignNeed;
  needLabel: string;
  /** Apakah pilihan strength member / lainnya mempengaruhi batas. */
  usesStrength: boolean;
  limits: (c: AlignCtx) => { std: number | null; lim: number | null } | null;
  action: (a: number, c: AlignCtx) => string | null;
  ref: string;
  note?: string;
  /** Peringatan tafsiran untuk konteks tertentu (mis. Standard melebihi Limit). */
  warn?: (c: AlignCtx) => string | null;
};

const cap4 = (x: number) => Math.min(x, 4);

export const ALIGN_CHECKS: AlignCheck[] = [
  {
    key: 'butt', label: 'Alignment butt weld', needs: 't', needLabel: 'Tebal pelat yang lebih tipis t (mm)', usesStrength: true,
    limits: (c) => (c.t === null ? null : { std: null, lim: cap4((c.strength ? 0.15 : 0.2) * c.t) }),
    action: (a, c) => (c.t === null ? null : a > cap4((c.strength ? 0.15 : 0.2) * c.t) ? 'Lepas dan sesuaikan ulang (release and adjust).' : null),
    ref: 'Tabel 7.1 (hlm. 24) dan 9.1 (hlm. 34)',
    note: 'Batas maksimum 4,0 mm berlaku untuk kedua kategori.',
  },
  {
    key: 'fillet', label: 'Alignment fillet weld (member berlawanan)', needs: 't', needLabel: 'Tebal member yang lebih tipis t1 (mm)', usesStrength: true,
    limits: (c) => (c.t === null ? null : { std: null, lim: c.strength ? c.t / 3 : c.t / 2 }),
    action: (a, c) => {
      if (c.t === null) return null;
      const lim = c.strength ? c.t / 3 : c.t / 2;
      if (a <= lim) return null;
      if (c.strength) return a <= c.t / 2 ? 'Umumnya throat las dinaikkan 10%.' : 'Lepas dan sesuaikan ulang pada jarak minimal 50a.';
      return 'Lepas dan sesuaikan ulang pada jarak minimal 30a.';
    },
    ref: 'Tabel 7.1 (hlm. 24) dan 9.1 (hlm. 34)',
    note: 'Bila t3 (pelat tengah) lebih tipis dari t1, pakai t3 sebagai pengganti t1. Boleh dicek dengan heel line.',
  },
  {
    key: 'tflange', label: 'Alignment flange T-longitudinal', needs: 'b', needLabel: 'Lebar flange b (mm)', usesStrength: false,
    limits: (c) => (c.b === null ? null : { std: 0.04 * c.b, lim: 8 }),
    action: (a, c) => {
      if (c.b === null) return null;
      if (a <= 0.04 * c.b) return null;
      if (a <= 0.08 * c.b && a <= 8) return 'Gerinda sudut hingga taper halus, panjang minimal 3a.';
      return 'Lepas dan sesuaikan ulang pada jarak minimal 50a.';
    },
    ref: 'Tabel 7.2 (hlm. 25) dan 9.1 (hlm. 34)',
    note: 'Standard berlaku untuk strength member.',
  },
  {
    key: 'tbar', label: 'Alignment tinggi T-bar, L-angle bar, bulb', needs: 't', needLabel: 'Tebal web t (mm)', usesStrength: true,
    limits: (c) => (c.t === null ? null : { std: Math.min((c.strength ? 0.15 : 0.2) * c.t, 3), lim: 3 }),
    action: (a, c) => {
      if (c.t === null) return null;
      if (a <= 3) return null; // Tabel 9.1 baru meminta tindakan di atas 3 mm
      if (a <= 6) return 'Bangun dengan pengelasan (build up).';
      return c.strength ? 'Lepas dan sesuaikan ulang pada jarak minimal 50a.' : 'Lepas dan sesuaikan ulang pada jarak minimal 30a.';
    },
    ref: 'Tabel 7.2 (hlm. 25) dan 9.1 (hlm. 34)',
    warn: (c) => (c.t !== null && (c.strength ? 0.15 : 0.2) * c.t > 3 ? `Rumus Standard memberi ${fmtMm((c.strength ? 0.15 : 0.2) * c.t)} mm, lebih besar dari Limit 3 mm. Kalkulator membatasi Standard di 3 mm; tafsiran lain harus disepakati dengan Kelas.` : null),
  },
  {
    key: 'panel', label: 'Alignment panel stiffener (d)', needs: 'L', needLabel: 'Panjang L antar titik acuan (mm)', usesStrength: false,
    limits: (c) => (c.L === null ? null : { std: c.L / 50, lim: null }),
    action: () => null,
    ref: 'Tabel 7.2, hlm. 25',
    note: 'Tabel tidak memuat Limit dan tindakan perbaikan untuk baris ini.',
  },
];

export function checkAlign(key: string, c: AlignCtx, measured: number | null): (Check & { action: string | null }) | null {
  const def = ALIGN_CHECKS.find((x) => x.key === key);
  if (!def) return null;
  const l = def.limits(c);
  if (!l) return { ...make(null, null, null), action: null };
  const chk = make(measured, l.std, l.lim);
  const action = measured !== null && chk.band !== 'standard' && !(chk.band === 'limit' && l.std === null) ? def.action(Math.abs(measured), c) : null;
  return { ...withRemedy(chk, action), action };
}

export type GapKey = 'bracket' | 'lap' | 'beamFrame' | 'cutout' | 'tee' | 'sbTee' | 'sbTeeBack' | 'jTee' | 'dbTee' | 'buttNoBack' | 'buttBack' | 'saw';

export type GapCheck = {
  key: GapKey;
  label: string;
  std: number;
  /** null = tabel tidak memuat Limit. */
  lim: number | null;
  /** Batas bawah Standard (hanya butt dengan backing strip: 3 sampai 9 mm). */
  stdMin?: number;
  needsT?: boolean;
  action: (g: number, t: number | null) => string | null;
  ref: string;
};

const gapInc = (over: number) => `Panjang kaki las dinaikkan sebesar kelebihan gap di atas ${over} mm.`;

export const GAP_CHECKS: GapCheck[] = [
  {
    key: 'bracket', label: 'Gap bracket / intercostal dengan stiffener', std: 2, lim: 3,
    action: (g) => (g <= 3 ? null : g <= 5 ? gapInc(3) : g <= 10 ? 'Chamfer 30° sampai 40°, bangun dengan pengelasan memakai backing.' : 'Perbesar gap sekitar 50 mm dan pasang collar plate (b = 2t + 25 mm, min. 50 mm).'),
    ref: 'Tabel 7.2 (hlm. 25) dan 9.2 (hlm. 35)',
  },
  {
    key: 'lap', label: 'Gap lap weld', std: 2, lim: 3,
    action: (g) => (g <= 3 ? null : g <= 5 ? gapInc(3) : 'Member harus disejajarkan ulang.'),
    ref: 'Tabel 7.2 (hlm. 25) dan 9.1 (hlm. 34)',
  },
  {
    key: 'beamFrame', label: 'Gap beam dengan frame', std: 2, lim: 5,
    action: (g) => (g <= 3 ? null : g <= 5 ? gapInc(3) : 'Lepas dan sesuaikan ulang.'),
    ref: 'Tabel 7.3 (hlm. 26) dan 9.2 (hlm. 35)',
  },
  {
    key: 'cutout', label: 'Gap di sekitar cut-out stiffener (s)', std: 2, lim: 3,
    action: (g) => (g <= 3 ? null : g <= 5 ? gapInc(2) : g <= 10 ? 'Chamfer nib dan bangun dengan pengelasan.' : 'Potong nib dan pasang collar plate setinggi nib (b = 20 sampai 50 mm).'),
    ref: 'Tabel 7.3 (hlm. 26) dan 9.3 (hlm. 36)',
  },
  {
    key: 'tee', label: 'Gap tee fillet / inclined fillet', std: 2, lim: 3, needsT: true,
    action: (g, t) => {
      if (g <= 3) return null;
      if (g <= 5) return 'Panjang kaki dinaikkan menjadi kaki Rule + (G − 2) mm.';
      if (g > 16 || (t !== null && g > 1.5 * t)) return 'Pasang insert plate, lebar minimal 300 mm.';
      return 'Chamfer 30° sampai 45°, bangun dengan pengelasan satu sisi (backing strip bila perlu), gerinda, lalu las.';
    },
    ref: 'Tabel 8.3 (hlm. 29) dan 9.6 (hlm. 39)',
  },
  {
    key: 'sbTee', label: 'Gap single bevel tee', std: 3, lim: null,
    action: (g) => (g <= 3 ? null : g <= 5 ? 'Bangun dengan las (build up weld).' : g <= 16 ? 'Bangun dengan pengelasan (backing strip bila perlu), lepas backing, back gouge, back weld.' : 'Sisipkan pelat baru, lebar minimal 300 mm.'),
    ref: 'Tabel 8.3 (hlm. 29) dan 9.7 (hlm. 40)',
  },
  {
    key: 'sbTeeBack', label: 'Gap single bevel tee dengan permanent backing', std: 6, stdMin: 4, lim: 16,
    action: () => null,
    ref: 'Tabel 8.3 (hlm. 29), biasanya tidak untuk strength member',
  },
  {
    key: 'jTee', label: 'Gap single / double J bevel tee', std: 4, stdMin: 2.5, lim: null,
    action: (g) => (g <= 4 ? null : g <= 5 ? 'Bangun dengan las (build up weld), seperti single bevel tee.' : g <= 16 ? 'Bangun dengan pengelasan memakai backing, lepas backing, back gouge, back weld.' : 'Insert plate, tinggi minimal 300 mm.'),
    ref: 'Tabel 8.4 (hlm. 30), 9.7 dan 9.8 (hlm. 40 dan 41)',
  },
  {
    key: 'dbTee', label: 'Gap double bevel tee (t > 19)', std: 3, lim: null,
    action: (g) => (g <= 5 ? null : g <= 16 ? 'Bangun dengan backing bar keramik atau yang disetujui, lepas, back gouge, back weld.' : 'Insert plate, tinggi minimal 300 mm.'),
    ref: 'Tabel 8.4 (hlm. 30) dan 9.8 (hlm. 41)',
  },
  {
    key: 'buttNoBack', label: 'Gap butt manual / semi-otomatis (square, bevel, vee, tanpa backing)', std: 3, lim: 5, needsT: true,
    action: (g, t) => {
      if (g <= 5) return null;
      if (g <= 10 && t !== null && t <= 5) return 'Square butt: chamfer 45° dan bangun dengan pengelasan.';
      const maxG = t === null ? 25 : Math.min(25, 1.5 * t);
      if (g > maxG) return 'Pasang insert plate, lebar minimal 300 mm.';
      return 'Bangun gap dengan pengelasan di satu atau kedua tepi hingga maksimum 0,5t, pakai backing strip bila perlu. Backing dilepas, di-back gouge, lalu seal weld.';
    },
    ref: 'Tabel 8.1 (hlm. 27) dan 9.4 (hlm. 37)',
  },
  {
    key: 'buttBack', label: 'Gap single vee butt, satu sisi dengan backing strip', std: 9, stdMin: 3, lim: 16,
    action: (g, t) => {
      if (g <= 16) return null;
      const maxG = t === null ? 25 : Math.min(25, 1.5 * t);
      return g > maxG ? 'Pasang insert plate, lebar minimal 300 mm.' : 'Bangun gap dengan pengelasan di satu atau kedua tepi sampai batas Limit (lebih baik sampai Standard). Backing dilepas, di-back gouge, lalu seal weld.';
    },
    ref: 'Tabel 8.2 (hlm. 28) dan 9.5 (hlm. 38)',
  },
  {
    key: 'saw', label: 'Gap butt las otomatis SAW', std: 0.8, lim: 2,
    action: () => null,
    ref: 'Tabel 8.6, hlm. 32',
  },
];

export type GapResult = Check & { action: string | null };

export function checkGap(key: GapKey, g: number | null, t: number | null): GapResult {
  const def = GAP_CHECKS.find((x) => x.key === key);
  if (!def) return { ...make(null, null, null), action: null };
  let chk = make(g, def.std, def.lim);
  // Tabel 8.2 tidak memberi batas bawah Limit: gap di bawah Standard minimum diputuskan Kelas.
  if (def.stdMin !== undefined && g !== null && g < def.stdMin) chk = { ...chk, band: 'kelas' };
  const action = g !== null && chk.band !== 'standard' ? def.action(g, t) : null;
  return { ...withRemedy(chk, action), action };
}

/** Tabel 8.7: jarak minimum antar las (mm). */
export const DISTANCE_CHECKS: { key: string; label: string; std: number | null; lim: number | null; ref: string; action?: string }[] = [
  { key: 'scallopStrength', label: 'Scallop di atas weld seam, strength member (d)', std: null, lim: 5, ref: 'Tabel 8.7 (hlm. 33)', action: 'Potong lubang dan gerinda halus sampai jarak tercapai (Tabel 9.10).' },
  { key: 'buttFilletStrength', label: 'Butt weld ke fillet weld, strength member (d)', std: null, lim: 10, ref: 'Tabel 8.7 (hlm. 33)' },
  { key: 'cutout', label: 'Butt weld ke cut-out (d)', std: 30, lim: null, ref: 'Tabel 8.7 (hlm. 33), hanya Standard: di bawah 30 mm diputuskan Kelas (Sec. 1.2)' },
  { key: 'margin', label: 'Butt weld pada margin plate (d)', std: 300, lim: 150, ref: 'Tabel 8.7 (hlm. 33)' },
];

/** Jarak minimum: band 'standard' bila ≥ Standard; 'limit' bila ≥ Limit; selain itu 'luar'. */
export function checkDistance(key: string, d: number | null): { band: Band; min: number | null; limitMin: number | null; action: string | null } {
  const def = DISTANCE_CHECKS.find((x) => x.key === key);
  if (!def) return { band: 'belum', min: null, limitMin: null, action: null };
  if (d === null || !Number.isFinite(d)) return { band: 'belum', min: def.std, limitMin: def.lim, action: null };
  const stdMin = def.std ?? def.lim ?? 0;
  const band: Band = d >= stdMin ? 'standard' : def.lim !== null && d >= def.lim ? 'limit' : 'luar';
  const action = band === 'luar' ? def.action ?? null : null;
  return { band: withRemedy({ band }, action).band, min: def.std, limitMin: def.lim, action };
}

/* ------------------------------------------------------------------ Undercut (Tabel 8.5 dan 9.9) */

export type UndercutKind = 'butt' | 'fillet';

/** Limit undercut D (mm): butt strength member 0,5; butt lainnya 0,8; fillet 0,8. Tabel tidak memuat Standard. */
export const undercutLimit = (kind: UndercutKind, strength: boolean): number => (kind === 'butt' && strength ? 0.5 : 0.8);

/** Tabel 9.9: sampai 1 mm boleh digerinda halus (lokal) atau diisi las; di atas 1 mm wajib diisi las. */
export function checkUndercut(kind: UndercutKind, strength: boolean, d: number | null): Check & { action: string | null } {
  const lim = undercutLimit(kind, strength);
  const chk = make(d, null, lim);
  if (d === null || !Number.isFinite(d)) return { ...chk, action: null };
  if (chk.band !== 'luar') return { ...chk, action: null };
  const action = d <= 1 + 1e-9 ? 'Undercut digerinda halus (lokal saja) atau diisi las.' : 'Undercut diisi las (D di atas 1 mm).';
  return { ...withRemedy(chk, action), action };
}

/* ------------------------------------------------------------------ Profil las (Tabel 8.5 dan 9.9) */

const ANGLE_FIX = 'Gerinda, dan las bila perlu, sampai θ ≤ 90°.';

/** Toe angle: butt Standard θ ≤ 60° dan Limit 90°; fillet hanya Limit 90°. */
export function checkToeAngle(kind: UndercutKind, theta: number | null): Check & { action: string | null } {
  const chk = make(theta, kind === 'butt' ? 60 : null, 90);
  const action = chk.band === 'luar' ? ANGLE_FIX : null;
  return { ...withRemedy(chk, action), action };
}

/** Tinggi reinforcement butt h: Standard ≤ 6 mm, tanpa Limit. */
export const checkReinforcement = (h: number | null): Check => make(h, 6, null);

/** Kaki s atau throat a fillet: minimal 0,9 × desain (pada las pendek). */
export function checkFilletSize(design: number | null, measured: number | null): Check & { action: string | null } {
  if (design === null || design <= 0) return { ...make(null, null, null), action: null };
  const min = 0.9 * design;
  if (measured === null || !Number.isFinite(measured)) return { band: 'belum', std: null, lim: min, value: null, action: null };
  const ok = measured >= min - 1e-9;
  const action = ok ? null : 'Tambah kaki atau throat dengan las tumpang. Short bead minimum: Tabel 9.14.';
  return { band: ok ? 'limit' : 'remedial', std: null, lim: min, value: measured, action };
}

/* ------------------------------------------------------------------ Penampil angka */

export const fmtMm = (v: number | null, d = 2): string => (v === null || !Number.isFinite(v) ? '—' : v.toLocaleString('id-ID', { maximumFractionDigits: d }));

/** Batas dalam teks: "± 4" atau "≤ 3,5". */
export const limitText = (std: number | null, lim: number | null, unit = 'mm'): string => {
  const parts: string[] = [];
  if (std !== null) parts.push(`Standard ${fmtMm(std)} ${unit}`);
  if (lim !== null) parts.push(`Limit ${fmtMm(lim)} ${unit}`);
  return parts.length ? parts.join(' · ') : 'Batas belum bisa dihitung';
};
