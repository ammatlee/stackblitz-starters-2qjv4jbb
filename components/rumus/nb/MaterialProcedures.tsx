'use client';

import React, { useMemo, useState } from 'react';
import { Chip, Notice } from '../../Controls';
import { num } from '../../../lib/classValidity/dateUtils';
import { MATERIAL_ITEMS } from '../../../lib/materialRules';
import { ACS_STEPS, PROCEDURES, SCHEME_LABEL, airVesselClass, compressorCrankTest, editionState, hydraulicCylinderWitness, pipeTestPressure, refTiming, valveTestPressure, vesselTestPressure } from '../../../lib/materialProcedures';
import type { PipeClass, Procedure, RefStatus, RuleRef, Scheme } from '../../../lib/materialProcedures';
import { acceptanceFor, evaluate, formatReq, resolveGrade } from '../../../lib/materialAcceptance';
import type { AccCtx, AccGrade, AccParam, AcceptanceSet } from '../../../lib/materialAcceptance';
import { NumField, Out } from '../parts';

const dmy = (iso: string) => iso.split('-').reverse().join('.');
const nOrNull = (s: string) => (s.trim() === '' ? null : num(s));

const STATUS_STYLE: Record<RefStatus, { label: string; cls: string; hint: string }> = {
  ok: { label: 'Cocok', cls: 'bg-teal-100 text-teal-800', hint: 'Sudah dicocokkan dengan Rules edisi Juli 2026' },
  diperbarui: { label: 'Diperbarui', cls: 'bg-amber-100 text-amber-800', hint: 'ITS menyebut nomor lama; yang tampil sudah disesuaikan' },
  menunggu: { label: 'Belum dicek', cls: 'bg-slate-200 text-slate-700', hint: 'Merujuk Rules lain yang belum diupload' },
  eksternal: { label: 'Standar luar', cls: 'bg-sky-100 text-sky-800', hint: 'ISO, ASTM, atau IACS: dikutip dari ITS' },
};

function Ref({ r, refDate }: { r: RuleRef; refDate?: string | null }) {
  const s = STATUS_STYLE[r.status];
  const later = r.effectiveFrom && refTiming(r, refDate) === 'belum';
  return (
    <li className="text-xs leading-snug text-slate-800">
      <span className={`mr-1 rounded px-1 py-0.5 text-[10px] font-bold ${s.cls}`} title={s.hint}>{s.label}</span>
      {r.text}
      {later && r.effectiveFrom && (
        <span className="ml-1 rounded bg-violet-100 px-1 py-0.5 text-[10px] font-bold text-violet-800">isi berlaku mulai {dmy(r.effectiveFrom)}</span>
      )}
      {r.note && <span className="mt-0.5 block text-[11px] text-slate-600">{r.note}</span>}
    </li>
  );
}

function refCounts(p: Procedure): Record<RefStatus, number> {
  const c: Record<RefStatus, number> = { ok: 0, diperbarui: 0, menunggu: 0, eksternal: 0 };
  for (const t of p.tests) for (const r of t.refs) c[r.status] += 1;
  c[p.retest.status] += 1;
  return c;
}

/* ------------------------------------------------------------------ Kriteria penerimaan */

const VERDICT_CLS = { lulus: 'text-teal-700', tidak: 'font-bold text-red-700', kosong: 'text-slate-400', info: 'text-slate-500' } as const;
const fmtVal = (n: number | null) => (n === null ? '—' : String(Math.round(n * 1000) / 1000).replace('.', ','));

