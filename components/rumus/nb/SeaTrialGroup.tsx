'use client';

import React, { useState } from 'react';
import { Badge } from '../../classValidity/ui';
import { num } from '../../../lib/classValidity/dateUtils';
import { seaItems, SEATRIAL_ITEMS, evalMeasure, measureRule, parseMeasure } from '../../../lib/newbuildingSeaTrial';
import { hoistingSpeed, rpmRefs, limitVerdict, HOISTING_SPAN_M } from '../../../lib/rumus';
import { Block, NumField, Out, nf } from '../parts';

/* ------------------------------------------------------------------ Sea trial */
const MEASURED = seaItems('NB').filter((it) => it.measure);
export default function SeaTrialGroup() {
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
