/**
 * Rumus mandiri (tanpa data kapal): dipakai halaman /rumus dan modul Propulsi (lib/classValidity/propulsiCalc.ts).
 * Fungsi murni (tanpa React/Supabase). Angka batas tetap hanya ada di lib/classValidity/surveyRules.ts.
 */
import { shaftLimits, rudderMax, minDiameter, segelsFor, SEGEL_M, ANCHOR_MIN_RATIO, CHAIN_MIN_RATIO, LINER_WEAR_PCT } from './classValidity/surveyRules';
import type { DminCfg, ShaftSys, Verdict } from './classValidity/surveyRules';

/** Clearance poros terhadap batas Rules. D = diameter liner bila ada, kalau tidak diameter poros. Batas manual pabrikan menggantikan batas atas Rules. */
export function clearanceCheck(sys: ShaftSys, cond: 'new' | 'max', shaftD: number | null, linerD: number | null, actual: number | null, manual: number | null) {
  const d = linerD ?? shaftD;
  const { lo, hi: hiRule } = shaftLimits(sys, cond, d);
  const hi = manual !== null ? manual : hiRule;
  let v: Verdict = '';
  if (actual !== null && hi !== null) v = lo !== null ? (actual >= lo && actual <= hi ? 'COMPLIANT' : 'NON-COMPLIANT') : actual <= hi ? 'COMPLIANT' : 'NON-COMPLIANT';
  return { d, a: actual, lo, hi, v, manual: manual !== null };
}

/** Aus shaft liner (hanya sistem oil): maks. 25% tebal liner di area bearing, 50% di area packing. */
export function linerWearCheck(sys: ShaftSys, t: number | null, wb: number | null, wp: number | null) {
  const maxB = t !== null && t > 0 ? (t * LINER_WEAR_PCT.bearing) / 100 : null;
  const maxP = t !== null && t > 0 ? (t * LINER_WEAR_PCT.packing) / 100 : null;
  const judge = (w: number | null, mx: number | null): Verdict => (sys === 'oil' && w !== null && mx !== null ? (w <= mx + 1e-9 ? 'COMPLIANT' : 'NON-COMPLIANT') : '');
  return { t, wb, wp, maxB, maxP, pctB: t && wb !== null ? (wb / t) * 100 : null, pctP: t && wp !== null ? (wp / t) * 100 : null, vb: judge(wb, maxB), vp: judge(wp, maxP) };
}

/** Wear-down akhir = clearance saat poros ditarik + (wear-down sekarang − wear-down saat itu). */
export const wearDownFinal = (a: number | null, then: number | null, now: number | null): number | null =>
  a !== null && then !== null && now !== null ? a + (now - then) : null;

/** Diameter minimum poros (formula (1) dan (2) Rules BKI) beserta vonis bila diameter aktual diisi. */
export function dminCheck(cfg: DminCfg, da: number | null, pw: number | null, n: number | null, di: number | null) {
  const m = minDiameter(cfg, da, pw, n, di);
  const v: Verdict = m.dmin !== null && da !== null ? (da >= m.dmin ? 'COMPLIANT' : 'NON-COMPLIANT') : '';
  return { ...m, da, v };
}

/** Rudder stock: clearance aktual terhadap batas maksimum menurut diameter. */
export function rudderCheck(item: 'Neck Bearing' | 'Pintle Bearing', d: number | null, a: number | null) {
  const mx = rudderMax(item, d);
  const v: Verdict = a !== null && mx !== null ? (a <= mx ? 'COMPLIANT' : 'NON-COMPLIANT') : '';
  return { item, d, a, mx, v };
}

/** Berat jangkar: minimum 90% dari berat asli. */
export function anchorCheck(orig: number | null, actual: number | null) {
  const min = orig !== null ? orig * ANCHOR_MIN_RATIO : null;
  const v: Verdict = actual !== null && min !== null ? (actual >= min ? 'COMPLIANT' : 'NON-COMPLIANT') : '';
  return { min, v };
}

