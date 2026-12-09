'use client';

import React, { useState } from 'react';
import { Chip, Notice } from '../Controls';
import { Fold, Badge, dateIn } from '../classValidity/ui';
import CriteriaFold from '../newbuilding/CriteriaFold';
import MaterialRequirements from './MaterialRequirements';
import { num } from '../../lib/classValidity/dateUtils';
import { PART_A_MIN_HEAD, governingHead, governingHeadA, partCMinHead, suggestRegime, CRITERIA } from '../../lib/newbuildingCriteria';
import type { Regime } from '../../lib/newbuildingCriteria';
import { materialTipe, itemsRequired, circularApplies, MATERIAL_ITEMS, TIPE_LEGEND, WELDING, CIRCULAR_185_START } from '../../lib/materialRules';
import { seaItems, SEATRIAL_ITEMS, evalMeasure, measureRule, parseMeasure } from '../../lib/newbuildingSeaTrial';
import { hoistingSpeed, rpmRefs, limitVerdict, HOISTING_SPAN_M } from '../../lib/rumus';
import { Block, NumField, Out, Note, Tabs, Panel, nf } from './parts';

/* ------------------------------------------------------------------ Tinggi uji struktural (S14) */
function StructPanel() {
  const [regime, setRegime] = useState<Regime>('C');
  const [d, setD] = useState('');
  const [ov, setOv] = useState('');
  const depth = num(d);
  const overflow = num(ov);
  const g = regime === 'A' ? governingHeadA(overflow) : depth === null ? null : governingHead(depth, overflow);
  const raw = depth === null ? null : 0.3 * depth + 0.76;
  return (
    <Block title="Tinggi uji struktural (IACS UR S14)" formula="Part C: 0,3D + 0,76 m, maks. 2,4 m · Part A/B: 2,4 m · dipakai yang terbesar terhadap top of overflow">
      <div className="flex flex-wrap gap-2">
        <Chip selected={regime === 'A'} onClick={() => setRegime('A')}>Part A/B (SOLAS)</Chip>
        <Chip selected={regime === 'C'} onClick={() => setRegime('C')}>Part C (non-SOLAS)</Chip>
      </div>
      <div className="mt-2 grid grid-cols-2 gap-2">
        {regime === 'C' && <NumField label="Depth kapal D" unit="m" value={d} onChange={setD} />}
        <NumField label="Top of overflow di atas top of tank" unit="m" value={ov} onChange={setOv} hint="Opsional." />
      </div>
      <div className="mt-3 grid gap-2 sm:grid-cols-3">
        {regime === 'C' && <Out label="0,3D + 0,76" value={nf(raw)} unit="m" />}
        {regime === 'C' && <Out label="Minimum Part C" value={depth === null ? '—' : nf(partCMinHead(depth))} unit="m" />}
        {regime === 'A' && <Out label="Minimum Part A/B" value={nf(PART_A_MIN_HEAD)} unit="m" />}
        <Out label="Tinggi uji yang menentukan" value={g ? nf(g.head) : '—'} unit="m" tone={g ? 'ok' : 'idle'} />
      </div>
      {g && <p className="mt-2 text-xs text-slate-600">Ditentukan oleh {g.by === 'overflow' ? 'top of overflow' : regime === 'A' ? 'minimum Part A/B' : 'minimum Part C'}.{raw !== null && regime === 'C' && raw > 2.4 ? ' Nilai 0,3D + 0,76 dibatasi 2,4 m.' : ''}</p>}
      <Note>Tinggi diukur di atas top of tank. Syarat lain di Tabel 1 S14 (bulkhead deck, tekanan uap desain) belum dihitung. Rezim mengikuti dokumen Kelas/Flag dan ITP.</Note>
    </Block>
  );
}

