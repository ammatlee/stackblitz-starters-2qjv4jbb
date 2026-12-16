'use client';

import React, { useMemo, useState } from 'react';
import { Chip, Notice } from '../../Controls';
import { num } from '../../../lib/classValidity/dateUtils';
import { MATERIAL_ITEMS } from '../../../lib/materialRules';
import { ACS_STEPS, PROCEDURES, SCHEME_LABEL, editionState, pipeTestPressure, refTiming } from '../../../lib/materialProcedures';
import type { Procedure, RefStatus, RuleRef, Scheme } from '../../../lib/materialProcedures';
import { NumField, Out } from '../parts';

const dmy = (iso: string) => iso.split('-').reverse().join('.');

const STATUS_STYLE: Record<RefStatus, { label: string; cls: string; hint: string }> = {
  ok: { label: 'Cocok', cls: 'bg-teal-100 text-teal-800', hint: 'Sudah dicocokkan dengan Vol.V edisi Juli 2026' },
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

function PipePressure() {
  const [p, setP] = useState('');
  const res = pipeTestPressure(p.trim() === '' ? null : num(p));
  return (
    <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50 p-3">
      <p className="text-xs font-bold text-slate-800">Tekanan uji hidrolik pipa</p>
      <div className="mt-2 grid grid-cols-2 gap-2">
        <NumField label="Tekanan kerja pipa" unit="bar" value={p} onChange={setP} />
        <Out label="Tekanan uji standar" value={res ? String(res.bar) : '—'} unit="bar" tone={res ? 'ok' : 'idle'} />
      </div>
      <p className="mt-1 text-[11px] text-slate-600">{res ? res.basis : 'Isi tekanan kerja.'} Pipa berdinding tipis berdiameter luar besar: tekanan dibatasi agar yield tidak terlampaui (Vol.V Sec. 5 A.8.8.2, tanpa rumus).</p>
    </div>
  );
}

/** Isi satu prosedur: syarat awal, uji dan acuannya, dokumen. Dipakai di Rumus dan sebagai ringkasan di tracker. */
export function ProcedureView({ p, refDate }: { p: Procedure; refDate?: string | null }) {
  const [scheme, setScheme] = useState<Scheme>('non-acs');
  const itemNames = p.items
    .map((i) => MATERIAL_ITEMS.find((m) => m.no === i.no && (i.kind === undefined || m.kind === i.kind)))
    .filter((m): m is NonNullable<typeof m> => Boolean(m))
    .map((m) => `${m.no} ${m.product}${m.kind ? ` (${m.kind})` : ''}`);
  let lastGroup: string | undefined;
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-3">
      <p className="text-[11px] font-bold uppercase tracking-wide text-teal-700">{p.id}</p>
      <h3 className="text-base font-extrabold text-slate-900">{p.title}</h3>
      <p className="mt-1 text-xs text-slate-600">{p.scope}</p>
      {itemNames.length > 0 && <p className="mt-1 text-[11px] text-slate-500">Item Circular 22-SV-185: {itemNames.join('; ')}</p>}

      <div className="mt-3 flex gap-2">
        {(Object.keys(SCHEME_LABEL) as Scheme[]).map((s) => (
          <Chip key={s} selected={scheme === s} onClick={() => setScheme(s)}>{SCHEME_LABEL[s]}</Chip>
        ))}
      </div>

      <p className="mt-3 text-xs font-bold text-slate-800">{scheme === 'acs' ? 'Langkah jalur ACS' : 'Sebelum uji'}</p>
      <ul className="mt-1 list-disc space-y-1 pl-4 text-xs text-slate-700">
        {(scheme === 'acs' ? ACS_STEPS : p.prerequisites).map((t, i) => <li key={i}>{t}</li>)}
      </ul>
      {p.materialFrom && (
        <p className="mt-2 text-xs text-slate-700"><b>Uji material mengikuti:</b> {p.materialFrom.join('; ')}</p>
      )}

      <p className="mt-3 text-xs font-bold text-slate-800">{scheme === 'acs' ? 'Acuan untuk menilai laporan uji manufaktur' : 'Uji dan acuan Rules'}</p>
      <div className="mt-1 space-y-2">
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
      {p.notes && p.notes.map((n, i) => <p key={i} className="mt-2 text-[11px] text-slate-600">{n}</p>)}
      {p.id === 'C-H05E' && <PipePressure />}
    </div>
  );
}

/** Rumus: cari prosedur ITS Part C, ringkasan uji dan acuan dulu, kalkulator hanya di dalam prosedur yang punya angka. */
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

  return (
    <div className="mt-4 rounded-2xl border border-slate-200 bg-white p-3">
      <p className="text-sm font-extrabold text-slate-900">Prosedur sertifikasi (ITS Part C)</p>
      <p className="mt-0.5 text-xs text-slate-600">Cara sertifikasi per produk: uji apa, acuan Rules mana, form laporan, dokumen ke OGS. Kelompok H (hull) dan M01–M03 (poros, shaft liner, baling-baling) dulu.</p>
      <Notice tone={ed.level === 'warn' ? 'warn' : 'info'} size="xs" className="mt-2">{ed.text}</Notice>
      <input
        className="mt-2 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
        placeholder="Cari produk (mis. anchor, pipa, plate, rudder)"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        aria-label="Cari prosedur"
      />
      <div className="mt-2 flex flex-wrap gap-2">
        {list.map((p) => (
          <Chip key={p.id} selected={sel === p.id} onClick={() => setSel(sel === p.id ? null : p.id)}>
            {p.id.replace('C-', '').replace('E', '')} {p.title}
          </Chip>
        ))}
        {list.length === 0 && <p className="text-xs text-slate-500">Tidak ada prosedur yang cocok.</p>}
      </div>
      {chosen && <div className="mt-3"><ProcedureView key={chosen.id} p={chosen} refDate={date} /></div>}
    </div>
  );
}
