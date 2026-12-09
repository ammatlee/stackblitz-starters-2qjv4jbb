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
const PILL_TONE: Record<string, string> = {
  V: 'bg-teal-50 text-teal-900',
  X: 'bg-sky-50 text-sky-900',
  M: 'bg-amber-50 text-amber-900',
  none: 'bg-slate-100 text-slate-800',
};
/** Kelompok sebesar ini atau lebih kecil langsung terbuka; yang lebih besar dilipat. */
const OPEN_MAX = 4;

/** Satu kelompok: syarat (selalu terlihat, termasuk catatannya), lalu daftar produk yang bisa dilipat. */
function Group({ g, forceOpen }: { g: ReqGroup; forceOpen: boolean }) {
  const notes = Array.from(new Set(g.lines.flatMap((l) => l.notes)));
  return (
    <li>
      <details open={forceOpen || g.items.length <= OPEN_MAX} className="group">
        <summary className="flex cursor-pointer list-none items-start gap-3 px-3 py-3 hover:bg-slate-50 [&::-webkit-details-marker]:hidden">
          <span className="min-w-0 flex-1">
            <span className="flex flex-wrap gap-1.5">
              {g.lines.map((l, i) => (
                <span key={i} className={`rounded-md px-2 py-1 text-xs leading-snug ${PILL_TONE[l.code ?? 'none']}`} title={l.col ? COL_LEGEND[l.col] : undefined}>
                  {l.col && <span className="opacity-70">{COL_SHORT[l.col]} · </span>}
                  <b>{l.who}</b>
                  {l.notes.length > 0 && <span className="opacity-70"> (cat. {l.notes.join(', ')})</span>}
                </span>
              ))}
            </span>
            {notes.length > 0 && (
              <span className="mt-1.5 block space-y-0.5 text-[11px] leading-snug text-slate-500">
                {notes.map((n) => (
                  <span key={n} className="block">
                    <b>Cat. {n}</b>: {NOTES[n]}
                  </span>
                ))}
              </span>
            )}
          </span>
          <span className="flex shrink-0 items-center gap-1.5 pt-1 text-xs font-semibold text-slate-600">
            {g.items.length} item
            <span aria-hidden className="text-[10px] text-slate-400 transition group-open:rotate-180">
              ▼
            </span>
          </span>
        </summary>
        <ul className="space-y-1 border-t border-slate-100 bg-slate-50/60 px-3 py-2.5">
          {g.items.map((it) => (
            <li key={`${it.no}|${it.kind ?? ''}`} className="flex gap-2 text-sm leading-snug text-slate-900">
              <span className="w-6 shrink-0 text-right tabular-nums text-slate-400">{it.no}</span>
              <span className="min-w-0">
                {it.product}
                {it.kind && <span className="text-xs text-slate-500"> · {it.kind}</span>}
              </span>
            </li>
          ))}
        </ul>
      </details>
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
            <Group key={g.key} g={g} forceOpen={q.trim() !== ''} />
          ))}
        </ul>
      )}
      <p className="mt-2 text-[11px] text-slate-500">Syarat pengelasan (welding shop, WPS, welder) ada di baris di atas. Item yang tidak tercantum tidak disyaratkan untuk tipe ini.</p>
    </div>
  );
}