/** Rantai jangkar: diameter minimum 88% dari asli; panjang minimum dibulatkan ke segel utuh (27,5 m). */
export function chainCheck(orig: number | null, actual: number | null, lenM: number | null) {
  const min = orig !== null ? orig * CHAIN_MIN_RATIO : null;
  const v: Verdict = actual !== null && min !== null ? (actual >= min ? 'COMPLIANT' : 'NON-COMPLIANT') : '';
  const segels = segelsFor(lenM);
  return { min, v, len: lenM, segels, lenFinal: segels !== null ? segels * SEGEL_M : null };
}

/** Pembanding angka ukur sea trial: op '<=' atau '>='. null bila tidak ada angka atau tidak ada acuan. */
export function limitVerdict(value: number | null, op: '<=' | '>=' | undefined, limit: number | undefined): 'ok' | 'luar' | null {
  if (value === null || !op || limit === undefined) return null;
  return (op === '<=' ? value <= limit : value >= limit) ? 'ok' : 'luar';
}

/** Hoisting speed jangkar (m/min) dari waktu angkat 2 shackle (55 m), dalam detik. */
export const HOISTING_SPAN_M = 55;
export const hoistingSpeed = (seconds: number | null): number | null => (seconds !== null && seconds > 0 ? HOISTING_SPAN_M / (seconds / 60) : null);

/** Rpm acuan uji endurance dan astern dari rpm nominal n0 (Guidance BKI 2019 dan BKI Vol.III Sec.2 E.6.4.3). */
export const rpmRefs = (n0: number | null) => (n0 !== null && n0 > 0 ? { overspeed: 1.032 * n0, astern: 0.7 * n0 } : null);

/* ------------------------------------------------------------------ Sea trial kapal domestik (Pt.8 Vol.I) */
/** Kemudi hidrolik manual sebagai kemudi bantu (Bab 3 F.1.2): stock ≤ 120 mm, 35° satu sisi ke 30° sisi lain maks. 40 putaran dan 28 detik. */
export const MANUAL_STEERING = { maxStockMm: 120, maxTurns: 40, maxSeconds: 28 } as const;
export function manualSteeringCheck(stockMm: number | null, turns: number | null, seconds: number | null) {
  const applies = stockMm === null ? null : stockMm > 0 && stockMm <= MANUAL_STEERING.maxStockMm;
  const turnsOk = turns === null ? null : turns <= MANUAL_STEERING.maxTurns;
  const timeOk = seconds === null ? null : seconds <= MANUAL_STEERING.maxSeconds;
  const verdict: 'ok' | 'luar' | null = applies === false ? 'luar' : turnsOk === null || timeOk === null ? null : turnsOk && timeOk ? 'ok' : 'luar';
  return { applies, turnsOk, timeOk, verdict };
}
/** Sudut oleng saat cikar kapal penumpang L ≤ 24 m (Bab 2 K.4.2): maks. 12°. */
export const TURNING_HEEL_MAX = 12;
export const turningHeelVerdict = (deg: number | null): 'ok' | 'luar' | null => limitVerdict(deg, '<=', TURNING_HEEL_MAX);

/* ------------------------------------------------------------------ Inclining test (BKI R-31) */
/** Batas angka dari BKI R-31 Recommended procedure for inclining test. */
export const INCLINING = {
  minHeelDeg: 1, // 2.5.3
  maxHeelDeg: 4, // 2.5.3
  minDeflectCm: 15, // 2.6.1
  minGM: 0.2, // 2.7.3
  maxMissingPct: 2, // 2.2.1
  maxSurplusPct: 4, // 2.2.1
  maxInitialListDeg: 0.5, // 2.7.1
  minWeights: 4, // 2.5.4
  minDevices: 2, // 2.6.1
} as const;

const pos = (v: number | null): v is number => v !== null && Number.isFinite(v) && v > 0;

