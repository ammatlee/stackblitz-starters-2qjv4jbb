/** Kalkulasi Modul 3 (Propulsi): clearance poros, diameter minimum, rudder, jangkar & rantai. Fungsi murni, tanpa React. */
import { num } from './dateUtils';
import { clearanceCheck, linerWearCheck, wearDownFinal, dminCheck, rudderCheck, anchorCheck, chainCheck } from '../rumus';
import type { DminCfg, ShaftRow, ShaftSys, Verdict } from './surveyRules';

export type PropulsiInput = {
  shafts: ShaftRow[];
  dmin: DminCfg;
  shaftSys: ShaftSys;
  shaftCond: 'new' | 'max';
  wd: { a: string; then: string; now: string };
  anchor: { o: string; a: string };
  chain: { o: string; a: string; len?: string };
  rudder: { d: string; a: string }[];
  propelled: boolean;
  showShaft: boolean;
  showRudder: boolean;
  showAnchor: boolean;
  showDmin: boolean;
};

export function computePropulsi(input: PropulsiInput) {
  const { shafts, dmin, shaftSys, shaftCond, wd, anchor, chain, rudder, propelled, showShaft, showRudder, showAnchor, showDmin } = input;
  // vonis diameter minimum hanya bila diameter aktual (da) diisi; diameter minimum sendiri tetap dihitung tanpa da (lihat minDiameter)
  const dminRes = shafts.map((r) => dminCheck(dmin, num(r.d), num(r.p ?? ''), num(r.n ?? ''), num(r.b ?? '')));
  // D = diameter liner bila diisi, kalau tidak diameter poros; ITS Part A 1.10.2: instruksi pabrikan boleh menggantikan batas Rules
  const shaftRes = shafts.map((r) => clearanceCheck(shaftSys, shaftCond, num(r.d), num(r.l ?? ''), num(r.a), num(r.m ?? '')));
  // Aus shaft liner (hanya sistem oil, ITS Part A 1.10.2 iii): maks. 25% tebal liner di area bearing, 50% di area packing
  const linerRes = shafts.map((r) => linerWearCheck(shaftSys, num(r.t ?? ''), num(r.wb ?? ''), num(r.wp ?? '')));
  const wdFinal = wearDownFinal(num(wd.a), num(wd.then), num(wd.now));
  const anchorRes = anchorCheck(num(anchor.o), num(anchor.a));
  const chainRes = chainCheck(num(chain.o), num(chain.a), num(chain.len ?? ''));
  const { min: anchorMin, v: anchorV } = anchorRes;
  const { min: chainMin, v: chainV, len: chainLen, segels: chainSegels, lenFinal: chainLenFinal } = chainRes;
  const rudderRes = (['Neck Bearing', 'Pintle Bearing'] as const).map((item, i) => rudderCheck(item, num(rudder[i].d), num(rudder[i].a)));
  // kapal tanpa penggerak: hanya jangkar dan rantai jangkar yang dinilai
  const all: Verdict[] = [...(propelled ? [...(showShaft ? [...shaftRes.map((x) => x.v), ...linerRes.flatMap((x) => [x.vb, x.vp]).filter((v) => v !== '')] : []), ...(showRudder ? rudderRes.map((x) => x.v) : []), ...(showDmin ? dminRes.map((x) => x.v) : [])] : []), ...(showAnchor ? [anchorV, chainV] : [])];
  return { shaftRes, linerRes, dminRes, wdFinal, anchorMin, chainMin, chainLen, chainSegels, chainLenFinal, anchorV, chainV, rudderRes, measured: all.filter((v) => v !== '').length, fails: all.filter((v) => v === 'NON-COMPLIANT').length, total: all.length };
}

export type PropulsiResult = ReturnType<typeof computePropulsi>;
