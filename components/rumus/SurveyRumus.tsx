'use client';

import React, { useState } from 'react';
import { Chip, Notice } from '../Controls';
import { Gauge, inputCls } from '../classValidity/ui';
import { num, cx } from '../../lib/classValidity/dateUtils';
import { K_OPTS, SHAFT_SYS, SHAFT_COEF, LINER_WEAR_PCT, RUDDER_RULE_SHORT, ANCHOR_MIN_RATIO, CHAIN_MIN_RATIO, SEGEL_M, DMIN0, idn, shaftMaxRule, renewalTables } from '../../lib/classValidity/surveyRules';
import type { DminCfg, ShaftKind, ShaftSys } from '../../lib/classValidity/surveyRules';
import { clearanceCheck, linerWearCheck, wearDownFinal, dminCheck, rudderCheck, anchorCheck, chainCheck } from '../../lib/rumus';
import { shaftView, extensionRules, PLANS, CONN_LABEL, OPEN_CFG_LABEL } from '../../lib/shaftRules';
import type { Conn, OpenCfg, PlanKey, Sys } from '../../lib/shaftRules';
import { VESSEL_TYPES, isNonPropelled } from '../../lib/vesselTypes';
import SearchSelect from '../SearchSelect';
import { ageNo, roman } from '../../lib/surveyStatus';
import { Block, NumField, SelectField, Verdict, Out, toneOf, Note, Tabs, Panel, nf, Fold } from './parts';

/* ------------------------------------------------------------------ Clearance poros */
type ClRow = { d: string; l: string; a: string; m: string };
const CL0: ClRow = { d: '', l: '', a: '', m: '' };
const linText = (c: readonly number[]) => `${idn(c[0])}·D + ${idn(c[1])}`;

function ClearancePanel() {
  const [sys, setSys] = useState<ShaftSys>('open');
  const [cond, setCond] = useState<'new' | 'max'>('max');
  const [rows, setRows] = useState<ClRow[]>([{ ...CL0 }]);
  const set = (i: number, k: keyof ClRow, v: string) => setRows((r) => r.map((x, j) => (j === i ? { ...x, [k]: v } : x)));
  const formula =
    sys === 'fw'
      ? <>Closed loop fresh water: batas mengikuti manual pabrikan (<i>maker&apos;s manual</i>)</>
      : cond === 'new'
      ? `Baru: ${linText(SHAFT_COEF[sys].newLo)} s/d ${linText(SHAFT_COEF[sys].newHi)} mm`
      : `Maks.: ${shaftMaxRule(sys)}`;
  return (
    <Block title={<>Clearance bantalan poros (<i>shaft bearing</i>)</>} formula={<>D = diameter liner (bila ada; jika tidak, diameter poros). {formula}</>}>
      <div className="flex flex-wrap gap-2">
        {SHAFT_SYS.map(([k, l]) => (
          <Chip key={k} selected={sys === k} onClick={() => setSys(k)}>{l}</Chip>
        ))}
      </div>
      <div className="mt-2 flex flex-wrap gap-2">
        <Chip tone="dark" selected={cond === 'new'} onClick={() => setCond('new')}>Kondisi baru (<i>new</i>)</Chip>
        <Chip tone="dark" selected={cond === 'max'} onClick={() => setCond('max')}>Dalam pemakaian (<i>in service</i>), maks.</Chip>
      </div>
      <div className="mt-3 space-y-3">
        {rows.map((r, i) => {
          const c = clearanceCheck(sys, cond, num(r.d), num(r.l), num(r.a), num(r.m));
          return (
            <div key={i} className="rounded-xl border border-slate-200 p-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-bold text-slate-700">Poros {i + 1}</p>
                <div className="flex items-center gap-2">
                  <Verdict v={c.v} />
                  {rows.length > 1 && <button type="button" className="text-xs text-slate-400 hover:text-red-600" onClick={() => setRows((x) => x.filter((_, j) => j !== i))} aria-label={`Hapus poros ${i + 1}`}>✕</button>}
                </div>
              </div>
              <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
                <NumField label="Ø poros" unit="mm" value={r.d} onChange={(v) => set(i, 'd', v)} />
                <NumField label="Ø liner D" unit="mm" value={r.l} onChange={(v) => set(i, 'l', v)} />
                <NumField label="Clearance aktual" unit="mm" value={r.a} onChange={(v) => set(i, 'a', v)} />
                <NumField label={sys === 'fw' ? 'Maks. manual *' : 'Maks. manual'} unit="mm" value={r.m} onChange={(v) => set(i, 'm', v)} />
              </div>
              <p className="mt-2 text-xs text-slate-600">
                {c.hi === null
                  ? sys === 'fw' ? 'Isi batas maksimum sesuai manual pabrikan.' : 'Isi diameter poros atau liner terlebih dahulu.'
                  : c.lo !== null ? `Batas: ${nf(c.lo)} – ${nf(c.hi)} mm` : `Batas maksimum: ${nf(c.hi)} mm`}
                {c.manual ? ' (manual pabrikan menggantikan Rules)' : ''}
              </p>
              <Gauge lo={c.lo} hi={c.hi} a={c.a} />
            </div>
          );
        })}
      </div>
      {rows.length < 4 && <button type="button" className="mt-3 text-xs font-semibold text-teal-700" onClick={() => setRows((x) => [...x, { ...CL0 }])}>+ Tambah poros</button>}
    </Block>
  );
}