function AccTable({ title, params, gradeId, section, vals, setVal }: { title: string; params: AccParam[]; gradeId: string; section: 'c' | 'm'; vals: Record<string, string>; setVal: (k: string, v: string) => void }) {
  const k = (p: AccParam) => `${gradeId}|${section}|${p.key}`;
  const raw = Object.fromEntries(params.filter((p) => !p.derive).map((p) => [p.key, nOrNull(vals[k(p)] ?? '')]));
  const { rows, summary } = evaluate(params, raw);
  if (params.length === 0) return null;
  return (
    <div className="mt-3">
      <p className="text-xs font-bold text-slate-800">{title}</p>
      <div className="mt-1 divide-y divide-slate-100 rounded-lg border border-slate-200 bg-white">
        {rows.map(({ param: p, value, verdict }) => (
          <div key={p.key} className="px-2 py-1.5">
            <div className="grid grid-cols-[1fr_5.5rem_4.5rem_3.5rem] items-center gap-2">
              <span className="text-xs text-slate-800">
                {p.label}
                {p.unit && <span className="text-slate-400"> ({p.unit})</span>}
              </span>
              <span className="text-xs font-semibold text-slate-900">{p.info ? '—' : formatReq(p.req)}</span>
              {p.derive ? (
                <span className="rounded bg-slate-100 px-1.5 py-1 text-xs text-slate-700" title="Dihitung otomatis dari isian lain">{fmtVal(value)}</span>
              ) : (
                <input
                  inputMode="decimal"
                  aria-label={`${p.label} hasil uji`}
                  className="w-full rounded border border-slate-300 bg-yellow-50 px-1.5 py-1 text-xs"
                  placeholder="hasil"
                  value={vals[k(p)] ?? ''}
                  onChange={(e) => setVal(k(p), e.target.value)}
                />
              )}
              <span className={`text-right text-[11px] ${VERDICT_CLS[verdict]}`}>
                {verdict === 'lulus' ? '✓ lulus' : verdict === 'tidak' ? '✗ tidak' : verdict === 'info' ? (value === null ? '—' : 'info') : p.optional ? 'opsional' : '—'}
              </span>
            </div>
            {p.note && <p className="mt-0.5 text-[11px] text-slate-500">{p.note}</p>}
          </div>
        ))}
      </div>
      <p className="mt-1 text-[11px] text-slate-600">
        {summary.lulus} lulus · {summary.tidak} tidak · {summary.kurang} belum diisi
      </p>
    </div>
  );
}

