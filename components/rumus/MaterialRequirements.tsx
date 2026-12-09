'use client';

import React, { useMemo, useState } from 'react';
import { Chip } from '../Controls';
import { CELL_LEGEND, COL_LEGEND, COL_SHORT, NOTES, groupRequirements, hiddenByVessel, itemsRequired } from '../../lib/materialRules';
import type { MatItem, MatTipe, ReqGroup, VesselCtx } from '../../lib/materialRules';

type Profile = 'all' | 'tug' | 'barge';
const CTX: Record<Exclude<Profile, 'all'>, VesselCtx> = {
  tug: { vesselType: 'Tugboat', propelled: true },
  barge: { vesselType: 'Tongkang', propelled: false },
};
const CODE_TONE: Record<string, string> = { V: 'text-teal-800', X: 'text-sky-700', M: 'text-amber-700' };
const KIND_MAX = 32;

/** Satu kelompok: syaratnya ditulis sekali, lalu daftar produk yang memakai syarat itu. */
function Group({ g }: { g: ReqGroup }) {
  const notes = Array.from(new Set(g.lines.flatMap((l) => l.notes)));
  return (
    <li className="px-3 py-2.5">
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
        {g.lines.map((l, i) => (
          <span key={i} className="text-xs text-slate-700" title={l.col ? COL_LEGEND[l.col] : undefined}>
            {l.col && <span className="text-slate-500">{COL_SHORT[l.col]}: </span>}
            <b className={l.code ? CODE_TONE[l.code] : 'text-teal-800'}>{l.who}</b>
            {l.notes.length > 0 && <span className="text-slate-500"> (cat. {l.notes.join(', ')})</span>}
          </span>
        ))}
        <span className="ml-auto text-[11px] text-slate-400">{g.items.length} item</span>
      </div>
      <p className="mt-1 text-sm leading-snug text-slate-900">
        {g.items.map((it, i) => (
          <React.Fragment key={`${it.no}|${it.kind ?? ''}`}>
            {i > 0 && <span className="text-slate-300"> · </span>}
            <span title={it.kind ? `${it.product} (${it.kind})` : it.product}>
              <span className="tabular-nums text-slate-400">{it.no}</span> {it.product}
              {it.kind && it.kind.length <= KIND_MAX && <span className="text-slate-500"> ({it.kind})</span>}
            </span>
          </React.Fragment>
        ))}
      </p>
      {notes.length > 0 && (
        <ul className="mt-1 space-y-0.5 text-[11px] leading-snug text-slate-500">
          {notes.map((n) => (
            <li key={n}>
              <b>Cat. {n}</b>: {NOTES[n]}
            </li>
          ))}
        </ul>
      )}
    </li>
  );
}

/** Persyaratan per tipe material (Circular 22-SV-185, Lampiran 1), diringkas per kelompok syarat. */
export default function MaterialRequirements({ tipe }: { tipe: MatTipe }) {
  const [q, setQ] = useState('');
  const [prof, setProf] = useState<Profile>('all');

  const { groups, shown, hidden } = useMemo(() => {
    const req = itemsRequired(tipe);
    const kept = prof === 'all' ? req : req.filter((it) => !hiddenByVessel(it, CTX[prof]));
    const s = q.trim().toLowerCase();
    const match = (it: MatItem) => !s || String(it.no) === s || it.product.toLowerCase().includes(s) || (it.kind ?? '').toLowerCase().includes(s);
    const found = kept.filter(match);
    return { groups: groupRequirements(found, tipe), shown: found.length, hidden: req.length - kept.length };
  }, [tipe, q, prof]);

  return (
    <div className="mt-4 border-t border-slate-100 pt-3">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3">
        <h4 className="text-sm font-bold text-slate-900">Persyaratan · tipe {tipe}</h4>
        <span className="text-xs text-slate-500">
          {shown} item · {groups.length} kelompok syarat{hidden > 0 ? ` · ${hidden} disembunyikan` : ''}
        </span>
      </div>

      <div className="mt-2 flex flex-wrap items-center gap-2">
        <Chip selected={prof === 'all'} onClick={() => setProf('all')}>Semua kapal</Chip>
        <Chip selected={prof === 'tug'} onClick={() => setProf('tug')}>Tugboat</Chip>
        <Chip selected={prof === 'barge'} onClick={() => setProf('barge')}>Tongkang</Chip>
      </div>
      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Cari item (mis. anchor, plate, 32)"
        className="mt-2 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-teal-500"
      />

      <details className="mt-2 rounded-xl border border-sky-200 bg-sky-50 p-2 text-xs text-sky-900">
        <summary className="cursor-pointer font-semibold">Arti istilah</summary>
        <ul className="mt-2 space-y-0.5">
          {Object.entries(COL_LEGEND).map(([k, v]) => (
            <li key={k}>
              <b>{COL_SHORT[k as keyof typeof COL_SHORT]}</b> ({k}): {v}
            </li>
          ))}
          {Object.entries(CELL_LEGEND).map(([k, v]) => (
            <li key={k}>
              <b>{k}</b>: {v}
            </li>
          ))}
        </ul>
      </details>

      {groups.length === 0 ? (
        <p className="mt-3 rounded-2xl border border-dashed border-slate-300 p-4 text-center text-sm text-slate-500">Tidak ada item yang cocok.</p>
      ) : (
        <ul className="mt-3 divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200 bg-white">
          {groups.map((g) => (
            <Group key={g.key} g={g} />
          ))}
        </ul>
      )}
      <p className="mt-2 text-[11px] text-slate-500">Syarat pengelasan (welding shop, WPS, welder) ada di baris di atas. Item yang tidak tercantum tidak disyaratkan untuk tipe ini.</p>
    </div>
  );
}
