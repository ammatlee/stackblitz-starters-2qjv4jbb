'use client';

import React, { useState } from 'react';
import { Chip } from '../../Controls';
import { Bi } from '../Bi';
import { SEA_GROUP_EN, SEA_ITEM_EN, SEA_PARAM_EN } from '../../../lib/bilingual';
import { REQ_LABEL, SEA_GROUPS, seaItems } from '../../../lib/newbuildingSeaTrial';
import type { Req, SeaItem } from '../../../lib/newbuildingSeaTrial';

/* Daftar item sea trial (BKI Guidance for Sea Trials, Tabel 1) dengan filter Class / Statutory / Recommended.
   Membaca data yang sama dengan tracker proyek; tanpa status. */

type Filter = 'all' | 'class' | 'statutory' | 'recommended';
const ITEMS = seaItems('NB');
const FILTERS: { key: Filter; label: string }[] = [
  { key: 'all', label: 'Semua' },
  { key: 'class', label: 'Class' },
  { key: 'statutory', label: 'Statutory' },
  { key: 'recommended', label: 'Recommended' },
];
const countOf = (f: Filter) => (f === 'all' ? ITEMS.length : ITEMS.filter((it) => it.req.includes(f)).length);

const TONE: Record<Req, string> = {
  statutory: 'border-rose-200 bg-rose-50 text-rose-800',
  class: 'border-sky-200 bg-sky-50 text-sky-800',
  recommended: 'border-slate-200 bg-slate-50 text-slate-700',
  proc: 'border-violet-200 bg-violet-50 text-violet-800',
};

function ItemRow({ it, open, onToggle }: { it: SeaItem; open: boolean; onToggle: () => void }) {
  const accept = (it.criteria ?? []).filter((c) => c.kind === 'accept');
  const method = (it.criteria ?? []).filter((c) => c.kind === 'method');
  return (
    <li className="rounded-lg border border-slate-200 bg-white">
      <button type="button" aria-expanded={open} onClick={onToggle} className="flex w-full items-start gap-2 px-2.5 py-2 text-left">
        {it.no && <span className="shrink-0 pt-0.5 text-[11px] font-bold tabular-nums text-slate-500">{it.no}</span>}
        <span className="min-w-0 flex-1">
          <span className={`block text-sm font-semibold text-slate-900 ${open ? '' : 'line-clamp-2'}`}>{it.label}</span>
          {SEA_ITEM_EN[it.label] && <span className="block text-[11px] italic text-slate-500">{SEA_ITEM_EN[it.label]}</span>}
        </span>
        <span aria-hidden className={`shrink-0 text-slate-400 transition-transform ${open ? 'rotate-90' : ''}`}>›</span>
      </button>
      {open && (
        <div className="space-y-1.5 border-t border-slate-100 px-2.5 py-2 text-xs text-slate-700">
          <div className="flex flex-wrap items-center gap-1">
            {it.req.map((r) => <span key={r} className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${TONE[r]}`}>{REQ_LABEL[r]}</span>)}
            {it.ifAny && <span className="rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-800">Jika ada di kapal</span>}
          </div>
          <p className="text-[11px] text-slate-500">Required by: {it.ref}</p>
          {it.hint && <p>{it.hint}</p>}
          {accept.length > 0 && (
            <div>
              <p className="font-semibold text-slate-800">Kriteria penerimaan (<i>acceptance criteria</i>)</p>
              <ul className="list-disc space-y-0.5 pl-4">{accept.map((c) => <li key={c.param}><span className="font-semibold"><Bi t={c.param} en={SEA_PARAM_EN} />:</span> {c.value}{c.note ? ` (${c.note})` : ''}</li>)}</ul>
            </div>
          )}
          {method.length > 0 && (
            <div>
              <p className="font-semibold text-slate-800">Metode uji (<i>test method</i>) dan pencatatan</p>
              <ul className="list-disc space-y-0.5 pl-4">{method.map((c) => <li key={c.param}><span className="font-semibold"><Bi t={c.param} en={SEA_PARAM_EN} />:</span> {c.value}{c.note ? ` (${c.note})` : ''}</li>)}</ul>
            </div>
          )}
          {it.notes?.map((n) => <p key={n} className="text-slate-600">{n}</p>)}
        </div>
      )}
    </li>
  );
}

export default function SeaTrialList() {
  const [f, setF] = useState<Filter>('class');
  const [openKey, setOpenKey] = useState<string | null>(null);
  const shown = (g: string) => ITEMS.filter((it) => it.group === g && (f === 'all' || it.req.includes(f)));
  return (
    <section className="space-y-3">
      <p className="rounded-xl bg-slate-50 p-3 text-xs text-slate-600">
        Sumber: BKI Guidance for Sea Trials of Motor Vessels (Pt.1 Vol.B, 2019), Tabel 1. Label Statutory mengikuti kolom &ldquo;Required by&rdquo;; cakupan yang berlaku untuk suatu kapal tetap bergantung pada otorisasi dan aturan negara bendera (<i>flag State</i>). Satu item dapat memiliki lebih dari satu label.
      </p>
      <div className="flex flex-wrap gap-2">
        {FILTERS.map((x) => <Chip key={x.key} selected={f === x.key} onClick={() => setF(x.key)}>{x.label} ({countOf(x.key)})</Chip>)}
      </div>
      {SEA_GROUPS.map((g) => {
        const list = shown(g.key);
        if (list.length === 0) return null;
        return (
          <div key={g.key}>
            <h3 className="mb-2 text-xs font-bold text-slate-700"><Bi t={g.title} en={SEA_GROUP_EN} /></h3>
            <ul className="space-y-1.5">{list.map((it) => <ItemRow key={it.key} it={it} open={openKey === it.key} onToggle={() => setOpenKey(openKey === it.key ? null : it.key)} />)}</ul>
          </div>
        );
      })}
      {f !== 'all' && <p className="text-[11px] text-slate-500">Item prosedur (Persiapan, <i>preparation</i>) hanya tampil pada filter Semua.</p>}
    </section>
  );
}