/* ------------------------------------------------------------------ Tipe material (Circular 22-SV-185) */
function MaterialPanel() {
  const [l20, setL20] = useState(false);
  const [propelled, setPropelled] = useState(true);
  const [intl, setIntl] = useState(false);
  const [gt, setGt] = useState('');
  const [date, setDate] = useState('');
  const gtN = num(gt);
  const tipe = materialTipe({ notasiL20: l20, propelled, international: intl, gt: gtN });
  const regime = suggestRegime({ propelled, international: intl, gt: gtN });
  const apps = date ? circularApplies(date) : null;
  const weld = (a: string | null) => a ?? 'tidak disyaratkan';
  return (
    <Block title="Tipe material dan rezim uji" formula="Circular 22-SV-185: L(20) → D · tanpa penggerak → C · lalu internasional dan GT (batas 500)">
      <div className="flex flex-wrap gap-2">
        <Chip selected={l20} onClick={() => setL20(!l20)}>Notasi dibatasi L(20)</Chip>
        <Chip selected={propelled} onClick={() => setPropelled(!propelled)}>Berpenggerak</Chip>
        <Chip selected={intl} onClick={() => setIntl(!intl)}>Pelayaran internasional</Chip>
      </div>
      <div className="mt-2 grid grid-cols-2 gap-2">
        <NumField label="Gross tonnage" unit="GT" value={gt} onChange={setGt} />
        <label className="block">
          <span className="mb-1 block text-xs font-semibold text-slate-600">Tanggal permohonan klas diterima</span>
          {dateIn(date, setDate)}
        </label>
      </div>
      <div className="mt-3 grid gap-2 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
          <p className="text-[11px] font-semibold text-slate-500">Tipe material</p>
          <p className="text-2xl font-extrabold text-slate-900">{tipe ?? '—'}</p>
        </div>
        <Out label="Item material disyaratkan" value={tipe ? `${itemsRequired(tipe).length} / ${MATERIAL_ITEMS.length}` : '—'} />
        <Out label="Saran rezim S14" value={regime.regime === 'A' ? 'Part A/B' : regime.regime === 'C' ? 'Part C' : '—'} />
      </div>
      {tipe === null && <Notice tone="info" size="xs" className="mt-2">Isi GT untuk menentukan tipe.</Notice>}
      {tipe && (
        <>
          <p className="mt-2 text-xs text-slate-700">{TIPE_LEGEND[tipe]}</p>
          <p className="mt-2 text-xs text-slate-600">Welding shop: <b>{weld(WELDING.weldingShop[tipe])}</b> · WPS: <b>{weld(WELDING.wps[tipe])}</b> · Welder: <b>{weld(WELDING.welder[tipe])}</b></p>
        </>
      )}
      <p className="mt-2 text-xs text-slate-600">{regime.reason}</p>
      {apps !== null && (
        <div className="mt-2 flex items-center gap-2 text-xs text-slate-700">
          <Badge v={apps ? 'COMPLIANT' : 'SUSPENDED'} />
          {apps ? 'Circular berlaku untuk permohonan ini.' : `Circular tidak berlaku: permohonan sebelum ${CIRCULAR_185_START.split('-').reverse().join('.')}.`}
        </div>
      )}
      {tipe && <MaterialRequirements tipe={tipe} />}
    </Block>
  );
}

