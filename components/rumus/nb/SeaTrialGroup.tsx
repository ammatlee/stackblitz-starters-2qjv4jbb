'use client';

import React, { useState } from 'react';
import { Badge } from '../../classValidity/ui';
import { num } from '../../../lib/classValidity/dateUtils';
import { seaItems, SEATRIAL_ITEMS, evalMeasure, measureRule, parseMeasure } from '../../../lib/newbuildingSeaTrial';
import { hoistingSpeed, rpmRefs, limitVerdict, HOISTING_SPAN_M, manualSteeringCheck, MANUAL_STEERING, turningHeelVerdict, TURNING_HEEL_MAX } from '../../../lib/rumus';
import { Block, NumField, Out, Note, Panel, nf } from '../parts';
import SeaTrialList from './SeaTrialList';
import SubChips from './SubChips';

const MEASURED = seaItems('NB').filter((it) => it.measure);
const tone = (v: 'ok' | 'luar' | null) => (v === 'ok' ? 'ok' : v === 'luar' ? 'bad' : 'idle') as 'ok' | 'bad' | 'idle';

/* ------------------------------------------------------------------ Angka ukur terhadap acuan Guidance */
function MeasurePanel() {
  const [vals, setVals] = useState<Record<string, string>>({});
  return (
    <Block title={<>Hasil ukur <i>sea trial</i> terhadap acuan</>} formula="Acuan: BKI Guidance for Sea Trials of Motor Vessels (Pt.1 Vol.B, 2019)">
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
                  <p className="text-[11px] text-slate-500">{rule ? `Acuan ${rule}` : 'Guidance tidak memuat angka acuan; hasilnya cukup dicatat.'}</p>
                </div>
                {r && <Badge v={r === 'ok' ? 'COMPLIANT' : 'NON-COMPLIANT'} />}
              </div>
              <div className="mt-1.5 max-w-[11rem]">
                <NumField label="Hasil" unit={m.unit} value={raw} onChange={(v) => setVals((s) => ({ ...s, [it.key]: v }))} />
              </div>
              {raw.trim() !== '' && value === null && <p className="mt-1 text-[11px] text-red-600">Isi angka positif (boleh memakai koma).</p>}
            </li>
          );
        })}
      </ul>
    </Block>
  );
}