/* ------------------------------------------------------------------ Aus liner dan wear-down */
function WearPanel() {
  const [t, setT] = useState('');
  const [wb, setWb] = useState('');
  const [wp, setWp] = useState('');
  const [a, setA] = useState('');
  const [then, setThen] = useState('');
  const [now, setNow] = useState('');
  const L = linerWearCheck('oil', num(t), num(wb), num(wp));
  const wd = wearDownFinal(num(a), num(then), num(now));
  return (
    <>
      <Block title={<>Keausan liner poros (<i>shaft liner wear</i>), closed loop oil</>} formula={`Keausan maks.: ${LINER_WEAR_PCT.bearing}% tebal liner di area bearing, ${LINER_WEAR_PCT.packing}% di area packing`}>
        <div className="grid grid-cols-3 gap-2">
          <NumField label={<>Tebal liner awal (<i>original</i>)</>} unit="mm" value={t} onChange={setT} />
          <NumField label="Keausan area bearing" unit="mm" value={wb} onChange={setWb} />
          <NumField label="Keausan area packing" unit="mm" value={wp} onChange={setWp} />
        </div>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          <div className="rounded-xl border border-slate-200 p-3">
            <div className="flex items-center justify-between"><p className="text-xs font-bold text-slate-700">Bearing</p><Verdict v={L.vb} /></div>
            <p className="mt-1 text-xs text-slate-600">Maks. {nf(L.maxB)} mm · terpakai {nf(L.pctB, 1)}%</p>
          </div>
          <div className="rounded-xl border border-slate-200 p-3">
            <div className="flex items-center justify-between"><p className="text-xs font-bold text-slate-700">Packing</p><Verdict v={L.vp} /></div>
            <p className="mt-1 text-xs text-slate-600">Maks. {nf(L.maxP)} mm · terpakai {nf(L.pctP, 1)}%</p>
          </div>
        </div>
      </Block>
      <Block title="Wear-down gauge (oil lubricated)" formula="Clearance akhir = clearance saat poros ditarik + (wear-down sekarang − wear-down saat itu)">
        <div className="grid grid-cols-3 gap-2">
          <NumField label="Clearance saat poros ditarik" unit="mm" value={a} onChange={setA} />
          <NumField label="Wear-down saat itu" unit="mm" value={then} onChange={setThen} />
          <NumField label="Wear-down sekarang" unit="mm" value={now} onChange={setNow} />
        </div>
        <div className="mt-3 max-w-xs"><Out label="Clearance akhir" value={nf(wd, 3)} unit="mm" /></div>
      </Block>
    </>
  );
}