export type InclineIn = {
  /** Panjang pendulum dari titik gantung ke batten (m). */
  pendulumM: number | null;
  /** Defleksi pendulum akibat satu pemindahan beban (cm). */
  deflectCm: number | null;
  /** Berat yang dipindah (t) dan jarak pindah melintang (m). */
  weightT: number | null;
  shiftM: number | null;
  /** Displacement saat uji (t), dari pembacaan sarat dan hydrostatic curves. */
  dispT: number | null;
  /** Koreksi free surface: kehilangan GM akibat cairan bebas (m), nilai positif. Kosong = 0. */
  fscM?: number | null;
  /** KM dari hydrostatic curves pada sarat uji (m), opsional. */
  km?: number | null;
};

/** GM dari satu pemindahan beban: tan θ = defleksi / panjang pendulum; GM = w·d / (Δ·tan θ). null bila isian belum lengkap. */
export function inclineGM(i: InclineIn) {
  if (!pos(i.pendulumM) || !pos(i.deflectCm) || !pos(i.weightT) || !pos(i.shiftM) || !pos(i.dispT)) return null;
  const tan = i.deflectCm / 100 / i.pendulumM;
  const heelDeg = (Math.atan(tan) * 180) / Math.PI;
  const moment = i.weightT * i.shiftM;
  const gmFluid = moment / (i.dispT * tan);
  const fsc = i.fscM != null && Number.isFinite(i.fscM) ? i.fscM : 0;
  const gmSolid = gmFluid + fsc;
  const kg = i.km != null && Number.isFinite(i.km) ? i.km - gmSolid : null;
  return {
    tan,
    heelDeg,
    moment,
    gmFluid,
    gmSolid,
    kg,
    heel: heelDeg > INCLINING.maxHeelDeg ? ('luar' as const) : heelDeg < INCLINING.minHeelDeg ? ('luar' as const) : ('ok' as const),
    deflect: limitVerdict(i.deflectCm, '>=', INCLINING.minDeflectCm),
    gm: limitVerdict(gmSolid, '>=', INCLINING.minGM),
  };
}

export type LightRow = { w: number | null; kg: number | null; lcg: number | null; kind: 'remove' | 'add' };

/**
 * Dari kondisi uji ke lightship: bobot di kapal yang bukan lightship dikeluarkan (remove), bobot lightship yang belum
 * terpasang ditambahkan (add). Δls = Δ − Σremove + Σadd; KG dan LCG dari keseimbangan momen. Baris yang belum lengkap dilewati.
 * Bobot kurang = Σadd, bobot lebih = Σremove (ballast cair jangan dimasukkan ke bobot lebih untuk batas 4%).
 */
export function lightshipCalc(test: { dispT: number | null; kg: number | null; lcg: number | null }, rows: LightRow[]) {
  if (!pos(test.dispT) || test.kg === null || test.lcg === null) return null;
  let disp = test.dispT;
  let mKg = test.dispT * test.kg;
  let mLcg = test.dispT * test.lcg;
  let removeT = 0;
  let addT = 0;
  let used = 0;
  for (const r of rows) {
    if (!pos(r.w) || r.kg === null || r.lcg === null) continue;
    const s = r.kind === 'remove' ? -1 : 1;
    disp += s * r.w;
    mKg += s * r.w * r.kg;
    mLcg += s * r.w * r.lcg;
    if (r.kind === 'remove') removeT += r.w;
    else addT += r.w;
    used++;
  }
  if (!(disp > 0)) return null;
  const missingPct = (addT / disp) * 100;
  const surplusPct = (removeT / disp) * 100;
  return {
    used,
    dispLs: disp,
    kgLs: mKg / disp,
    lcgLs: mLcg / disp,
    removeT,
    addT,
    missingPct,
    surplusPct,
    missing: limitVerdict(missingPct, '<=', INCLINING.maxMissingPct),
    surplus: limitVerdict(surplusPct, '<=', INCLINING.maxSurplusPct),
  };
}
