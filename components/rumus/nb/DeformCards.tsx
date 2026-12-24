'use client';

import React, { useState } from 'react';
import { num } from '../../../lib/classValidity/dateUtils';
import { FAIR_BETWEEN, FAIR_WITH, FAIR_WITH_MIN_SPAN, MEMBER_CHECKS, checkFairBetween, checkFairWith, checkMember } from '../../../lib/fabricationRules';
import { NumField, SelectField } from '../parts';
import { Result } from './FabricationCalcs';
import { Card } from './VisualCards';
import type { Sk } from './FitUpCards';

/* Deformasi dan fairness: ringkasan per kartu (Rec. 47 Tabel 6.1, 6.2, 6.4, 6.10, 6.11), cek angka di kartunya. */

/** Ringkasan Standard/Limit per baris MEMBER_CHECKS (teks dari tabel Rec. 47). */
const MEMBER_SUM: Record<string, { sum: string; sk: Sk }> = {
  flangeBreadth: { sum: 'Standard ± 3 · Limit ± 5 mm', sk: 'dBreadth' },
  flangeAngle: { sum: 'Standard ± 3 · Limit ± 5 mm per 100 mm lebar flange', sk: 'dAngle' },
  flangeStraight: { sum: 'Standard ± 10 · Limit ± 25 mm per 10 m', sk: 'dStraight' },
  builtTilt: { sum: 'Standard ± 1,5 · Limit ± 3 mm per 100 mm a', sk: 'dTilt' },
  facePlate: { sum: 'Standard d ≤ 3 + a/100 · Limit d ≤ 5 + a/100 mm', sk: 'dFace' },
  builtStraight: { sum: 'Standard ± 10 · Limit ± 25 mm per 10 m', sk: 'dStraight' },
  pillar: { sum: 'Standard 4 · Limit 6 mm', sk: 'dPillar' },
  cylDiameter: { sum: 'Standard ± D/200 (maks. 5) · Limit ± D/150 (maks. 7,5) mm', sk: 'dCyl' },
  tripping: { sum: 'Standard a ≤ t/2 · Limit a = t', sk: 'dTrip' },
  ovality: { sum: 'Limit dmax − dmin ≤ 0,02 dmax', sk: 'dOval' },
};

function FairBetween() {
  const [key, setKey] = useState(FAIR_BETWEEN[0].key);
  const [v, setV] = useState('');
  return (
    <>
      <SelectField label={<>Bagian struktur (<i>structural member</i>)</>} value={key} onChange={setKey}>
        {FAIR_BETWEEN.map((x) => <option key={x.key} value={x.key}>{x.label}</option>)}
      </SelectField>
      <div className="mt-2"><NumField label="Lenturan terukur" unit="mm" value={v} onChange={setV} /></div>
      <div className="mt-2"><Result check={checkFairBetween(key, num(v))} /></div>
    </>
  );
}

function FairWith() {
  const [key, setKey] = useState(FAIR_WITH[0].key);
  const [span, setSpan] = useState('');
  const [v, setV] = useState('');
  const short = num(span) !== null && (num(span) as number) < FAIR_WITH_MIN_SPAN;
  return (
    <>
      <SelectField label={<>Bagian struktur (<i>structural member</i>)</>} value={key} onChange={setKey}>
        {FAIR_WITH.map((x) => <option key={x.key} value={x.key}>{x.label}</option>)}
      </SelectField>
      <div className="mt-2 grid grid-cols-2 gap-2">
        <NumField label="Span frame l" unit="mm" value={span} onChange={setSpan} hint={short ? `Dipakai ${FAIR_WITH_MIN_SPAN} mm (minimum).` : undefined} />
        <NumField label="Lenturan terukur" unit="mm" value={v} onChange={setV} />
      </div>
      <div className="mt-2"><Result check={checkFairWith(key, num(span), num(v))} /></div>
    </>
  );
}

function Member({ k }: { k: string }) {
  const def = MEMBER_CHECKS.find((x) => x.key === k)!;
  const [p, setP] = useState('');
  const [v, setV] = useState('');
  const pLabel = def.needs === 'a' ? 'Lebar face plate a' : def.needs === 't' ? 'Tebal t' : def.needs === 'D' ? 'Diameter D' : 'Diameter dmax';
  return (
    <>
      <div className="grid grid-cols-2 gap-2">
        {def.needs !== null && <NumField label={pLabel} unit="mm" value={p} onChange={setP} />}
        <NumField label="Nilai terukur" unit={def.unit} value={v} onChange={setV} hint={def.basis} />
      </div>
      <div className="mt-2"><Result check={checkMember(k, def.needs === null ? null : num(p), num(v))} /></div>
    </>
  );
}

/** Daftar ringkas baris tabel, cukup untuk dibaca sekilas tanpa membuka kalkulator. */
const Rows = ({ rows }: { rows: { label: string; val: string }[] }) => (
  <details className="mt-1">
    <summary className="cursor-pointer text-[11px] font-semibold text-slate-600">Lihat semua {rows.length} bagian</summary>
    <ul className="mt-1 space-y-0.5 tabular-nums text-slate-700">
      {rows.map((r) => <li key={r.label} className="flex justify-between gap-2"><span>{r.label}</span><span className="shrink-0 font-semibold">{r.val}</span></li>)}
    </ul>
  </details>
);

export default function DeformCards() {
  return (
    <section className="space-y-4">
      <div>
        <h3 className="mb-2 text-xs font-bold text-slate-700">Kelurusan pelat (<i>plate fairness</i>)</h3>
        <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,24rem),1fr))] gap-2">
          <Card sk="dFairBetween" title="Antar frame (lenturan maksimum)" sum="Umumnya Standard 4–7 · Limit 6–9 mm, tergantung bagian" fix="Tabel tidak memuat cara perbaikan; jika di luar Limit, ajukan ke Kelas." refText="Rec. 47 Tabel 6.10 (hlm. 21)">
            <Rows rows={FAIR_BETWEEN.map((f) => ({ label: f.label, val: `${f.std} / ${f.lim}` }))} />
            <div className="mt-2"><FairBetween /></div>
          </Card>
          <Card sk="dFairWith" title="Dengan frame (satu transverse space)" sum={`± k × l/1000 mm, l = span, min. ${FAIR_WITH_MIN_SPAN} mm`} fix="Shell paralel ± 2 / 3, bulkhead Limit ± 5 (k Standard / Limit)." refText="Rec. 47 Tabel 6.11 (hlm. 22)">
            <Rows rows={FAIR_WITH.map((f) => ({ label: f.label, val: `${f.kStd ?? '–'} / ${f.kLim}` }))} />
            <div className="mt-2"><FairWith /></div>
          </Card>
        </ul>
      </div>
      <div>
        <h3 className="mb-2 text-xs font-bold text-slate-700">Deformasi komponen (<i>member deformation</i>)</h3>
        <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,24rem),1fr))] gap-2">
          {MEMBER_CHECKS.map((m) => (
            <Card key={m.key} sk={MEMBER_SUM[m.key]?.sk ?? 'flange'} title={m.label} sum={MEMBER_SUM[m.key]?.sum ?? ''} fix={m.basis ? `Ukur ${m.basis}.` : 'Ukur langsung.'} refText={`Rec. 47 ${m.ref}`}>
              <Member k={m.key} />
            </Card>
          ))}
        </ul>
      </div>
    </section>
  );
}