function CtxInputs({ set, ctx, setCtx, gradeId, family }: { set: AcceptanceSet; ctx: AccCtx; setCtx: (k: string, v: string) => void; gradeId: string | null; family: string }) {
  const shown = (set.inputs ?? []).filter((i) => !i.forFamilies || i.forFamilies.includes(family));
  if (shown.length === 0) return null;
  return (
    <div className="mt-3 grid grid-cols-2 gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3">
      {shown.map((i) => {
        if (i.kind === 'number')
          return <NumField key={i.key} label={i.label} unit={i.unit} value={ctx[i.key] ?? ''} onChange={(v) => setCtx(i.key, v)} hint={i.hint} />;
        if (i.kind === 'select')
          return (
            <label key={i.key} className="block">
              <span className="mb-1 block text-xs font-semibold text-slate-600">{i.label}</span>
              <select className="w-full rounded-lg border border-slate-300 bg-white px-2 py-2 text-sm" value={ctx[i.key] ?? i.defaultValue} onChange={(e) => setCtx(i.key, e.target.value)}>
                {i.options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </label>
          );
        if (i.onlyGrade && i.onlyGrade !== gradeId) return null;
        return (
          <label key={i.key} className="col-span-2 flex items-center gap-2 text-xs text-slate-700">
            <input type="checkbox" checked={ctx[i.key] === 'true'} onChange={(e) => setCtx(i.key, e.target.checked ? 'true' : '')} />
            {i.label}
          </label>
        );
      })}
    </div>
  );
}

function AcceptancePanel({ set }: { set: AcceptanceSet }) {
  const [gid, setGid] = useState<string | null>(null);
  const [vals, setVals] = useState<Record<string, string>>({});
  const [ctx, setCtxState] = useState<AccCtx>(() => Object.fromEntries((set.inputs ?? []).flatMap((i) => (i.kind === 'select' ? [[i.key, i.defaultValue]] : []))));
  const grade: AccGrade | undefined = set.grades.find((g) => g.id === gid);
  const families = Array.from(new Set(set.grades.map((g) => g.family)));
  const setVal = (k: string, v: string) => setVals((o) => ({ ...o, [k]: v }));
  const setCtx = (k: string, v: string) => setCtxState((o) => ({ ...o, [k]: v }));
  const res = grade ? resolveGrade(grade, ctx) : null;

  let overall: { tone: 'success' | 'error' | 'info'; text: string } | null = null;
  if (grade && res) {
    let tidak = 0;
    let kurang = 0;
    for (const a of [{ params: res.chemistry, section: 'c' as const }, { params: res.mechanical, section: 'm' as const }]) {
      const raw = Object.fromEntries(a.params.filter((p) => !p.derive).map((p) => [p.key, nOrNull(vals[`${grade.id}|${a.section}|${p.key}`] ?? '')]));
      const s = evaluate(a.params, raw).summary;
      tidak += s.tidak;
      kurang += s.kurang;
    }
    overall = tidak > 0 ? { tone: 'error', text: `${tidak} parameter tidak memenuhi batas Rules.` } : kurang > 0 ? { tone: 'info', text: `${kurang} parameter wajib belum diisi.` } : { tone: 'success', text: 'Semua parameter memenuhi batas Rules.' };
  }

  return (
    <div>
      <p className="text-xs font-bold text-slate-800">Jenis material</p>
      {families.map((f) => (
        <div key={f} className="mt-1">
          <p className="text-[11px] font-bold uppercase tracking-wide text-slate-500">{f}</p>
          <div className="mt-1 flex flex-wrap gap-2">
            {set.grades.filter((g) => g.family === f).map((g) => (
              <Chip key={g.id} selected={gid === g.id} onClick={() => setGid(gid === g.id ? null : g.id)}>{g.label}</Chip>
            ))}
          </div>
        </div>
      ))}
      {!grade && <p className="mt-2 text-xs text-slate-500">Pilih jenis material untuk melihat batas komposisi kimia dan sifat mekaniknya.</p>}
      {grade && res && (
        <div>
          <CtxInputs set={set} ctx={ctx} setCtx={setCtx} gradeId={grade.id} family={grade.family} />
          {res.warnings?.map((w, i) => <Notice key={i} tone="info" size="xs" className="mt-2">{w}</Notice>)}
          <AccTable title="Komposisi kimia" params={res.chemistry} gradeId={grade.id} section="c" vals={vals} setVal={setVal} />
          <AccTable title="Sifat mekanik" params={res.mechanical} gradeId={grade.id} section="m" vals={vals} setVal={setVal} />
          {overall && <Notice tone={overall.tone} size="xs" className="mt-3">{overall.text} Alat bantu cek cepat; keputusan penerimaan tetap pada surveyor.</Notice>}
          {res.notes?.map((n, i) => <p key={i} className="mt-1 text-[11px] text-slate-500">{n}</p>)}
          <button type="button" className="mt-2 text-[11px] font-semibold text-slate-500 underline" onClick={() => setVals((o) => Object.fromEntries(Object.entries(o).filter(([k]) => !k.startsWith(`${grade.id}|`))))}>
            Kosongkan isian {grade.id}
          </button>
        </div>
      )}
      <p className="mt-3 text-[11px] text-slate-500">Sumber: {set.source}.</p>
      {set.notes?.map((n, i) => <p key={i} className="text-[11px] text-slate-500">{n}</p>)}
    </div>
  );
}

/* ------------------------------------------------------------------ Hitung cepat */

function CalcBox({ title, children, foot }: { title: string; children: React.ReactNode; foot: string }) {
  return (
    <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50 p-3">
      <p className="text-xs font-bold text-slate-800">{title}</p>
      {children}
      <p className="mt-1 text-[11px] text-slate-600">{foot}</p>
    </div>
  );
}

function PipePressure() {
  const [p, setP] = useState('');
  const res = pipeTestPressure(nOrNull(p));
  return (
    <CalcBox title="Tekanan uji hidrolik pipa" foot="Vol.V Sec. 5 A.8.8.2. Pipa berdinding tipis berdiameter luar besar: tekanan dibatasi agar yield tidak terlampaui (tanpa rumus di Rules).">
      <div className="mt-2 grid grid-cols-2 gap-2">
        <NumField label="Tekanan kerja pipa" unit="bar" value={p} onChange={setP} />
        <Out label="Tekanan uji standar" value={res ? String(res.bar) : '—'} unit="bar" tone={res ? 'ok' : 'idle'} />
      </div>
      {res && <p className="mt-1 text-[11px] text-slate-600">{res.basis}</p>}
    </CalcBox>
  );
}

function VesselCalc() {
  const [pc, setPc] = useState('');
  const [t, setT] = useState('');
  const [pb, setPb] = useState('');
  const [pr, setPr] = useState('');
  const cls = airVesselClass(nOrNull(pc), nOrNull(t));
  const test = vesselTestPressure(nOrNull(pb), nOrNull(pr));
  return (
    <CalcBox title="Kelas dan tekanan uji air receiver" foot="Kelas dari Vol.III Sec. 8 Tabel 8.1 (udara tekan); tekanan uji dari Sec. 8 F.1.2. Syarat kelas III termasuk di dalam kelas II, jadi yang dipakai kelas paling spesifik.">
      <div className="mt-2 grid grid-cols-2 gap-2">
        <NumField label="Tekanan desain" unit="bar" value={pc} onChange={setPc} />
        <NumField label="Suhu desain" unit="°C" value={t} onChange={setT} />
        <Out label="Kelas pressure vessel" value={cls ? `Kelas ${cls}` : '—'} tone={cls ? 'ok' : 'idle'} />
      </div>
      <div className="mt-2 grid grid-cols-2 gap-2">
        <NumField label="MAWP" unit="bar" value={pb} onChange={setPb} />
        <NumField label="Tekanan desain bila lebih tinggi (opsional)" unit="bar" value={pr} onChange={setPr} />
        <Out label="Tekanan uji hidrostatik" value={test ? String(test.bar) : '—'} unit="bar" tone={test ? 'ok' : 'idle'} />
      </div>
      {test && <p className="mt-1 text-[11px] text-slate-600">{test.basis}</p>}
    </CalcBox>
  );
}

function ValveCalc() {
  const [pr, setPr] = useState('');
  const [cls, setCls] = useState<PipeClass | null>(null);
  const [ship, setShip] = useState(false);
  const r = valveTestPressure(nOrNull(pr), cls, ship);
  return (
    <CalcBox title="Tekanan uji hidrolik valve" foot="Vol.III Sec. 11 B.4.4. Shut-off device juga diuji kekedapannya pada tekanan nominal.">
      <div className="mt-2 flex flex-wrap gap-2">
        {(['I', 'II', 'III'] as PipeClass[]).map((c) => <Chip key={c} tone="dark" selected={cls === c} onClick={() => setCls(cls === c ? null : c)}>Pipa kelas {c}</Chip>)}
        <Chip tone="dark" selected={ship} onClick={() => setShip(!ship)}>Valve sisi kapal</Chip>
      </div>
      <div className="mt-2 grid grid-cols-2 gap-2">
        <NumField label="Tekanan desain (PR)" unit="bar" value={pr} onChange={setPr} />
        <Out label="Tekanan uji" value={r ? (r.bar === null ? 'Tidak diwajibkan' : String(r.bar)) : '—'} unit={r && r.bar !== null ? 'bar' : undefined} tone={r ? 'ok' : 'idle'} />
      </div>
      {r && <p className="mt-1 text-[11px] text-slate-600">{r.basis}</p>}
    </CalcBox>
  );
}

function CylinderCalc() {
  const [p, setP] = useState('');
  const [d, setD] = useState('');
  const r = hydraulicCylinderWitness(nOrNull(p), nOrNull(d));
  return (
    <CalcBox title="Uji material silinder: perlu disaksikan?" foot="Vol.III Sec. 14 F.2.2: silinder dengan tekanan kerja maksimum × diameter dalam > 20.000 diuji di bawah pengawasan BKI.">
      <div className="mt-2 grid grid-cols-2 gap-2">
        <NumField label="Tekanan kerja maks. (MAWP)" unit="bar" value={p} onChange={setP} />
        <NumField label="Diameter dalam silinder" unit="mm" value={d} onChange={setD} />
        <Out label="MAWP × Di" value={r ? String(r.product) : '—'} tone={r ? (r.witnessed ? 'bad' : 'ok') : 'idle'} />
        <Out label="Hasil" value={r ? (r.witnessed ? 'Disaksikan surveyor' : 'Tidak wajib disaksikan') : '—'} tone={r ? (r.witnessed ? 'bad' : 'ok') : 'idle'} />
      </div>
    </CalcBox>
  );
}

function CrankCalc() {
  const [d, setD] = useState('');
  const r = compressorCrankTest(nOrNull(d));
  return (
    <CalcBox title="Uji material crankshaft kompresor" foot="Vol.III Sec. 2 M.2.2: diameter crank pin hitungan > 50 mm diuji dengan surveyor; ≤ 50 mm cukup Manufacturer Inspection Certificate.">
      <div className="mt-2 grid grid-cols-2 gap-2">
        <NumField label="Diameter crank pin" unit="mm" value={d} onChange={setD} />
        <Out label="Hasil" value={r === null ? '—' : r === 'disaksikan' ? 'Disaksikan surveyor' : 'Sertifikat manufaktur'} tone={r === null ? 'idle' : r === 'disaksikan' ? 'bad' : 'ok'} />
      </div>
    </CalcBox>
  );
}

const CALCS: Record<string, () => React.ReactElement> = {
  'C-H05E': () => <PipePressure />,
  'C-M05E': () => <CylinderCalc />,
  'C-M06E': () => <CrankCalc />,
  'C-M07E': () => <VesselCalc />,
  'C-M15E': () => <ValveCalc />,
};

/* ------------------------------------------------------------------ Satu prosedur */

type Tab = 'kriteria' | 'langkah' | 'acuan';

function StepsTab({ p }: { p: Procedure }) {
  const [scheme, setScheme] = useState<Scheme>('non-acs');
  return (
    <div>
      <div className="flex gap-2">
        {(Object.keys(SCHEME_LABEL) as Scheme[]).map((s) => (
          <Chip key={s} selected={scheme === s} onClick={() => setScheme(s)}>{SCHEME_LABEL[s]}</Chip>
        ))}
      </div>
      <p className="mt-3 text-xs font-bold text-slate-800">{scheme === 'acs' ? 'Langkah jalur ACS' : 'Sebelum uji'}</p>
      <ul className="mt-1 list-disc space-y-1 pl-4 text-xs text-slate-700">
        {(scheme === 'acs' ? (p.acsSteps ?? ACS_STEPS) : p.prerequisites).map((t, i) => <li key={i}>{t}</li>)}
      </ul>
      {p.materialFrom && <p className="mt-2 text-xs text-slate-700"><b>Uji material mengikuti:</b> {p.materialFrom.join('; ')}</p>}
      <p className="mt-3 text-xs text-slate-700"><b>Laporan:</b> {p.report} · <b>Sertifikat:</b> {p.certificate}</p>
      {p.certificateNote && <Notice tone="warn" size="xs" className="mt-1">{p.certificateNote}</Notice>}
      {p.marking && (
        <details className="mt-2 text-xs text-slate-700">
          <summary className="cursor-pointer font-semibold">Marking</summary>
          <ul className="mt-1 list-disc space-y-0.5 pl-4">{p.marking.map((m, i) => <li key={i}>{m}</li>)}</ul>
        </details>
      )}
      <details className="mt-2 text-xs text-slate-700">
        <summary className="cursor-pointer font-semibold">Dokumen yang diunggah ke OGS</summary>
        <ul className="mt-1 list-disc space-y-0.5 pl-4">{(scheme === 'acs' ? [...p.ogsDocs.slice(0, 3), 'Sertifikat dan laporan uji dari manufaktur'] : p.ogsDocs).map((d, i) => <li key={i}>{d}</li>)}</ul>
      </details>
      {p.notes?.map((n, i) => <p key={i} className="mt-2 text-[11px] text-slate-600">{n}</p>)}
    </div>
  );
}

function RefsTab({ p, refDate }: { p: Procedure; refDate?: string | null }) {
  let lastGroup: string | undefined;
  return (
    <div className="space-y-2">
      {p.tests.map((t, i) => {
        const head = t.group !== lastGroup ? t.group : undefined;
        lastGroup = t.group;
        return (
          <div key={i}>
            {head && <p className="mt-2 text-[11px] font-bold uppercase tracking-wide text-slate-500">{head}</p>}
            <div className="rounded-lg border border-slate-100 bg-slate-50 px-2 py-1.5">
              <p className="text-xs font-semibold text-slate-900">{t.name}</p>
              <ul className="mt-0.5 space-y-1">{t.refs.map((r, j) => <Ref key={j} r={r} refDate={refDate} />)}</ul>
            </div>
          </div>
        );
      })}
      <div className="rounded-lg border border-slate-100 bg-slate-50 px-2 py-1.5">
        <p className="text-xs font-semibold text-slate-900">Retest bila hasil tidak memenuhi</p>
        <ul className="mt-0.5"><Ref r={p.retest} refDate={refDate} /></ul>
      </div>
    </div>
  );
}

/** Isi satu prosedur dalam tiga tab: kriteria (angka batas dan hitung cepat), langkah, acuan Rules. Dipakai di Rumus dan tracker. */
export function ProcedureView({ p, refDate }: { p: Procedure; refDate?: string | null }) {
  const acc = acceptanceFor(p.id);
  const Calc = CALCS[p.id];
  const hasCriteria = Boolean(acc || Calc);
  const [tab, setTab] = useState<Tab>(hasCriteria ? 'kriteria' : 'langkah');
  const itemNames = p.items
    .map((i) => MATERIAL_ITEMS.find((m) => m.no === i.no && (i.kind === undefined || m.kind === i.kind)))
    .filter((m): m is NonNullable<typeof m> => Boolean(m))
    .map((m) => `${m.no} ${m.product}${m.kind ? ` (${m.kind})` : ''}`);
  const counts = refCounts(p);
  const tabs: { id: Tab; label: string }[] = [
    { id: 'kriteria', label: 'Kriteria' },
    { id: 'langkah', label: 'Langkah' },
    { id: 'acuan', label: 'Acuan Rules' },
  ];
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-3">
      <p className="text-[11px] font-bold uppercase tracking-wide text-teal-700">{p.id}</p>
      <h3 className="text-base font-extrabold text-slate-900">{p.title}</h3>
      <p className="mt-1 text-xs text-slate-600">{p.scope}</p>
      {itemNames.length > 0 && <p className="mt-1 text-[11px] text-slate-500">Item Circular 22-SV-185: {itemNames.join('; ')}</p>}
      {counts.diperbarui > 0 && <p className="mt-1 text-[11px] font-semibold text-amber-700">{counts.diperbarui} acuan ITS sudah diperbarui ke Rules terbaru (lihat tab Acuan Rules).</p>}

      <div className="mt-3 flex gap-2">
        {tabs.map((t) => (
          <Chip key={t.id} tone="dark" selected={tab === t.id} onClick={() => setTab(t.id)}>{t.label}</Chip>
        ))}
      </div>

      <div className="mt-3">
        {tab === 'kriteria' && (
          <div>
            {acc && <AcceptancePanel set={acc} />}
            {!acc && <p className="text-xs text-slate-600">Angka batas material untuk prosedur ini belum dimasukkan. Tabel yang dipakai ada di tab Acuan Rules.</p>}
            {Calc && <Calc />}
          </div>
        )}
        {tab === 'langkah' && <StepsTab p={p} />}
        {tab === 'acuan' && <RefsTab p={p} refDate={refDate} />}
      </div>
    </div>
  );
}