/* ------------------------------------------------------------------ Sea trial */
const MEASURED = seaItems('NB').filter((it) => it.measure);
function SeaPanel() {
  const [vals, setVals] = useState<Record<string, string>>({});
  const [hs, setHs] = useState('');
  const [n0, setN0] = useState('');
  const hoist = SEATRIAL_ITEMS.find((i) => i.measure?.label === 'Hoisting speed')?.measure;
  const sp = hoistingSpeed(num(hs));
  const hv = limitVerdict(sp, hoist?.op, hoist?.limit);
  const rp = rpmRefs(num(n0));
  return (
    <>
      <Block title="Angka ukur sea trial terhadap acuan" formula="Acuan: BKI Guidance for Sea Trials of Motor Vessels (Pt.1 Vol.B, 2019)">
        <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200">
          {MEASURED.map((it) => {
            const m = it.measure!;
            const raw = vals[it.key] ?? '';
            const value = parseMeasure(raw);
            const r = evalMeasure(it, value);
            const rule = measureRule(m);
            return (
              <li key={it.key} className="px-3 py-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-semibold text-slate-800">{it.no ? `${it.no} · ` : ''}{m.label}</p>
                    <p className="text-[11px] text-slate-500">{rule ? `Acuan ${rule}` : 'Guidance tidak memuat angka acuan: catat saja.'}</p>
                  </div>
                  {r && <Badge v={r === 'ok' ? 'COMPLIANT' : 'NON-COMPLIANT'} />}
                </div>
                <div className="mt-1.5 max-w-[11rem]">
                  <NumField label="Hasil" unit={m.unit} value={raw} onChange={(v) => setVals((s) => ({ ...s, [it.key]: v }))} />
                </div>
                {raw.trim() !== '' && value === null && <p className="mt-1 text-[11px] text-red-600">Isi angka positif (koma boleh).</p>}
              </li>
            );
          })}
        </ul>
      </Block>
      <Block title="Hoisting speed jangkar" formula={`Kecepatan = ${HOISTING_SPAN_M} m / waktu (menit), diukur 2 shackle`}>
        <div className="grid grid-cols-2 gap-2">
          <NumField label={`Waktu angkat ${HOISTING_SPAN_M} m`} unit="detik" value={hs} onChange={setHs} />
          <Out label="Hoisting speed" value={nf(sp)} unit="m/min" tone={hv === 'ok' ? 'ok' : hv === 'luar' ? 'bad' : 'idle'} />
        </div>
        {hoist?.limit !== undefined && <p className="mt-2 text-xs text-slate-600">Acuan ≥ {hoist.limit} m/min.</p>}
      </Block>
      <Block title="Rpm acuan uji" formula="Overspeed fixed pitch 1,032·n0 (30 menit) · uji astern 0,7·n (min. 10 menit)">
        <div className="grid grid-cols-3 gap-2">
          <NumField label="Rpm nominal n0" unit="rpm" value={n0} onChange={setN0} />
          <Out label="1,032 · n0" value={nf(rp?.overspeed ?? null, 1)} unit="rpm" />
          <Out label="0,7 · n" value={nf(rp?.astern ?? null, 1)} unit="rpm" />
        </div>
      </Block>
    </>
  );
}

/* ------------------------------------------------------------------ Acuan las dan uji (tabel, tanpa isian) */
const REFS: { key: string; title: string }[] = [
  { key: 'fabrication.fitup', title: 'Fit-up (Rec. 47)' },
  { key: 'fabrication.visual', title: 'Visual weld (Rec. 47)' },
  { key: 'fabrication.leaktest', title: 'Leak test (S14)' },
  { key: 'fabrication.structtest', title: 'Structural test (S14)' },
];
function RefPanel() {
  return (
    <div className="space-y-3">
      {REFS.map((r) => {
        const set = CRITERIA[r.key];
        if (!set) return null;
        // kalkulator tinggi uji ada di tab Uji Struktural, jadi tidak diulang di sini
        return (
          <Fold key={r.key} title={r.title}>
            <CriteriaFold bare set={{ ...set, calc: undefined }} />
          </Fold>
        );
      })}
    </div>
  );
}

/* ------------------------------------------------------------------ Kontainer sub-tab */
type Sub = 'struct' | 'material' | 'sea' | 'ref';
const SUBS: { key: Sub; label: string }[] = [
  { key: 'struct', label: 'Uji Struktural' },
  { key: 'material', label: 'Tipe Material' },
  { key: 'sea', label: 'Sea Trial' },
  { key: 'ref', label: 'Acuan Las & Uji' },
];

export default function NewbuildingRumus() {
  const [sub, setSub] = useState<Sub>('struct');
  return (
    <div>
      <div className="sticky top-0 z-10 -mx-4 bg-slate-100/95 px-4 py-2 backdrop-blur">
        <Tabs level={2} items={SUBS} value={sub} onChange={setSub} />
      </div>
      <div className="mt-2">
        <Panel show={sub === 'struct'}><StructPanel /></Panel>
        <Panel show={sub === 'material'}><MaterialPanel /></Panel>
        <Panel show={sub === 'sea'}><SeaPanel /></Panel>
        <Panel show={sub === 'ref'}><RefPanel /></Panel>
      </div>
    </div>
  );
}
