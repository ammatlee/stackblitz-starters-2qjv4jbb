'use client';

import React, { useState } from 'react';
import { Chip } from '../../Controls';
import { num } from '../../../lib/classValidity/dateUtils';
import { ALIGN_CHECKS, DISTANCE_CHECKS, GAP_CHECKS, checkAlign, checkDistance, checkGap } from '../../../lib/fabricationRules';
import type { Check, GapKey } from '../../../lib/fabricationRules';
import { NumField } from '../parts';
import { ActionNote, Result } from './FabricationCalcs';
import { FIGURES, isFigKey } from './recFigures';
import type { FigKey } from './recFigures';

/* Fit-up: ringkasan dulu (sketsa, Standard/Limit, tindakan), kalkulator dibuka dari kartunya sendiri. */

export type Sk = 'butt' | 'fillet' | 'flange' | 'gap' | 'tee' | 'dist' | 'buttWeld' | 'filletWeld' | 'fair' | 'pillar' | FigKey;
type Item = { id: string; kind: 'align' | 'gap' | 'dist'; key: string; title: string; sk: Sk; more?: Sk[]; sum: string; fix: string };

const ITEMS: { group: string; items: Item[] }[] = [
  { group: 'Kelurusan (alignment)', items: [
    { id: 'a1', kind: 'align', key: 'butt', sk: 'abut', title: 'Butt weld', sum: 'Limit a ≤ 0,15t (strength) / 0,2t (lainnya), maks. 4 mm', fix: 'Lewat: lepas dan sesuaikan ulang.' },
    { id: 'a2', kind: 'align', key: 'fillet', sk: 'afil1', title: 'Fillet weld (member berseberangan)', sum: 'Limit a ≤ t1/3 (strength) / t1/2 (lainnya)', fix: 'Strength t1/3–t1/2: throat +10%. Di atas t1/2: lepas, 50a (30a lainnya).' },
    { id: 'a3', kind: 'align', key: 'tflange', sk: 'aflange', title: 'Flange T-longitudinal', sum: 'Standard a ≤ 0,04b · Limit 8 mm', fix: '0,04b–0,08b: gerinda taper 3a. Di atas 0,08b atau 8 mm: lepas, 50a.' },
    { id: 'a4', kind: 'align', key: 'tbar', sk: 'atbar', title: 'Tinggi T-bar, L-angle, bulb', sum: 'Standard a ≤ 0,15t / 0,2t · Limit 3 mm', fix: '3–6 mm: build up las. Di atas 6 mm: lepas, 50a (30a lainnya).' },
    { id: 'a5', kind: 'align', key: 'panel', sk: 'apanel', title: 'Panel stiffener', sum: 'Standard d ≤ L/50, tanpa Limit', fix: 'Di luar Standard: keputusan Kelas.' },
  ] },
  { group: 'Gap komponen', items: [
    { id: 'g1', kind: 'gap', key: 'bracket', sk: 'abracket', title: 'Bracket / intercostal ke stiffener', sum: 'Standard ≤ 2 · Limit 3 mm', fix: '3–5: kaki las + kelebihan gap. 5–10: chamfer + backing. > 10: collar plate.' },
    { id: 'g2', kind: 'gap', key: 'lap', sk: 'alap', title: 'Lap weld', sum: 'Standard ≤ 2 · Limit 3 mm', fix: '3–5: kaki las + kelebihan gap. > 5: sejajarkan ulang.' },
    { id: 'g3', kind: 'gap', key: 'beamFrame', sk: 'abeam', title: 'Beam ke frame', sum: 'Standard ≤ 2 · Limit 5 mm', fix: '3–5: kaki las + kelebihan di atas 3 mm (walau dalam Limit). > 5: lepas.' },
    { id: 'g4', kind: 'gap', key: 'cutout', sk: 'acut', title: 'Sekitar cut-out stiffener', sum: 'Standard ≤ 2 · Limit 3 mm', fix: '3–5: kaki las + kelebihan di atas 2. 5–10: chamfer nib. > 10: collar plate.' },
  ] },
  { group: 'Gap persiapan tepi', items: [
    { id: 'e1', kind: 'gap', key: 'tee', sk: 'tTee', more: ['tIncl'], title: 'Tee / inclined fillet', sum: 'Standard ≤ 2 · Limit 3 mm', fix: '3–5: kaki Rule + (G − 2). 5–16: chamfer, build up. > 16 atau > 1,5t: insert 300 mm.' },
    { id: 'e5', kind: 'gap', key: 'sbTee', sk: 'tSb', title: 'Single bevel tee', sum: 'Standard G ≤ 3 mm, tanpa Limit', fix: '3–5: build up las. 5–16: build up + backing, back gouge. > 16: pelat baru 300 mm.' },
    { id: 'e6', kind: 'gap', key: 'sbTeeBack', sk: 'tSbBack', title: 'Single bevel tee, permanent backing', sum: 'Standard G 4–6 · Limit 16 mm', fix: 'Biasanya tidak untuk strength member. Tanpa remedial di Tabel 9.' },
    { id: 'e7', kind: 'gap', key: 'jTee', sk: 'tJ', more: ['tDj'], title: 'Single / double J bevel tee', sum: 'Standard G 2,5–4 mm, tanpa Limit', fix: 'Seperti single bevel tee. > 16: insert tinggi 300 mm.' },
    { id: 'e8', kind: 'gap', key: 'dbTee', sk: 'tDb', more: ['tDbA'], title: 'Double bevel tee (t > 19)', sum: 'Standard G ≤ 3 mm, tanpa Limit', fix: '5–16: backing keramik, back gouge. > 16: insert 300 mm. 3–5: keputusan Kelas.' },
    { id: 'e2', kind: 'gap', key: 'buttNoBack', sk: 'bSq', more: ['bSb', 'bDb', 'bDv', 'bDvn', 'bVee'], title: 'Butt manual tanpa backing', sum: 'Standard ≤ 3 · Limit 5 mm', fix: '5 – 1,5t (maks. 25): build up ≤ 0,5t. Lebih: insert 300 mm.' },
    { id: 'e3', kind: 'gap', key: 'buttBack', sk: 'bVeeBack', title: 'Single vee, satu sisi dengan backing', sum: 'Standard 3–9 · Limit 16 mm', fix: '< 3 mm: keputusan Kelas. > 16: build up atau insert 300 mm.' },
    { id: 'e4', kind: 'gap', key: 'saw', sk: 'bSaw', title: 'Butt las otomatis SAW', sum: 'Standard 0–0,8 · Limit 2 mm', fix: 'Tabel tidak memberi remedial: ajukan ke Kelas.' },
  ] },
  { group: 'Jarak antar las (minimum)', items: [
    { id: 'd1', kind: 'dist', key: 'scallopStrength', sk: 'dScallop', title: 'Scallop ke weld seam, strength', sum: 'Limit d ≥ 5 mm', fix: 'Kurang: potong lubang, gerinda halus.' },
    { id: 'd2', kind: 'dist', key: 'buttFilletStrength', sk: 'dButtFillet', title: 'Butt ke fillet, strength', sum: 'Limit d ≥ 10 mm', fix: 'Kurang: keputusan Kelas.' },
    { id: 'd3', kind: 'dist', key: 'cutout', sk: 'dCut', title: 'Butt ke cut-out', sum: 'Standard d ≥ 30 mm', fix: 'Kurang: keputusan Kelas.' },
    { id: 'd4', kind: 'dist', key: 'margin', sk: 'dCut', title: 'Butt pada margin plate', sum: 'Standard d ≥ 300 · Limit 150 mm', fix: 'Kurang dari 150: keputusan Kelas.' },
  ] },
];