/** Rumus: pilih produk, lalu lihat kriteria, langkah, dan acuan Rules-nya. */
export default function MaterialProcedures({ refDate, contractDate }: { refDate?: string | null; contractDate?: string | null }) {
  const [q, setQ] = useState('');
  const [sel, setSel] = useState<string | null>(null);
  const ed = editionState(contractDate, refDate);
  const date = contractDate || refDate || null;

  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return PROCEDURES;
    return PROCEDURES.filter((p) => `${p.id} ${p.title} ${p.scope} ${p.items.map((i) => MATERIAL_ITEMS.find((m) => m.no === i.no)?.product ?? '').join(' ')}`.toLowerCase().includes(s));
  }, [q]);
  const chosen = PROCEDURES.find((p) => p.id === sel) ?? null;
  const groups = [
    { label: 'Hull (H)', items: list.filter((p) => p.id.startsWith('C-H')) },
    { label: 'Mesin dan komponen (M)', items: list.filter((p) => p.id.startsWith('C-M')) },
  ].filter((g) => g.items.length > 0);

  return (
    <div className="mt-4 rounded-2xl border border-slate-200 bg-white p-3">
      <p className="text-sm font-extrabold text-slate-900">Material komponen (ITS Part C)</p>
      <p className="mt-0.5 text-xs text-slate-600">Pilih produk: kriteria penerimaan, langkah sertifikasi, dan acuan Rules-nya. Kriteria berangka baru tersedia untuk pelat baja (termasuk high strength), aluminium, baja cor, dan propeller; produk lain menyusul.</p>
      <Notice tone={ed.level === 'warn' ? 'warn' : 'info'} size="xs" className="mt-2">{ed.text}</Notice>
      <input
        className="mt-2 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
        placeholder="Cari produk (mis. propeller, pipa, anchor, valve)"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        aria-label="Cari prosedur"
      />
      {groups.map((g) => (
        <div key={g.label} className="mt-2">
          <p className="text-[11px] font-bold uppercase tracking-wide text-slate-500">{g.label}</p>
          <div className="mt-1 flex flex-wrap gap-2">
            {g.items.map((p) => (
              <Chip key={p.id} selected={sel === p.id} onClick={() => setSel(sel === p.id ? null : p.id)}>
                {p.title}
              </Chip>
            ))}
          </div>
        </div>
      ))}
      {list.length === 0 && <p className="mt-2 text-xs text-slate-500">Tidak ada produk yang cocok.</p>}
      {chosen && <div className="mt-3"><ProcedureView key={chosen.id} p={chosen} refDate={date} /></div>}
    </div>
  );
}
