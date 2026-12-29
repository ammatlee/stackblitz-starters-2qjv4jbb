'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Chip, Notice } from '../../Controls';
import { num } from '../../../lib/classValidity/dateUtils';
import { MATERIAL_ITEMS } from '../../../lib/materialRules';
import { ACS_STEPS, PROCEDURES, SCHEME_LABEL, airVesselClass, compressorCrankTest, editionState, hydraulicCylinderWitness, pipeTestPressure, refTiming, valveTestPressure, vesselTestPressure } from '../../../lib/materialProcedures';
import type { PipeClass, Procedure, RefStatus, RuleRef, Scheme } from '../../../lib/materialProcedures';
import { acceptanceFor, evaluate, formatReq, resolveGrade } from '../../../lib/materialAcceptance';
import type { AccCtx, AccGrade, AccParam, AcceptanceSet } from '../../../lib/materialAcceptance';
import { COMPONENT_MATERIALS, MATERIAL_KIND, baseProcedures, catalogRows } from '../../../lib/materialCatalog';
import { clearChecklistDraft, hasEntries, loadChecklistDraft, loadMaterialKind, saveChecklistDraft, saveMaterialKind } from '../../../lib/checklistDraft';
import { fmtDraftTime } from '../../../lib/draft';
import { buildChecklistReport, inspectionKey, inspectionTests, safeFileName } from '../../../lib/checklistReport';
import { KIND_SLOT, parseChecklist, parseKind } from '../../../lib/checklistStore';
import type { CheckStore } from '../../../lib/checklistStore';
import { useRemoteRow } from './useRemoteRow';
import { todayIso } from '../../../lib/todayIso';
import { NumField, Out, Fold } from '../parts';
import { Bi } from '../Bi';
import { TEST_EN } from '../../../lib/bilingual';
import { useDialog } from '../../DialogProvider';
import { DraftScope } from './checklistPersist';
import { AnchorLoad, ChainLoad } from './LoadCheck';
import TestDetailView from './TestDetailView';
import { TEST_DETAILS, testKey } from '../../../lib/testDetails';
import MachineryChecklist, { MACHINERY_IDS } from './MachineryChecklist';
import PipeWallThickness from './PipeWallThickness';
import DieselChecklist from './DieselChecklist';
import PipeChecklist, { PipeParams } from './PipeChecklist';

const dmy = (iso: string) => iso.split('-').reverse().join('.');
const nOrNull = (s: string) => (s.trim() === '' ? null : num(s));