/** Gambar kondisi Rec. 47: figur khusus (recFigures) bila ada, selain itu sketsa generik lama. Digambar ulang, bukan salinan gambar IACS. */
export function Sketch({ k, small }: { k: Sk; small?: boolean }) {
  if (isFigKey(k)) {
    return (
      <svg viewBox="0 0 160 100" className={small ? 'h-auto w-28 max-w-full shrink-0 rounded-md bg-white' : 'h-auto w-full max-w-[9rem] self-start rounded-md bg-white'} role="img" aria-label="Sketsa kondisi sesuai Rec. 47" dangerouslySetInnerHTML={{ __html: FIGURES[k] }} />
    );
  }
  const p = 'fill-slate-200 stroke-slate-500';
  const w = 'fill-amber-300 stroke-amber-600';
  const m = 'stroke-rose-600';
  return (
    <svg viewBox="0 0 96 56" className="h-14 w-24 shrink-0" aria-hidden="true">
      {k === 'butt' && (<><rect x="4" y="18" width="42" height="14" className={p} /><rect x="50" y="24" width="42" height="14" className={p} /><line x1="52" y1="18" x2="52" y2="24" className={m} strokeWidth="2" /><text x="58" y="15" className="fill-rose-700 text-[9px]">a</text></>)}
      {k === 'fillet' && (<><rect x="42" y="2" width="10" height="52" className={p} /><rect x="4" y="16" width="38" height="8" className={p} /><rect x="52" y="24" width="40" height="8" className={p} /><line x1="30" y1="20" x2="30" y2="28" className={m} strokeWidth="2" /><text x="22" y="40" className="fill-rose-700 text-[9px]">a</text></>)}
      {k === 'flange' && (<><rect x="4" y="12" width="44" height="10" className={p} /><rect x="48" y="18" width="44" height="10" className={p} /><line x1="4" y1="40" x2="92" y2="40" className="stroke-slate-400" strokeDasharray="3 2" /><text x="44" y="52" className="fill-rose-700 text-[9px]">a</text></>)}
      {k === 'gap' && (<><rect x="4" y="20" width="38" height="14" className={p} /><rect x="54" y="20" width="38" height="14" className={p} /><line x1="42" y1="44" x2="54" y2="44" className={m} strokeWidth="2" /><text x="44" y="14" className="fill-rose-700 text-[9px]">G</text></>)}
      {k === 'tee' && (<><rect x="4" y="38" width="88" height="12" className={p} /><rect x="42" y="4" width="12" height="28" className={p} /><line x1="62" y1="32" x2="62" y2="38" className={m} strokeWidth="2" /><text x="66" y="37" className="fill-rose-700 text-[9px]">G</text></>)}
      {k === 'buttWeld' && (<><rect x="4" y="28" width="88" height="14" className={p} /><path d="M34 28 Q48 14 62 28 Z" className={w} /><text x="66" y="20" className="fill-rose-700 text-[9px]">θ, h</text></>)}
      {k === 'filletWeld' && (<><rect x="4" y="40" width="88" height="10" className={p} /><rect x="30" y="4" width="10" height="36" className={p} /><path d="M40 40 L40 22 L58 40 Z" className={w} /><text x="60" y="30" className="fill-rose-700 text-[9px]">s, a</text></>)}
      {k === 'fair' && (<><line x1="4" y1="18" x2="92" y2="18" className="stroke-slate-400" strokeDasharray="3 2" /><path d="M6 18 Q48 40 90 18" className="fill-none stroke-slate-600" strokeWidth="2" /><rect x="4" y="18" width="4" height="22" className={p} /><rect x="88" y="18" width="4" height="22" className={p} /><line x1="48" y1="18" x2="48" y2="29" className={m} strokeWidth="2" /></>)}
      {k === 'pillar' && (<><line x1="10" y1="4" x2="86" y2="4" className="stroke-slate-500" strokeWidth="2" /><line x1="10" y1="52" x2="86" y2="52" className="stroke-slate-500" strokeWidth="2" /><path d="M48 4 Q60 28 48 52" className="fill-none stroke-slate-600" strokeWidth="3" /><line x1="48" y1="28" x2="54" y2="28" className={m} strokeWidth="2" /></>)}
      {k === 'dist' && (<><rect x="4" y="30" width="88" height="10" className={p} /><rect x="24" y="26" width="5" height="4" className={w} /><rect x="64" y="26" width="5" height="4" className={w} /><line x1="29" y1="20" x2="64" y2="20" className={m} strokeWidth="2" /><text x="44" y="14" className="fill-rose-700 text-[9px]">d</text></>)}
    </svg>
  );
}