/* ------------------------------------------------------------------ Jangkar dan kemudi */
function DeckPanel() {
  const [hs, setHs] = useState('');
  const [sd, setSd] = useState('');
  const [turns, setTurns] = useState('');
  const [sec, setSec] = useState('');
  const [heel, setHeel] = useState('');
  const hoist = SEATRIAL_ITEMS.find((i) => i.measure?.label === 'Hoisting speed')?.measure;
  const sp = hoistingSpeed(num(hs));
  const hv = limitVerdict(sp, hoist?.op, hoist?.limit);
  const st = manualSteeringCheck(num(sd), num(turns), num(sec));
  const hv2 = turningHeelVerdict(num(heel));
  return (
    <>
      <Block title={<>Kecepatan angkat jangkar (<i>anchor hoisting speed</i>)</>} formula={`Kecepatan = ${HOISTING_SPAN_M} m / waktu (menit), diukur 2 shackle`}>
        <div className="grid grid-cols-2 gap-2">
          <NumField label={<>Waktu angkat (<i>hoisting time</i>) {HOISTING_SPAN_M} m</>} unit="detik" value={hs} onChange={setHs} />
          <Out label="Hoisting speed" value={nf(sp)} unit="m/min" tone={tone(hv)} />
        </div>
        {hoist?.limit !== undefined && <p className="mt-2 text-xs text-slate-600">Acuan ≥ {hoist.limit} m/min.</p>}
      </Block>

      <Block title={<>Kemudi hidrolik manual (<i>manual hydraulic steering</i>) — domestik</>} formula={`Stock ≤ ${MANUAL_STEERING.maxStockMm} mm · 35° ke 30° sisi lain: ≤ ${MANUAL_STEERING.maxTurns} putaran dan ≤ ${MANUAL_STEERING.maxSeconds} detik (Pt.8 Vol.I Bab 3 F.1.2)`}>
        <div className="grid grid-cols-3 gap-2">
          <NumField label={<>Diameter tongkat kemudi (<i>rudder stock</i>)</>} unit="mm" value={sd} onChange={setSd} />
          <NumField label={<>Jumlah putaran roda kemudi (<i>wheel turns</i>)</>} value={turns} onChange={setTurns} />
          <NumField label="Waktu" unit="detik" value={sec} onChange={setSec} />
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <Out label="Hasil uji" value={st.verdict === 'ok' ? 'Memenuhi' : st.verdict === 'luar' ? 'Tidak memenuhi' : '—'} tone={tone(st.verdict)} />
        </div>
        {st.applies === false && <p className="mt-2 text-xs text-red-700">Stock di atas {MANUAL_STEERING.maxStockMm} mm: kemudi manual tidak dapat diterima sebagai kemudi bantu.</p>}
        <Note>Jika tidak terpenuhi, daerah pelayaran (<i>service area</i>) dibatasi menjadi L(ID) (F.1.4). Kemudi manual sebagai kemudi utama hanya untuk V(ID) dan L ≤ 24 m (F.1.5). Kapal penumpang: kemudi bantu (<i>auxiliary steering</i>) harus berupa hidrolik bermotor listrik (F.1.8).</Note>
      </Block>

      <Block title={<>Sudut oleng saat cikar (<i>turning heel angle</i>) — kapal penumpang domestik L ≤ 24 m</>} formula={`Maks. ${TURNING_HEEL_MAX}° · kecepatan dinaikkan bertahap sampai ${TURNING_HEEL_MAX}° atau kecepatan maksimum (Bab 2 K.4.2)`}>
        <div className="grid grid-cols-2 gap-2">
          <NumField label={<>Sudut oleng (<i>heel angle</i>) terukur</>} unit="°" value={heel} onChange={setHeel} />
          <Out label="Hasil" value={hv2 === 'ok' ? 'Memenuhi' : hv2 === 'luar' ? 'Tidak memenuhi' : '—'} tone={tone(hv2)} />
        </div>
      </Block>
    </>
  );
}

/* ------------------------------------------------------------------ Mesin */
function EnginePanel() {
  const [n0, setN0] = useState('');
  const rp = rpmRefs(num(n0));
  return (
    <Block title={<>Rpm acuan uji (<i>test rpm</i>)</>} formula="Overspeed fixed pitch propeller 1,032·n0 (30 menit) · uji mundur (astern) 0,7·n (min. 10 menit)">
      <div className="grid grid-cols-3 gap-2">
        <NumField label={<>Rpm nominal (<i>rated rpm</i>) n0</>} unit="rpm" value={n0} onChange={setN0} />
        <Out label="1,032 · n0" value={nf(rp?.overspeed ?? null, 1)} unit="rpm" />
        <Out label="0,7 · n" value={nf(rp?.astern ?? null, 1)} unit="rpm" />
      </div>
    </Block>
  );
}

type Sub = 'daftar' | 'ukur' | 'deck' | 'mesin';
const SUBS: { key: Sub; label: string }[] = [
  { key: 'daftar', label: 'Daftar item' },
  { key: 'ukur', label: 'Angka ukur' },
  { key: 'deck', label: 'Jangkar dan kemudi' },
  { key: 'mesin', label: 'Mesin' },
];

export default function SeaTrialGroup() {
  const [sub, setSub] = useState<Sub>('daftar');
  return (
    <div className="space-y-3">
      <SubChips items={SUBS} value={sub} onChange={setSub} />
      <Panel show={sub === 'daftar'}>
        <SeaTrialList />
      </Panel>
      <Panel show={sub === 'ukur'}>
        <MeasurePanel />
      </Panel>
      <Panel show={sub === 'deck'}>
        <DeckPanel />
      </Panel>
      <Panel show={sub === 'mesin'}>
        <EnginePanel />
      </Panel>
    </div>
  );
}