/* ------------------------------------------------------------------ Diameter minimum poros */
function DiameterPanel() {
  const [cfg, setCfg] = useState<DminCfg>({ ...DMIN0 });
  const [pw, setPw] = useState('');
  const [n, setN] = useState('');
  const [di, setDi] = useState('');
  const [da, setDa] = useState('');
  const r = dminCheck(cfg, num(da), num(pw), num(n), num(di));
  const kindLabel: Record<ShaftKind, string> = { prop: 'Propeller shaft', inter: 'Intermediate shaft', thrust: 'Thrust shaft' };
  return (
    <Block title={<>Diameter desain minimum poros (<i>minimum shaft diameter</i>)</>} formula="d ≥ F·k·∛[ Pw / (n·(1 − (di/da)⁴)) · Cw ],  Cw = 560 / (Rm + 160)">
      <div className="grid gap-2 sm:grid-cols-2">
        <SelectField label="Jenis poros" value={cfg.kind} onChange={(v) => { const kind = v as ShaftKind; setCfg({ ...cfg, kind, kId: K_OPTS[kind][0].id }); }}>
          {(Object.keys(kindLabel) as ShaftKind[]).map((k) => <option key={k} value={k}>{kindLabel[k]}</option>)}
        </SelectField>
        <SelectField label="Faktor k" value={cfg.kId} onChange={(v) => setCfg({ ...cfg, kId: v })}>
          {K_OPTS[cfg.kind].map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
        </SelectField>
        {cfg.kind !== 'prop' && (
          <>
            <SelectField label="Faktor F" value={cfg.f} onChange={(v) => setCfg({ ...cfg, f: v })}>
              <option value="95">95 — turbin, diesel dengan hydraulic slip coupling, propulsi listrik</option>
              <option value="100">100 — instalasi propulsi lainnya</option>
            </SelectField>
            <SelectField label="Material poros" value={cfg.mat} onChange={(v) => setCfg({ ...cfg, mat: v as 'cmn' | 'alloy' })}>
              <option value="cmn">Carbon / carbon-manganese (Rm maks. 760)</option>
              <option value="alloy">Alloy steel (Rm maks. 800)</option>
            </SelectField>
          </>
        )}
      </div>
      <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-5">
        <NumField label="Rm material" unit={`N/mm², maks. ${r.cap}`} value={cfg.rm} onChange={(v) => setCfg({ ...cfg, rm: v })} />
        <NumField label="Daya Pw" unit="kW" value={pw} onChange={setPw} />
        <NumField label="Putaran n" unit="rpm" value={n} onChange={setN} />
        <NumField label="Bore di" unit="mm" value={di} onChange={setDi} />
        <NumField label="Ø aktual da" unit="mm" value={da} onChange={setDa} />
      </div>
      <div className="mt-3 grid gap-2 sm:grid-cols-3">
        <Out label={r.solved ? 'Ø luar minimum (untuk bore ini)' : 'Diameter minimum d'} value={r.dmin === null ? '—' : r.dmin.toFixed(1).replace('.', ',')} unit="mm" tone={toneOf(r.v)} />
        <Out label="Cw · k · F" value={`${nf(r.cw, 3)} · ${nf(r.k, 2)} · ${nf(r.F, 0)}`} />
        <div className="flex items-center rounded-xl border border-slate-200 px-3 py-2"><Verdict v={r.v} /></div>
      </div>
      {r.capped && <Notice tone="warn" size="xs" className="mt-2">Rm di atas batas Rules ({r.cap} N/mm²); dihitung dengan {r.cap}.</Notice>}
      {r.badBore && <Notice tone="error" size="xs" className="mt-2">Bore tidak mungkin sebesar atau lebih dari diameter luar.</Notice>}
      <Note>
        Pw = daya terukur (<i>rated power</i>) motor penggerak; n = putaran poros pada daya tersebut. Untuk poros pejal (<i>solid shaft</i>), kosongkan bore. Bore ≤ 0,4·da dihitung seperti poros pejal. Jika bore diisi dan da dikosongkan, yang dihitung adalah diameter luar terkecil yang memenuhi rumus. Rm dibatasi 600 (propeller), 760 (carbon/CMn), 800 (alloy).
      </Note>
    </Block>
  );
}

/* ------------------------------------------------------------------ Rudder */
function RudderPanel() {
  const [v, setV] = useState([{ d: '', a: '' }, { d: '', a: '' }]);
  const set = (i: number, k: 'd' | 'a', x: string) => setV((s) => s.map((r, j) => (j === i ? { ...r, [k]: x } : r)));
  return (
    <Block title={<>Clearance tongkat kemudi (<i>rudder stock</i>)</>} formula={RUDDER_RULE_SHORT}>
      <div className="grid gap-3 sm:grid-cols-2">
        {(['Neck Bearing', 'Pintle Bearing'] as const).map((item, i) => {
          const r = rudderCheck(item, num(v[i].d), num(v[i].a));
          return (
            <div key={item} className="rounded-xl border border-slate-200 p-3">
              <div className="flex items-center justify-between"><p className="text-xs font-bold text-slate-700">{item}</p><Verdict v={r.v} /></div>
              <div className="mt-2 grid grid-cols-2 gap-2">
                <NumField label="Diameter" unit="mm" value={v[i].d} onChange={(x) => set(i, 'd', x)} />
                <NumField label="Clearance aktual" unit="mm" value={v[i].a} onChange={(x) => set(i, 'a', x)} />
              </div>
              <p className="mt-2 text-xs text-slate-600">Batas maksimum: <b>{nf(r.mx)} mm</b></p>
            </div>
          );
        })}
      </div>
    </Block>
  );
}

/* ------------------------------------------------------------------ Jangkar dan rantai */
function AnchorPanel() {
  const [ao, setAo] = useState('');
  const [aa, setAa] = useState('');
  const [co, setCo] = useState('');
  const [ca, setCa] = useState('');
  const [len, setLen] = useState('');
  const A = anchorCheck(num(ao), num(aa));
  const C = chainCheck(num(co), num(ca), num(len));
  return (
    <>
      <Block title={<>Berat jangkar (<i>anchor mass</i>)</>} formula={`Minimum ${ANCHOR_MIN_RATIO * 100}% dari berat awal`} right={<Verdict v={A.v} />}>
        <div className="grid grid-cols-3 gap-2">
          <NumField label="Awal (original)" unit="kg" value={ao} onChange={setAo} />
          <NumField label="Aktual" unit="kg" value={aa} onChange={setAa} />
          <Out label="Minimum" value={nf(A.min, 1)} unit="kg" tone={toneOf(A.v)} />
        </div>
      </Block>
      <Block title={<>Rantai jangkar (<i>anchor chain</i>)</>} formula={<>Diameter minimum {CHAIN_MIN_RATIO * 100}% dari diameter awal; panjang dibulatkan ke atas menjadi segel (<i>shackle</i>) utuh, {idn(SEGEL_M)} m</>} right={<Verdict v={C.v} />}>
        <div className="grid grid-cols-3 gap-2">
          <NumField label="Ø awal (original)" unit="mm" value={co} onChange={setCo} />
          <NumField label="Ø aktual" unit="mm" value={ca} onChange={setCa} />
          <Out label="Ø minimum" value={nf(C.min, 1)} unit="mm" tone={toneOf(C.v)} />
        </div>
        <div className="mt-3 grid grid-cols-3 gap-2">
          <NumField label="Panjang minimum" unit="m" value={len} onChange={setLen} hint="Hasil perhitungan engineer." />
          <Out label="Jumlah segel" value={C.segels === null ? '—' : String(C.segels)} />
          <Out label="Panjang dipesan" value={nf(C.lenFinal, 1)} unit="m" />
        </div>
      </Block>
    </>
  );
}

/* ------------------------------------------------------------------ Tangki, UT, air pipe head */
const RN = [1, 2, 3, 4];
function TankPanel() {
  const [rnPick, setRnPick] = useState<number | null>(null);
  const [age, setAge] = useState('');
  const [vt, setVt] = useState('');
  const [propPick, setPropPick] = useState<boolean | null>(null);
  const [all, setAll] = useState(false);
  const ageN = num(age);
  const rn = rnPick ?? (ageN !== null && ageN > 0 ? ageNo(ageN) : null);
  const propelled = propPick ?? !isNonPropelled(vt || null);
  const T = rn === null ? null : renewalTables(rn, ageN !== null && ageN > 0 ? ageN : null, vt || undefined, propelled);
  const shown = <R extends { scope: string }>(list: R[]): R[] => (all ? list : list.filter((x) => x.scope !== 'NONE' && x.scope !== 'N/A'));
  const sections: { key: string; title: React.ReactNode; rows: { id: string; item: string; scope: string; note: string }[] }[] = T
    ? [
        { key: 'int', title: <>Tangki: pemeriksaan bagian dalam (<i>internal examination</i>)</>, rows: T.tanks.filter((x) => x.cat === 'Internal') },
        { key: 'press', title: <>Tangki: uji tekan (<i>pressure test</i>)</>, rows: T.tanks.filter((x) => x.cat === 'Pressure Test') },
        { key: 'ut', title: <>Pengukuran ketebalan (<i>thickness measurement</i>, UT)</>, rows: T.ut },
        { key: 'air', title: <>Kepala pipa udara (<i>air pipe head</i>)</>, rows: T.air },
      ]
    : [];
  return (
    <Block title="Tangki, UT, dan air pipe head" formula={<>Lingkup (<i>scope</i>) menurut nomor Renewal, umur, dan jenis kapal (BKI Rules)</>}>
      <div className="flex flex-wrap items-center gap-2">
        {RN.map((n) => (
          <Chip key={n} selected={n === 4 ? (rn ?? 0) >= 4 : rn === n} onClick={() => setRnPick(rnPick === n ? null : n)}>{n === 4 ? 'Renewal IV+' : `Renewal ${roman(n)}`}</Chip>
        ))}
      </div>
      <div className="mt-2 grid grid-cols-2 gap-2">
        <NumField label="Umur kapal" unit="tahun" value={age} onChange={setAge} hint={rnPick === null && rn !== null ? `Umur ${age} tahun → Renewal ${roman(rn)}` : 'Mengisi nomor Renewal otomatis dan dipakai air pipe head.'} />
        <div>
          <span className="mb-1 block text-xs font-semibold text-slate-600">Jenis kapal (<i>ship type</i>)</span>
          <SearchSelect className={inputCls} value={vt} options={VESSEL_TYPES} onChange={setVt} />
        </div>
      </div>
      <div className="mt-2 flex flex-wrap gap-2">
        <Chip tone="dark" selected={!propelled} onClick={() => setPropPick(propelled ? false : null)}>Tanpa penggerak (<i>non-propelled</i>)</Chip>
        <Chip tone="dark" selected={all} onClick={() => setAll(!all)}>Tampilkan juga NONE / N/A</Chip>
      </div>
      {T === null ? (
        <Notice tone="info" size="xs" className="mt-3">Pilih nomor Renewal atau isi umur kapal.</Notice>
      ) : (
        <div className="mt-3 space-y-3">
          {!vt && <Notice tone="warn" size="xs">Jenis kapal belum dipilih, sehingga baris tangki FO di area muat (<i>cargo area</i>) dan hatch cover tampil N/A.</Notice>}
          {sections.map((s) => {
            const list = shown(s.rows);
            return (
              <div key={s.key}>
                <p className="text-xs font-bold text-slate-700">{s.title}</p>
                {list.length === 0 ? (
                  <p className="mt-1 text-xs text-slate-500">Tidak ada lingkup pada kondisi ini.</p>
                ) : (
                  <ul className="mt-1 divide-y divide-slate-100 rounded-xl border border-slate-200">
                    {list.map((r) => (
                      <li key={r.id} className="px-3 py-1.5 text-xs">
                        <Fold
                          title={<span className="font-semibold text-slate-800">{r.item}</span>}
                          right={<span className={cx('shrink-0 rounded-md px-2 py-0.5 text-[11px] font-bold', r.scope === 'NONE' || r.scope === 'N/A' || r.scope === '—' ? 'bg-slate-100 text-slate-500' : 'bg-teal-100 text-teal-800')}>{r.scope}</span>}
                        >
                          <p className="text-[11px] leading-snug text-slate-500">{r.note}</p>
                        </Fold>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            );
          })}
        </div>
      )}
    </Block>
  );
}

/* ------------------------------------------------------------------ Method dan extension poros */
function MethodPanel() {
  const [sys, setSys] = useState<Sys>('oil');
  const [conn, setConn] = useState<Conn | ''>('');
  const [cfg, setCfg] = useState<OpenCfg | ''>('');
  const [plan, setPlan] = useState<PlanKey | ''>('');
  const V = shaftView(sys, conn, sys === 'open' ? cfg : '', plan);
  const sysName: Record<Sys, string> = { open: 'Open loop', oil: 'Closed loop — oil', fw: 'Closed loop — fresh water' };
  const choices: PlanKey[] = [...V.methods, ...V.exts];
  return (
    <Block title={<>Metode (<i>method</i>) dan perpanjangan (<i>extension</i>) survei poros</>} formula={<>Interval, Method yang diizinkan, extension, dan lingkup (<i>scope</i>) — ITS Part A 1.4.1–1.4.2</>}>
      <div className="flex flex-wrap gap-2">
        {(Object.keys(sysName) as Sys[]).map((k) => (
          <Chip key={k} selected={sys === k} onClick={() => { setSys(k); setPlan(''); }}>{sysName[k]}</Chip>
        ))}
      </div>
      <div className="mt-2 flex flex-wrap gap-2">
        {(Object.keys(CONN_LABEL) as Conn[]).map((k) => (
          <Chip key={k} tone="dark" selected={conn === k} onClick={() => { setConn(k); setPlan(''); }}>{CONN_LABEL[k]}</Chip>
        ))}
      </div>
      {sys === 'open' && (
        <div className="mt-2">
          <SelectField label={<>Konfigurasi poros (<i>shaft arrangement</i>), menentukan interval</>} value={cfg} onChange={(v) => setCfg(v as OpenCfg | '')}>
            <option value="">— pilih —</option>
            {(Object.keys(OPEN_CFG_LABEL) as OpenCfg[]).map((k) => <option key={k} value={k}>{OPEN_CFG_LABEL[k]}</option>)}
          </SelectField>
        </div>
      )}
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        <Out label="Interval survei penuh" value={V.interval === null ? '—' : `${V.interval}`} unit="tahun" />
        <Out label="Method yang diizinkan" value={V.methods.length ? V.methods.map((k) => PLANS[k].title.replace('Method ', 'M')).join(' · ') : '—'} />
      </div>
      <p className="mt-3 text-xs font-bold text-slate-700">Extension</p>
      <ul className="mt-1 divide-y divide-slate-100 rounded-xl border border-slate-200">
        {extensionRules(sys).map((x) => (
          <li key={x.key} className="px-3 py-1.5 text-xs text-slate-700">
            <Fold title={<b>{x.label}</b>}>
              <p>{x.limit}</p>
              {x.again !== '—' && <p className="text-[11px] text-slate-500">{x.again}</p>}
            </Fold>
          </li>
        ))}
      </ul>
      {V.notes.length > 0 && (
        <ul className="mt-3 list-disc space-y-1 pl-4 text-xs text-slate-600">
          {V.notes.map((n) => <li key={n}>{n}</li>)}
        </ul>
      )}
      {conn && choices.length > 0 && (
        <>
          <p className="mt-4 text-xs font-bold text-slate-700">Lihat lingkup (<i>scope</i>) dan prasyarat</p>
          <div className="mt-1 flex flex-wrap gap-2">
            {choices.map((k) => <Chip key={k} selected={plan === k} onClick={() => setPlan(plan === k ? '' : k)}>{PLANS[k].title}</Chip>)}
          </div>
        </>
      )}
      {V.plan && (
        <div className="mt-3 space-y-3">
          <p className="text-xs text-slate-600">{PLANS[V.plan].brief}</p>
          <div>
            <p className="text-xs font-bold text-slate-700">Lingkup</p>
            <ul className="mt-1 list-disc space-y-1 pl-4 text-xs text-slate-700">{V.scope.map((s, i) => <li key={`${s.k}-${i}`}>{s.t}</li>)}</ul>
          </div>
          {V.prereq.length > 0 && (
            <div>
              <p className="text-xs font-bold text-slate-700">Prasyarat dokumen (<i>document prerequisites</i>)</p>
              <ul className="mt-1 list-disc space-y-1 pl-4 text-xs text-slate-700">{V.prereq.map((s, i) => <li key={`${s.k}-${i}`}>{s.t}</li>)}</ul>
            </div>
          )}
        </div>
      )}
    </Block>
  );
}

/* ------------------------------------------------------------------ Kontainer sub-tab */
type Sub = 'clear' | 'wear' | 'dmin' | 'rudder' | 'anchor' | 'tank' | 'method';
const SUBS: { key: Sub; label: string }[] = [
  { key: 'clear', label: 'Clearance Poros' },
  { key: 'wear', label: 'Aus & Wear-down' },
  { key: 'dmin', label: 'Diameter Min.' },
  { key: 'rudder', label: 'Rudder' },
  { key: 'anchor', label: 'Jangkar & Rantai' },
  { key: 'tank', label: 'Tangki · UT' },
  { key: 'method', label: 'Method Poros' },
];

export default function SurveyRumus() {
  const [sub, setSub] = useState<Sub>('clear');
  return (
    <div>
      <div className="sticky top-0 z-10 -mx-3 bg-slate-100/95 px-3 py-2 backdrop-blur">
        <Tabs level={2} items={SUBS} value={sub} onChange={setSub} />
      </div>
      <div className="mt-2">
        <Panel show={sub === 'clear'}><ClearancePanel /></Panel>
        <Panel show={sub === 'wear'}><WearPanel /></Panel>
        <Panel show={sub === 'dmin'}><DiameterPanel /></Panel>
        <Panel show={sub === 'rudder'}><RudderPanel /></Panel>
        <Panel show={sub === 'anchor'}><AnchorPanel /></Panel>
        <Panel show={sub === 'tank'}><TankPanel /></Panel>
        <Panel show={sub === 'method'}><MethodPanel /></Panel>
      </div>
    </div>
  );
}