const STATUS_STYLE: Record<RefStatus, { label: string; cls: string; hint: string }> = {
  ok: { label: 'Cocok', cls: 'bg-teal-100 text-teal-800', hint: 'Sudah dicocokkan dengan Rules edisi Juli 2026' },
  diperbarui: { label: 'Diperbarui', cls: 'bg-amber-100 text-amber-800', hint: 'ITS masih menyebut nomor lama; nomor yang tampil sudah disesuaikan' },
  menunggu: { label: 'Belum dicek', cls: 'bg-slate-200 text-slate-700', hint: 'Merujuk Rules lain yang belum diunggah' },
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

function AccTable({ title, params, gradeId, section, vals, setVal }: { title: React.ReactNode; params: AccParam[]; gradeId: string; section: 'c' | 'm'; vals: Record<string, string>; setVal: (k: string, v: string) => void }) {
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
      <p className="mb-2 text-xs text-slate-600">{set.grades.length} grade dalam {families.length} kelompok. Ketuk grade untuk memeriksa hasil uji.</p>
      {!grade && <CtxInputs set={set} ctx={ctx} setCtx={setCtx} gradeId={null} family={families[0]} />}
      <GradeMatrix set={set} ctx={ctx} section="chemistry" title={<>Komposisi kimia (<i>chemical composition</i>)</>} gid={gid} onPick={setGid} />
      <GradeMatrix set={set} ctx={ctx} section="mechanical" title={<>Sifat mekanik (<i>mechanical properties</i>)</>} gid={gid} onPick={setGid} />
      {grade && res && (
        <div>
          <CtxInputs set={set} ctx={ctx} setCtx={setCtx} gradeId={grade.id} family={grade.family} />
          {res.warnings?.map((w, i) => <Notice key={i} tone="info" size="xs" className="mt-2">{w}</Notice>)}
          <AccTable title={<>Komposisi kimia (<i>chemical composition</i>)</>} params={res.chemistry} gradeId={grade.id} section="c" vals={vals} setVal={setVal} />
          <AccTable title={<>Sifat mekanik (<i>mechanical properties</i>)</>} params={res.mechanical} gradeId={grade.id} section="m" vals={vals} setVal={setVal} />
          {overall && <Notice tone={overall.tone} size="xs" className="mt-3">{overall.text} Ini alat bantu pemeriksaan cepat; keputusan penerimaan tetap pada surveyor.</Notice>}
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

const TH = 'border border-slate-200 bg-slate-100 px-2 py-1 text-left font-bold';
const TD = 'border border-slate-200 px-2 py-1 align-top';
const CALC_IDS = ['C-H05E', 'C-M15E', 'C-M05E', 'C-M06E', 'C-M07E'];

function CalcTable({ only }: { only?: string }) {
  const [v, setV] = useState<Record<string, string>>({});
  const [cls, setCls] = useState('');
  const [ship, setShip] = useState(false);
  const n = (k: string) => nOrNull(v[k] ?? '');
  const inp = (k: string, label: string) => (
    <input key={k} inputMode="decimal" aria-label={label} placeholder={label} className="mb-1 block w-28 rounded border border-slate-300 bg-yellow-50 px-1.5 py-1" value={v[k] ?? ''} onChange={(e) => setV((o) => ({ ...o, [k]: e.target.value }))} />
  );
  const pipe = pipeTestPressure(n('pipe'));
  const valve = valveTestPressure(n('valve'), (cls || null) as PipeClass | null, ship);
  const cyl = hydraulicCylinderWitness(n('cylP'), n('cylD'));
  const crank = compressorCrankTest(n('crank'));
  const air = airVesselClass(n('airP'), n('airT'));
  const test = vesselTestPressure(n('mawp'), n('des'));
  const rows = [
    { id: 'C-H05E', name: 'Uji hidrolik pipa', input: inp('pipe', 'Tek. kerja (bar)'), out: pipe ? `${pipe.bar} bar` : '—', basis: 'Vol.V Sec. 5 A.8.8.2' },
    {
      id: 'C-M15E', name: 'Uji hidrolik valve', basis: 'Vol.III Sec. 11 B.4.4',
      input: (
        <>
          {inp('valve', 'Tek. desain (bar)')}
          <select aria-label="Kelas pipa" className="mb-1 block w-28 rounded border border-slate-300 bg-white py-1" value={cls} onChange={(e) => setCls(e.target.value)}>
            <option value="">Kelas pipa</option><option>I</option><option>II</option><option>III</option>
          </select>
          <label className="flex gap-1"><input type="checkbox" checked={ship} onChange={(e) => setShip(e.target.checked)} />Sisi kapal</label>
        </>
      ),
      out: valve ? (valve.bar === null ? 'Tidak diwajibkan' : `${valve.bar} bar`) : '—',
    },
    { id: 'C-M05E', name: 'Silinder hidrolik', input: <>{inp('cylP', 'MAWP (bar)')}{inp('cylD', 'Di (mm)')}</>, out: cyl ? `${cyl.product}: ${cyl.witnessed ? 'disaksikan surveyor' : 'tidak wajib disaksikan'}` : '—', basis: 'Vol.III Sec. 14 F.2.2' },
    { id: 'C-M06E', name: 'Crankshaft kompresor', input: inp('crank', 'Ø crank pin (mm)'), out: crank === null ? '—' : crank === 'disaksikan' ? 'Disaksikan surveyor' : 'Sertifikat manufaktur', basis: 'Vol.III Sec. 2 M.2.2' },
    { id: 'C-M07E', name: 'Kelas air receiver', input: <>{inp('airP', 'Tek. desain (bar)')}{inp('airT', 'Suhu (°C)')}</>, out: air ? `Kelas ${air}` : '—', basis: 'Vol.III Sec. 8 Tabel 8.1' },
    { id: 'C-M07E', name: 'Uji hidrostatik air receiver', input: <>{inp('mawp', 'MAWP (bar)')}{inp('des', 'Desain (opsional)')}</>, out: test ? `${test.bar} bar` : '—', basis: 'Vol.III Sec. 8 F.1.2' },
  ].filter((r) => !only || r.id === only);
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-xs">
        <thead><tr><th className={TH}>Kalkulator</th><th className={TH}>Input</th><th className={TH}>Hasil</th></tr></thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.name}>
              <td className={TD}><b>{r.name}</b><span className="block text-[10px] text-slate-500">{r.basis}</span></td>
              <td className={TD}>{r.input}</td>
              <td className={`${TD} font-bold`}>{r.out}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Semua grade berdampingan: satu baris per jenis material, satu kolom per parameter. */
function GradeMatrix({ set, ctx, section, title, gid, onPick }: { set: AcceptanceSet; ctx: AccCtx; section: 'chemistry' | 'mechanical'; title: React.ReactNode; gid: string | null; onPick: (id: string) => void }) {
  const rows = set.grades.map((g) => ({ g, params: resolveGrade(g, ctx)[section] }));
  const cols = new Map<string, AccParam>();
  rows.forEach((r) => r.params.forEach((p) => cols.set(p.key, p)));
  if (cols.size === 0) return null;
  return (
    <div className="mb-3">
      <p className="text-xs font-bold text-slate-800">{title}</p>
      <div className="mt-1 max-h-80 overflow-auto">
        <table className="border-collapse whitespace-nowrap text-xs">
          <thead>
            <tr>
              <th className={`${TH} sticky left-0 top-0 z-10`}>Grade</th>
              {Array.from(cols.values()).map((c) => <th key={c.key} className={`${TH} sticky top-0`}>{c.label}{c.unit ? ` (${c.unit})` : ''}</th>)}
            </tr>
          </thead>
          <tbody>
            {rows.map(({ g, params }) => (
              <tr key={g.id} className={gid === g.id ? 'bg-teal-50' : ''}>
                <th className={`${TD} sticky left-0 text-left ${gid === g.id ? 'bg-teal-100' : 'bg-white'}`}>
                  <button type="button" className="font-bold underline" onClick={() => onPick(g.id)}>{g.label}</button>
                </th>
                {Array.from(cols.keys()).map((k) => {
                  const p = params.find((x) => x.key === k);
                  return <td key={k} className={TD}>{p && !p.info ? formatReq(p.req) : '—'}</td>;
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ Satu prosedur */

type Tab = 'checklist' | 'uji' | 'kriteria' | 'langkah';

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
      {p.materialFrom && <p className="mt-2 text-xs text-slate-700"><b>Uji material mengikuti (<i>base material testing</i>):</b> {p.materialFrom.join('; ')}</p>}
      <p className="mt-3 text-xs text-slate-700"><b>Laporan:</b> {p.report} · <b>Sertifikat:</b> {p.certificate}</p>
      {p.certificateNote && <Notice tone="warn" size="xs" className="mt-1">{p.certificateNote}</Notice>}
      {p.marking && (
        <details className="mt-2 text-xs text-slate-700">
          <summary className="cursor-pointer font-semibold">Penandaan (<i>marking</i>)</summary>
          <ul className="mt-1 list-disc space-y-0.5 pl-4">{p.marking.map((m, i) => <li key={i}>{m}</li>)}</ul>
        </details>
      )}
      <details className="mt-2 text-xs text-slate-700">
        <summary className="cursor-pointer font-semibold">Dokumen yang diunggah (<i>upload</i>) ke OGS</summary>
        <ul className="mt-1 list-disc space-y-0.5 pl-4">{(scheme === 'acs' ? [...p.ogsDocs.slice(0, 3), 'Sertifikat dan laporan uji dari manufaktur'] : p.ogsDocs).map((d, i) => <li key={i}>{d}</li>)}</ul>
      </details>
      {p.notes?.map((n, i) => <p key={i} className="mt-2 text-[11px] text-slate-600">{n}</p>)}
    </div>
  );
}

/** Jumlah test piece: [jenis, uji tarik, uji impak (1 set = 3 Charpy V), pasal Vol.V]. */
const SPECIMENS: Record<string, string[][]> = {
  'C-H01E': [
    ['Normal/higher strength (selain E dan F)', '1 per batch, maks. 50 t satu heat; +1 per 50 t berikutnya; tambahan tiap beda tebal 10 mm', '1 set per batch maks. 50 t (25 t untuk kondisi tertentu: as rolled, atau normalising rolled > 50 mm); A40/D40 QT: per panjang heat treatment', 'Sec. 4 B.13.1–13.2'],
    ['Grade E dan F', 'Sama seperti di atas', 'Pelat: 1 set per rolled length (N/TM) atau per panjang heat treatment (QT); profil: 1 set per 25 t', 'Sec. 4 B.13.3'],
  ],
  'C-H02E': [
    ['Produk rolled', '1 per batch; +1 tiap 2000 kg berikutnya (pelat/coil > 2000 kg: 1 per buah)', '—', 'Sec. 10 A.9.2.1'],
    ['Ekstrusi', '< 1 kg/m: 1 per 1000 kg; 1–5 kg/m: 1 per 2000 kg; > 5 kg/m: 1 per 3000 kg', '—', 'Sec. 10 A.9.2.2'],
  ],
  'C-H03E': [['Baja cor', 'Min. 1 test sample per casting/batch (2 bila > 10 t atau desain rumit); 1 specimen tarik per sample', 'Per test sample', 'Sec. 7 A.10']],
  'C-H04E': [
    ['Tempa konstruksi mesin dan kapal', 'Dari ujung tiap tempaan; kedua ujung bila > 4000 kg dan > 3 m', 'Lihat pasal', 'Sec. 6 B.5.1'],
    ['Stainless', '≥ 4 t: 1 di tiap ujung; 500 kg s.d. < 4 t: 1 di satu ujung; 250 s.d. < 500 kg: 1 per 3 buah; < 250 kg: 1 per ingot', 'Lihat pasal', 'Sec. 6 G (6.3)'],
  ],
  'C-M02E': [
    ['Paduan tembaga cor', '1 specimen per heat; 2 bila berat heat > 1000 kg', '—', 'Sec. 11 B.9.2'],
    ['Baja cor stainless', '1 per test batch; coran > 1000 kg diuji satu per satu', 'Sesuai Sec. 7 F.7.2', 'Sec. 7 F.7.1'],
  ],
  'C-H05E': [['Pipa', 'Batch 100 pipa (OD ≤ 500 mm) atau 50 pipa (OD > 500 mm): 2 pipa dari tiap 2 batch pertama, lalu 1 pipa per batch; kiriman ≤ 10 pipa: 1 pipa', 'Lihat pasal', 'Sec. 5 A.8.2']],
};

function SpecimenTable({ id, bare }: { id: string; bare?: boolean }) {
  const rows = SPECIMENS[id];
  if (!rows) return <p className="mt-2 text-xs text-slate-500">Jumlah benda uji (<i>test piece</i>) produk ini belum dimasukkan.</p>;
  return (
    <div className="mt-3 overflow-x-auto">
      {!bare && <p className="text-xs font-bold text-slate-800">Jumlah benda uji (<i>test piece</i>)</p>}
      <table className="mt-1 w-full border-collapse text-xs">
        <thead><tr><th className={TH}>Jenis</th><th className={TH}>Uji tarik (<i>tensile</i>)</th><th className={TH}>Uji impak (<i>impact</i>)</th></tr></thead>
        <tbody>
          {rows.map(([jenis, tarik, impak, ref]) => (
            <tr key={jenis}>
              <td className={TD}><b>{jenis}</b><span className="block text-[10px] text-slate-500">Vol.V {ref}</span></td>
              <td className={TD}>{tarik}</td>
              <td className={TD}>{impak}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const testDetailFor = (id: string, group: string | undefined, name: string) => TEST_DETAILS[testKey(id, group, name)];

function TestTable({ p, refDate }: { p: Procedure; refDate?: string | null }) {
  const groups = Array.from(new Set(p.tests.map((t) => t.group ?? 'Semua jenis')));
  return (
    <div className="overflow-x-auto">
      <p className="mb-1 text-xs text-slate-600">{p.tests.some((t) => t.group) ? `Jenis: ${groups.filter((g) => g !== 'Semua jenis').join(', ')}` : p.scope}</p>
      <table className="w-full border-collapse text-xs">
        <thead><tr><th className={TH}>Pengujian (ketuk untuk acuan)</th></tr></thead>
        {groups.map((g) => (
          <tbody key={g}>
            <tr><th className={`${TD} bg-teal-50 text-left`}>{g}</th></tr>
            {p.tests.filter((t) => (t.group ?? 'Semua jenis') === g).map((t) => (
              <tr key={t.name}>
                <td className={TD}><Fold title={<span className="font-semibold"><Bi t={t.name} en={TEST_EN} /></span>}><ul className="space-y-1">{t.refs.map((r, j) => <Ref key={j} r={r} refDate={refDate} />)}</ul><TestDetailView name={t.name} detail={testDetailFor(p.id, t.group, t.name)} /></Fold></td>
              </tr>
            ))}
          </tbody>
        ))}
        <tbody><tr><td className={TD}><Fold title={<span className="font-semibold">Retest</span>}><ul><Ref r={p.retest} refDate={refDate} /></ul></Fold></td></tr></tbody>
      </table>
    </div>
  );
}

/** Baris parameter: bertumpuk di HP (nama + batas, lalu isian + hasil), kolom sejajar seperti tabel di layar lebar. */
const GRID = 'md:grid md:grid-cols-[1fr_7rem_6rem_3rem] md:items-center md:gap-2';

/** Bagian yang bisa dilipat, dengan ringkasan satu baris di judulnya. */
function SectionBox({ title, summary, defaultOpen = true, children }: { title: React.ReactNode; summary: string; defaultOpen?: boolean; children: React.ReactNode }) {
  return (
    <details open={defaultOpen} className="mt-2 rounded-lg border border-slate-200 bg-white">
      <summary className="flex cursor-pointer items-center justify-between gap-2 px-2 py-1.5 text-xs font-bold text-slate-800">
        <span>{title}</span>
        <span className="text-[11px] font-normal text-slate-500">{summary}</span>
      </summary>
      <div className="divide-y divide-slate-100 border-t border-slate-200">{children}</div>
    </details>
  );
}

/** Checklist surveyor satu tabel, template sama dengan pipa baja. */
function GradeChecklist({ p, set, scope, store }: { p: Procedure; set: AcceptanceSet; /** Komponen yang memakai material ini; kosong bila prosedur dibuka sendiri. */ scope?: string; /** Proyek dan item (tracker material): hasil juga disimpan di server. Kosong di halaman Rumus. */ store?: CheckStore }) {
  const [gid, setGid] = useState(set.grades[0].id);
  const [ctx, setCtxState] = useState<AccCtx>(() => Object.fromEntries((set.inputs ?? []).flatMap((i) => (i.kind === 'select' ? [[i.key, i.defaultValue]] : []))));
  const [vals, setVals] = useState<Record<string, string>>({});
  const grade = set.grades.find((g) => g.id === gid) ?? set.grades[0];
  const res = resolveGrade(grade, ctx);
  const sampling = SPECIMENS[p.id];
  const clear = () => setVals({});

  // Isian disimpan di perangkat supaya tidak hilang saat pindah tab, dan di tracker material juga di server (per proyek, item,
  // komponen, dan prosedur). Dibaca sekali setelah tampil (bukan saat render awal, supaya sama dengan hasil render server); data
  // server menang atas simpanan perangkat, dan penyimpanan baru jalan setelah pembacaan selesai agar tidak menimpa apa pun.
  const draftKey = `${store ? `${store.projectId}|${store.itemKey}|` : ''}${scope ?? 'self'}|${p.id}`;
  const rr = useRemoteRow(store, scope, p.id);
  const { save: rrSave, exists: rrExists, keeps: rrKeeps } = rr;
  const [ready, setReady] = useState(false);
  const [restoredAt, setRestoredAt] = useState<number | null>(null);
  const first = useRef(true);
  useEffect(() => {
    if (!rr.loaded) return;
    const isFirst = first.current;
    first.current = false;
    const srv = parseChecklist(rr.remote.data);
    if (srv && set.grades.some((g) => g.id === srv.gid)) {
      setGid(srv.gid);
      setCtxState((o) => ({ ...o, ...srv.ctx }));
      setVals(srv.vals);
    } else if (isFirst) {
      const d = loadChecklistDraft(draftKey);
      if (d && set.grades.some((g) => g.id === d.gid)) {
        setGid(d.gid);
        setCtxState((o) => ({ ...o, ...d.ctx }));
        setVals(d.vals);
        setRestoredAt(d.savedAt);
      }
    }
    setReady(true);
  }, [rr.loaded, rr.remote, draftKey, set]);
  useEffect(() => {
    if (!ready) return;
    saveChecklistDraft(draftKey, { gid, ctx, vals });
    if (rrKeeps && (hasEntries(vals) || rrExists())) rrSave({ gid, ctx, vals: Object.fromEntries(Object.entries(vals).filter(([, v]) => v !== '')) });
  }, [ready, draftKey, gid, ctx, vals, rrKeeps, rrSave, rrExists]);
  const emptyAll = () => {
    clear();
    clearChecklistDraft(draftKey);
    setRestoredAt(null);
  };

  const [exporting, setExporting] = useState(false);
  const [exportMsg, setExportMsg] = useState<string | null>(null);
  const download = async () => {
    setExporting(true);
    setExportMsg(null);
    try {
      const { checklistDocxBlob } = await import('../../../lib/checklistDocx');
      const dateIso = todayIso();
      const report = buildChecklistReport({ procedure: p, set, gradeId: grade.id, ctx, vals, component: scope ?? null });
      const blob = await checklistDocxBlob(report, { dateIso });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Checklist-${safeFileName(p.id)}-${safeFileName(grade.label)}-${dateIso}.docx`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
    } catch (e) {
      setExportMsg(`Gagal membuat file Word: ${e instanceof Error ? e.message : 'galat tidak diketahui'}`);
    } finally {
      setExporting(false);
    }
  };

  const { confirm } = useDialog();
  const pick = async (id: string) => {
    if (id === gid) return;
    if (hasEntries(vals) && !(await confirm({ message: 'Ganti grade akan mengosongkan isian checklist ini. Lanjutkan?', confirmText: 'Ganti grade', tone: 'danger' }))) return;
    setGid(id);
    clear();
    setRestoredAt(null);
  };
  const families = Array.from(new Set(set.grades.map((g) => g.family)));
  const inFamily = set.grades.filter((g) => g.family === grade.family);

  const evalSection = (params: AccParam[]) => {
    const raw = Object.fromEntries(params.filter((x) => !x.derive).map((x) => [x.key, nOrNull(vals[x.key] ?? '')]));
    return evaluate(params, raw);
  };
  const chemEv = evalSection(res.chemistry);
  const mechEv = evalSection(res.mechanical);
  const others = inspectionTests(p);
  const otherKey = inspectionKey;
  const otherFailed = others.filter((t) => vals[otherKey(t)] === 'TL').length;
  const otherEmpty = others.filter((t) => !vals[otherKey(t)]).length;
  const failed = chemEv.summary.tidak + mechEv.summary.tidak + otherFailed;
  const empty = chemEv.summary.kurang + mechEv.summary.kurang + otherEmpty;

  const numeric = (title: React.ReactNode, params: AccParam[], ev: ReturnType<typeof evaluate>) => {
    if (params.length === 0) return null;
    const { rows, summary } = ev;
    return (
      <SectionBox title={title} summary={`${summary.lulus} lulus · ${summary.tidak} tidak · ${summary.kurang} belum`}>
        <div className={`hidden bg-slate-50 px-2 py-1 text-[10px] font-bold uppercase text-slate-500 ${GRID}`}>
          <span>Parameter</span>
          <span>Batas terima</span>
          <span>Hasil</span>
          <span>L/TL</span>
        </div>
        {rows.map(({ param: x, value, verdict }) => (
          <div key={x.key} className="grid grid-cols-[minmax(0,1fr)_5.5rem_1.75rem] items-center gap-x-2 px-2 py-1 md:grid-cols-[1fr_7rem_6rem_3rem] md:gap-2">
            <div className="min-w-0 md:contents">
              <span className="block text-xs font-semibold leading-tight text-slate-800">{x.label}{x.unit ? ` (${x.unit})` : ''}</span>
              <span className="block text-[11px] leading-tight text-slate-500 md:hidden">{x.info ? '—' : formatReq(x.req)}</span>
              <span className="hidden text-xs text-slate-600 md:block">{x.info ? '—' : formatReq(x.req)}</span>
            </div>
            {x.derive ? (
              <span className="w-full rounded bg-slate-100 px-1.5 py-1 text-sm text-slate-700">{fmtVal(value)}</span>
            ) : (
              <input
                inputMode="decimal"
                aria-label={`Hasil ${x.label}`}
                placeholder="hasil"
                className="w-full min-w-0 rounded border border-slate-300 bg-yellow-50 px-1.5 py-1 text-sm disabled:opacity-60"
                disabled={!ready} // sampai pembacaan simpanan selesai, supaya ketikan tidak tertimpa data yang dipulihkan
                value={vals[x.key] ?? ''}
                onChange={(e) => setVals((o) => ({ ...o, [x.key]: e.target.value }))}
              />
            )}
            <span className={`text-right text-xs font-semibold ${VERDICT_CLS[verdict]}`}>{verdict === 'lulus' ? 'L' : verdict === 'tidak' ? 'TL' : '—'}</span>
            {x.note && <p className="col-span-3 text-[10px] leading-snug text-slate-500 md:col-span-4">{x.note}</p>}
          </div>
        ))}
      </SectionBox>
    );
  };

  return (
    <div>
      <div className="grid gap-1.5 md:grid-cols-2">
        {families.length > 1 && (
          <select
            aria-label="Kelompok grade"
            className="w-full rounded border border-slate-300 bg-yellow-50 px-1 py-1 text-xs"
            value={grade.family}
            onChange={(e) => {
              const first = set.grades.find((g) => g.family === e.target.value);
              if (first) void pick(first.id);
            }}
          >
            {families.map((f) => <option key={f} value={f}>{f}</option>)}
          </select>
        )}
        <select aria-label="Grade" className="w-full rounded border border-slate-300 bg-yellow-50 px-1 py-1 text-xs" value={grade.id} onChange={(e) => void pick(e.target.value)}>
          {inFamily.map((g) => <option key={g.id} value={g.id}>{g.label}</option>)}
        </select>
      </div>
      <CtxInputs set={set} ctx={ctx} setCtx={(k, v) => setCtxState((o) => ({ ...o, [k]: v }))} gradeId={grade.id} family={grade.family} />
      {res.warnings?.map((w) => <Notice key={w} tone="info" size="xs" className="mt-2">{w}</Notice>)}
      <p className={`mt-2 text-xs font-bold ${failed ? 'text-red-700' : 'text-slate-600'}`}>{failed} tidak lulus · {empty} belum diisi</p>
      <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500">
        {(hasEntries(vals) || restoredAt !== null || rr.status === 'error' || rr.status === 'conflict') && (
          <span>
            {rr.available
              ? `Isian tersimpan otomatis di proyek ini${rr.status === 'saving' ? ' (menyimpan…)' : rr.status === 'saved' ? ' ✓' : ''}.`
              : `Isian tersimpan otomatis di perangkat ini${restoredAt !== null ? ` (dipulihkan, terakhir ${fmtDraftTime(restoredAt)})` : ''}, dibuang setelah 7 hari.`}
            {(rr.status === 'error' || rr.status === 'conflict') && <span className="text-red-700"> {rr.status !== 'error' ? rr.message : rr.available ? `Belum terkirim ke server (${rr.message}).` : `Server tidak terbaca (${rr.message}).`}{rr.status === 'error' && ' Isian disimpan di perangkat ini dan dikirim saat sinyal kembali selama checklist ini terbuka, atau saat dibuka lagi.'}</span>}{' '}
            {rr.status === 'error' && <><button type="button" className="font-semibold underline" onClick={rr.retry}>Coba kirim lagi</button>{' '}</>}
            <button type="button" className="font-semibold underline" onClick={emptyAll}>Kosongkan isian</button>
          </span>
        )}
        <button type="button" className="font-semibold text-teal-700 underline disabled:opacity-50" onClick={download} disabled={exporting}>
          {exporting ? 'Membuat file…' : 'Unduh Word'}
        </button>
      </div>
      {exportMsg && <p className="mt-1 text-[11px] text-red-700">{exportMsg}</p>}
      {rr.hasStash && (
        <Notice tone="warn" size="xs" className="mt-2">
          Ada isian di perangkat ini yang belum terkirim, sedangkan data di proyek sudah diubah dari tempat lain. Yang tampil sekarang data proyek.{' '}
          <button type="button" className="font-semibold underline" onClick={rr.applyStash}>Pakai isian perangkat</button>{' · '}
          <button type="button" className="font-semibold underline" onClick={async () => { if (await confirm({ message: 'Buang isian perangkat yang belum terkirim?', confirmText: 'Buang', tone: 'danger' })) rr.dropStash(); }}>Buang</button>
        </Notice>
      )}
      {numeric(<>Komposisi kimia (<i>chemical composition</i>)</>, res.chemistry, chemEv)}
      {numeric(<>Sifat mekanik (<i>mechanical properties</i>)</>, res.mechanical, mechEv)}
      {others.length > 0 && (
        <SectionBox title={<>Pemeriksaan (<i>inspection</i>)</>} summary={`${otherFailed} tidak · ${otherEmpty} belum`} defaultOpen={false}>
          {others.map((t) => {
            const k = otherKey(t);
            return (
              <div key={k} className="flex items-start justify-between gap-2 px-2 py-1.5">
                <div className="min-w-0 text-xs">
                  <span className="font-semibold text-slate-800"><Bi t={t.name} en={TEST_EN} /></span>
                  {t.group && <span className="block text-[10px] text-slate-500">{t.group}</span>}
                  <span className="block text-[11px] text-slate-600">{t.refs.map((r) => r.text).join('; ')}</span>
                </div>
                <select
                  aria-label={`Status ${t.name}`}
                  className="h-10 w-16 shrink-0 rounded border border-slate-300 bg-slate-50 px-1 py-0 text-xs disabled:opacity-60"
                  disabled={!ready}
                  value={vals[k] ?? ''}
                  onChange={(e) => setVals((o) => ({ ...o, [k]: e.target.value }))}
                >
                  <option value="">—</option><option>L</option><option>TL</option><option>N/A</option>
                </select>
              </div>
            );
          })}
        </SectionBox>
      )}
      {sampling ? (
        <details className="mt-2 rounded-lg border border-slate-200 bg-white">
          <summary className="cursor-pointer px-2 py-1.5 text-xs font-bold text-slate-800">Jumlah benda uji (<i>test piece</i>)</summary>
          <div className="border-t border-slate-200 px-2 pb-2"><SpecimenTable id={p.id} bare /></div>
        </details>
      ) : (
        <p className="mt-2 text-xs text-slate-500">Jumlah benda uji (<i>test piece</i>) produk ini belum dimasukkan.</p>
      )}
      {res.notes?.map((n) => <p key={n} className="mt-1 text-[11px] text-slate-500">{n}</p>)}
      <p className="mt-1 text-[11px] text-slate-500">Sumber: {set.source}.</p>
    </div>
  );
}

function ComponentMaterial({ id, store }: { id: string; store?: CheckStore }) {
  const [kind, setKind] = useState('');
  // Pilihan material diingat (di perangkat, dan di server bila ada proyek), dibaca setelah tampil agar sama dengan render server,
  // supaya tidak kembali ke "Pilih material" setiap pindah tab. Data server menang atas simpanan perangkat.
  const kindKey = `${store ? `${store.projectId}|${store.itemKey}|` : ''}${id}`;
  const rr = useRemoteRow(store, id, KIND_SLOT);
  const { save: rrSave, exists: rrExists, keeps: rrKeeps } = rr;
  const [kindReady, setKindReady] = useState(false);
  useEffect(() => {
    if (!rr.loaded) return;
    const k = parseKind(rr.remote.data) ?? loadMaterialKind(kindKey);
    if (k && COMPONENT_MATERIALS[id]?.includes(k)) setKind(k);
    setKindReady(true);
  }, [rr.loaded, rr.remote, kindKey, id]);
  useEffect(() => {
    if (!kindReady) return;
    saveMaterialKind(kindKey, kind);
    if (rrKeeps && (kind !== '' || rrExists())) rrSave({ kind });
  }, [kindReady, kindKey, kind, rrKeeps, rrSave, rrExists]);
  const src = PROCEDURES.find((x) => x.id === MATERIAL_KIND[kind]?.[1]);
  const set = src && acceptanceFor(src.id);
  return (
    <div className="mb-3">
      <p className="text-xs font-bold text-slate-800">Material komponen (<i>component material</i>)</p>
      <p className="text-[11px] text-slate-500">Pilih bahan komponen ini; batas penerimaannya mengikuti prosedur material dasar (<i>base material</i>).</p>
      <select aria-label="Material komponen" className="my-1 w-full rounded border border-slate-300 bg-yellow-50 px-1 py-1 text-xs" value={kind} onChange={(e) => setKind(e.target.value)}>
        <option value="">Pilih material</option>
        {COMPONENT_MATERIALS[id].map((k) => <option key={k} value={k}>{MATERIAL_KIND[k][0]}</option>)}
      </select>
      {kind === 'pipe' && <DraftScope.Provider value={`${store ? `${store.projectId}|${store.itemKey}|` : ''}${id}|`}><PipeChecklist /></DraftScope.Provider>}
      {src && set && <GradeChecklist key={src.id} p={src} set={set} scope={id} store={store} />}
    </div>
  );
}

/** Isi satu prosedur dalam tiga tab: kriteria (angka batas dan hitung cepat), langkah, acuan Rules. Dipakai di Rumus dan tracker. */
export function ProcedureView({ p, refDate, store }: { p: Procedure; refDate?: string | null; /** Proyek dan item (tracker material); bila ada, hasil checklist juga disimpan di server. */ store?: CheckStore }) {
  const acc = acceptanceFor(p.id);
  const hasCalc = CALC_IDS.includes(p.id);
  const [tab, setTab] = useState<Tab>(p.id === 'C-H05E' || p.id === 'C-H09E' || p.id === 'C-M04E' || MACHINERY_IDS.includes(p.id) || acc ? 'checklist' : 'uji');
  const itemNames = p.items
    .map((i) => MATERIAL_ITEMS.find((m) => m.no === i.no && (i.kind === undefined || m.kind === i.kind)))
    .filter((m): m is NonNullable<typeof m> => Boolean(m))
    .map((m) => `${m.no} ${m.product}${m.kind ? ` (${m.kind})` : ''}`);
  const counts = refCounts(p);
  const tabs: { id: Tab; label: string }[] = [
    ...(p.id === 'C-H05E' || p.id === 'C-H09E' || p.id === 'C-M04E' || MACHINERY_IDS.includes(p.id) || acc ? [{ id: 'checklist' as const, label: 'Checklist' }] : []),
    { id: 'uji', label: 'Pengujian' },
    { id: 'kriteria', label: 'Parameter & hitung' },
    { id: 'langkah', label: 'Alur sertifikasi' },
  ];
  return (
    // checklist tanpa simpanan server tetap dipisah per proyek dan item
    <DraftScope.Provider value={store ? `${store.projectId}|${store.itemKey}|` : ''}>
    <div className="rounded-2xl border border-slate-200 bg-white p-3">
      <p className="text-[11px] font-bold uppercase tracking-wide text-teal-700">{p.id}</p>
      <h3 className="text-base font-extrabold text-slate-900">{p.title}</h3>
      <p className="mt-1 text-xs text-slate-600">{p.scope}</p>
      {itemNames.length > 0 && <p className="mt-1 text-[11px] text-slate-500">Item Circular 22-SV-185: {itemNames.join('; ')}</p>}
      {baseProcedures(p).length > 0 && <p className="mt-1 text-[11px] text-slate-500">Material dasar: {baseProcedures(p).map((b) => `${b.id.replace(/^C-/, '').replace(/E$/, '')} ${b.title}`).join('; ')}</p>}
      {counts.diperbarui > 0 && <p className="mt-1 text-[11px] font-semibold text-amber-700">{counts.diperbarui} acuan ITS sudah diperbarui ke Rules terbaru (lihat tab Pengujian).</p>}

      <div className="mt-3 flex flex-wrap gap-2">
        {tabs.map((t) => (
          <Chip key={t.id} tone="dark" selected={tab === t.id} onClick={() => setTab(t.id)}>{t.label}</Chip>
        ))}
      </div>

      <div className="mt-3">
        {tab === 'kriteria' && (
          <div>
            {acc && <AcceptancePanel set={acc} />}
            {p.id === 'C-H05E' && <><PipeParams /><PipeWallThickness title={p.title} /></>}
            {COMPONENT_MATERIALS[p.id] && <p className="mb-2 text-[11px] text-slate-500">Pilih material dasar komponen ini di tab Checklist.</p>}
            {p.id === 'C-M18E' && <p className="mt-2 text-[11px] text-slate-500">Pemeriksaan khusus stern tube (uji kekedapan, <i>tightness test</i>, 2,0 bar dan panjang bearing menurut diameter poros) ada di tab Checklist.</p>}
            {!acc && p.id !== 'C-H05E' && !COMPONENT_MATERIALS[p.id] && <p className="text-xs text-slate-600">Batas penerimaan (<i>acceptance criteria</i>) material untuk prosedur ini belum dimasukkan. Nomor tabel acuannya ada di tab Pengujian.</p>}
            {hasCalc && <CalcTable only={p.id} />}
          </div>
        )}
        {tab === 'langkah' && <StepsTab p={p} />}
        {tab === 'checklist' && COMPONENT_MATERIALS[p.id] && <ComponentMaterial id={p.id} store={store} />}
        {tab === 'checklist' && MACHINERY_IDS.includes(p.id) && <MachineryChecklist id={p.id} title={p.title} />}
        {tab === 'checklist' && p.id === 'C-M04E' && <DieselChecklist />}
        {tab === 'checklist' && p.id === 'C-H09E' && <AnchorLoad />}
        {tab === 'checklist' && p.id === 'C-H08E' && <ChainLoad />}
        {tab === 'checklist' && (p.id === 'C-H05E' ? <PipeChecklist /> : acc && <GradeChecklist p={p} set={acc} store={store} />)}
        {tab === 'uji' && (
          <>
            <TestTable p={p} refDate={refDate} />
            <SpecimenTable id={p.id} />
          </>
        )}
      </div>
    </div>
    </DraftScope.Provider>
  );
}

/** Rumus: pilih produk, lalu lihat kriteria, langkah, dan acuan Rules-nya. */
export default function MaterialProcedures({ refDate, contractDate }: { refDate?: string | null; contractDate?: string | null }) {
  const [q, setQ] = useState('');
  const [sel, setSel] = useState<string | null>(null);
  const [view, setView] = useState<'prosedur' | 'item'>('prosedur');
  const ed = editionState(contractDate, refDate);
  const date = contractDate || refDate || null;

  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return PROCEDURES;
    return PROCEDURES.filter((p) => `${p.id} ${p.title} ${p.scope} ${p.items.map((i) => MATERIAL_ITEMS.find((m) => m.no === i.no)?.product ?? '').join(' ')}`.toLowerCase().includes(s));
  }, [q]);
  const rowsByItem = useMemo(() => {
    const s = q.trim().toLowerCase();
    return catalogRows().filter(({ item }) => !s || String(item.no) === s || `${item.product} ${item.kind ?? ''}`.toLowerCase().includes(s));
  }, [q]);
  const chosen = PROCEDURES.find((p) => p.id === sel) ?? null;
  const groups = [
    { label: 'Hull (H)', items: list.filter((p) => p.id.startsWith('C-H')) },
    { label: 'Mesin dan komponen (M)', items: list.filter((p) => p.id.startsWith('C-M')) },
    { label: 'Listrik (E)', items: list.filter((p) => p.id.startsWith('C-E')) },
  ].filter((g) => g.items.length > 0);

  return (
    <div className="mt-4 rounded-2xl border border-slate-200 bg-white p-3">
      <p className="text-sm font-extrabold text-slate-900">Material dan komponen (<i>materials and components</i>) — ITS Part C</p>
      <p className="mt-0.5 text-xs text-slate-600">Pilih produk untuk melihat kriteria penerimaan (<i>acceptance criteria</i>), alur sertifikasi, dan acuan Rules-nya. Kriteria berupa angka tersedia untuk pelat, aluminium, baja cor, round bar/tempa, rantai, shaft liner, propeller, dan stern tube (lewat material dasarnya). Checklist Vol.III Juli 2026 tersedia untuk steering gear, pompa hidrolik, valve, bejana tekan, kopling, roda gigi, kompresor, poros, dan tebal pipa (<i>wall thickness</i>); produk lain menyusul.</p>
      <Notice tone={ed.level === 'warn' ? 'warn' : 'info'} size="xs" className="mt-2">{ed.text}</Notice>
      <input
        className="mt-2 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
        placeholder="Cari produk (mis. propeller, pipa, anchor, valve)"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        aria-label="Cari prosedur"
      />
      <div className="mt-2 flex gap-2">
        <Chip selected={view === 'prosedur'} onClick={() => setView('prosedur')}>Per prosedur ITS</Chip>
        <Chip selected={view === 'item'} onClick={() => setView('item')}>Per produk Circular ({MATERIAL_ITEMS.length})</Chip>
      </div>
      <details className="mt-2">
        <summary className="cursor-pointer text-xs font-bold">Tabel kalkulator</summary>
        <div className="mt-1"><CalcTable /></div>
      </details>
      {view === 'item' && (
        <div className="mt-2 max-h-72 overflow-auto">
          <table className="w-full border-collapse text-xs">
            <thead><tr><th className={TH}>No</th><th className={TH}>Produk</th><th className={TH}>Prosedur ITS</th></tr></thead>
            <tbody>
              {rowsByItem.map(({ item, direct, base }) => (
                <tr key={`${item.no}|${item.kind ?? ''}`}>
                  <td className={TD}>{item.no}</td>
                  <td className={TD}><b>{item.product}</b>{item.kind && <span className="block text-[10px] text-slate-500">{item.kind}</span>}</td>
                  <td className={TD}>
                    {direct.length === 0 && <span className="text-slate-400">belum ada</span>}
                    {[...direct, ...base].map((p) => (
                      <button key={p.id} type="button" className={`mr-1 underline ${base.includes(p) ? 'text-slate-500' : 'font-semibold'}`} title={base.includes(p) ? 'Material dasar' : undefined} onClick={() => setSel(p.id)}>{p.id.replace(/^C-/, '').replace(/E$/, '')}</button>
                    ))}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {rowsByItem.length === 0 && <p className="mt-2 text-xs text-slate-500">Tidak ada produk yang cocok.</p>}
        </div>
      )}
      <div className="mt-2 max-h-72 overflow-auto" hidden={view !== 'prosedur'}>
        <table className="w-full border-collapse text-xs">
          <thead><tr><th className={TH}>Produk</th><th className={TH}>Jenis</th><th className={TH}>Uji</th><th className={TH}>Angka batas</th></tr></thead>
          {groups.map((g) => (
            <tbody key={g.label}>
              <tr><th colSpan={4} className={`${TD} bg-teal-50 text-left`}>{g.label}</th></tr>
              {g.items.map((p) => (
                <tr key={p.id} className={sel === p.id ? 'bg-amber-50' : ''}>
                  <td className={TD}><button type="button" className="text-left font-semibold underline" onClick={() => setSel(sel === p.id ? null : p.id)}>{p.title}</button></td>
                  <td className={TD}>{new Set(p.tests.flatMap((t) => (t.group ? [t.group] : []))).size || 1}</td>
                  <td className={TD}>{new Set(p.tests.map((t) => t.name)).size}</td>
                  <td className={TD}>{acceptanceFor(p.id) ? '✓' : '—'}</td>
                </tr>
              ))}
            </tbody>
          ))}
        </table>
      </div>
      {list.length === 0 && <p className="mt-2 text-xs text-slate-500">Tidak ada produk yang cocok.</p>}
      {chosen && <div className="mt-3"><ProcedureView key={chosen.id} p={chosen} refDate={date} /></div>}
    </div>
  );
}