function AlignCheck({ k }: { k: string }) {
  const def = ALIGN_CHECKS.find((x) => x.key === k)!;
  const [strength, setStrength] = useState(true);
  const [p, setP] = useState('');
  const [a, setA] = useState('');
  const pv = num(p);
  const ctx = { strength, t: def.needs === 't' ? pv : null, b: def.needs === 'b' ? pv : null, L: def.needs === 'L' ? pv : null };
  const res = checkAlign(k, ctx, num(a));
  const warn = def.warn ? def.warn(ctx) : null;
  return (
    <>
      {def.usesStrength && (
        <div className="flex flex-wrap gap-2">
          <Chip selected={strength} onClick={() => setStrength(true)}>Strength member</Chip>
          <Chip selected={!strength} onClick={() => setStrength(false)}>Lainnya (<i>other</i>)</Chip>
        </div>
      )}
      <div className="mt-2 grid grid-cols-2 gap-2">
        <NumField label={def.needLabel} value={p} onChange={setP} />
        <NumField label={<>Terukur (<i>measured</i>) a</>} unit="mm" value={a} onChange={setA} />
      </div>
      {warn && <p className="mt-2 text-xs text-amber-800">{warn}</p>}
      {res && <div className="mt-2"><Result check={res} action={res.action} /></div>}
      <ActionNote text={res ? res.action : null} band={res?.band} />
    </>
  );
}

function GapCheckBox({ k }: { k: GapKey }) {
  const def = GAP_CHECKS.find((x) => x.key === k)!;
  const [g, setG] = useState('');
  const [t, setT] = useState('');
  const res = checkGap(k, num(g), num(t));
  return (
    <>
      <div className="grid grid-cols-2 gap-2">
        <NumField label={<>Celah (<i>gap</i>) terukur</>} unit="mm" value={g} onChange={setG} />
        {def.needsT && <NumField label={<>Tebal pelat (<i>plate</i>) t</>} unit="mm" value={t} onChange={setT} hint="Opsional, untuk batas 1,5t." />}
      </div>
      <div className="mt-2"><Result check={res} action={res.action} /></div>
      <ActionNote text={res.action} band={res.band} />
    </>
  );
}

function DistCheck({ k }: { k: string }) {
  const [d, setD] = useState('');
  const r = checkDistance(k, num(d));
  const chk: Check = { band: r.band, std: r.min, lim: r.limitMin, value: num(d) };
  return (
    <>
      <NumField label={<>Jarak (<i>distance</i>) terukur d</>} unit="mm" value={d} onChange={setD} />
      <div className="mt-2"><Result min check={chk} action={r.action} /></div>
      <ActionNote text={r.action} band={r.band} />
    </>
  );
}

function Card({ it }: { it: Item }) {
  const [open, setOpen] = useState(false);
  const ref = it.kind === 'align' ? ALIGN_CHECKS.find((x) => x.key === it.key)?.ref : it.kind === 'gap' ? GAP_CHECKS.find((x) => x.key === it.key)?.ref : DISTANCE_CHECKS.find((x) => x.key === it.key)?.ref;
  return (
    <li className="min-w-0 rounded-xl border border-slate-200 bg-white p-3">
      <div className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-[9rem_minmax(0,1fr)] sm:items-start">
        <div className="flex min-w-0 justify-center rounded-lg bg-slate-50 p-2 sm:justify-start">
          <Sketch k={it.sk} />
        </div>
        <div className="min-w-0 break-words text-xs [overflow-wrap:anywhere]">
          <p className="text-sm font-bold leading-snug text-slate-900">{it.title}</p>
          <p className="mt-1 tabular-nums leading-relaxed text-slate-800">{it.sum}</p>
          <p className="mt-1 leading-relaxed text-slate-600">{it.fix}</p>
          <p className="mt-1 text-[11px] text-slate-400">Rec. 47 {ref}</p>
        </div>
      </div>
      {it.more && (
        <div className="mt-2 flex min-w-0 flex-wrap items-start gap-2 border-t border-slate-100 pt-2" aria-label="Variasi bentuk menurut Rec. 47">
          {it.more.map((m) => <Sketch key={m} k={m} small />)}
        </div>
      )}
      <button type="button" aria-expanded={open} onClick={() => setOpen((o) => !o)} className="mt-2 text-xs font-semibold text-teal-700 underline-offset-2 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-600">
        {open ? 'Tutup cek angka' : 'Cek angka'}
      </button>
      {open && (
        <div className="mt-2 border-t border-slate-100 pt-2">
          {it.kind === 'align' && <AlignCheck k={it.key} />}
          {it.kind === 'gap' && <GapCheckBox k={it.key as GapKey} />}
          {it.kind === 'dist' && <DistCheck k={it.key} />}
        </div>
      )}
    </li>
  );
}

export default function FitUpCards() {
  return (
    <section className="space-y-4">
      <p className="rounded-xl bg-slate-50 p-3 text-xs text-slate-600">
        <i>Standard</i> = target pengerjaan normal. Nilai di atas Standard tetapi masih dalam <i>Limit</i> diterima. Jika tidak ada Limit, nilai di luar Standard diputuskan Kelas (Rec. 47 Sec. 1.2). Perbaikan besar dilaporkan ke Kelas (Sec. 9).
      </p>
      {ITEMS.map((g) => (
        <div key={g.group}>
          <h3 className="mb-2 text-xs font-bold text-slate-700">{g.group}</h3>
          <ul className="grid min-w-0 grid-cols-[repeat(auto-fill,minmax(min(100%,22rem),1fr))] gap-2">
            {g.items.map((it) => <Card key={it.id} it={it} />)}
          </ul>
        </div>
      ))}
    </section>
  );
}
