'use client';

import React, { useMemo, useState } from 'react';
import { Chip } from '../Controls';
import { CELL_LEGEND, COL_LEGEND, COL_SHORT, NOTES, hiddenByVessel, itemsRequired, requirementLines, weldingItemsRequired } from '../../lib/materialRules';
import type { MatItem, MatTipe, VesselCtx } from '../../lib/materialRules';

type Profile = 'all' | 'tug' | 'barge';
const CTX: Record<Exclude<Profile, 'all'>, VesselCtx> = {
  tug: { vesselType: 'Tugboat', propelled: true },
  barge: { vesselType: 'Tongkang', propelled: false },
};
const CODE_TONE: Record<string, string> = { V: 'text-teal-800', X: 'text-sky-700', M: 'text-amber-700' };

function Item({ it, tipe }: { it: MatItem; tipe: MatTipe }) {
  const lines = requirementLines(it, tipe);
  const notes = Array.from(new Set(lines.flatMap((l) => l.notes)));
  return (
    <li className="px-3 py-2.5">
      <p className="text-sm font-semibold text-slate-900">
        <span className="mr-1.5 tabular-nums text-slate-400">{it.no}.</span>
        {it.product}
      </p>
      {it.kind && <p className="text-xs text-slate-500">{it.kind}</p>}
      <div className="mt-1 flex flex-wrap gap-1.5">
        {lines.map((l, i) =>
          l.col ? (
            <span key={i} className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs text-slate-700" title={COL_LEGEND[l.col]}>
              {COL_SHORT[l.col]}: <b className={l.code ? CODE_TONE[l.code] : ''}>{l.who}</b>
              {l.notes.length > 0 && <span className="text-slate-500"> (cat. {l.notes.join(', ')})</span>}
            </span>
          ) : (
            <p key={i} className="text-xs text-slate-700">
              <b className={l.code ? CODE_TONE[l.code] : 'text-teal-800'}>{l.who}</b>
              {l.notes.length > 0 && <span className="text-slate-500"> (cat. {l.notes.join(', ')})</span>}
            </p>
          )
        )}
      </div>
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

/** Daftar persyaratan per item untuk satu tipe material (Circular 22-SV-185, Lampiran 1). */
export default function MaterialRequirements({ tipe }: { tipe: MatTipe }) {
  const [q, setQ] = useState('');
  const [prof, setProf] = useState<Profile>('all');

  const { products, welding, hidden } = useMemo(() => {
    const req = itemsRequired(tipe);
    const kept = prof === 'all' ? req : req.filter((it) => !hiddenByVessel(it, CTX[prof]));
    const s = q.trim().toLowerCase();
    const match = (it: MatItem) => !s || String(it.no) === s || it.product.toLowerCase().includes(s) || (it.kind ?? '').toLowerCase().includes(s);
    return { products: kept.filter(match), welding: weldingItemsRequired(tipe).filter(match), hidden: req.length - kept.length };
  }, [tipe, q, prof]);

  const total = products.length + welding.length;

  return (
    <div className="mt-4 border-t border-slate-100 pt-3">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3">
        <h4 className="text-sm font-bold text-slate-900">Persyaratan per item · tipe {tipe}</h4>
        <span className="text-xs text-slate-500">
          {total} item{hidden > 0 ? ` · ${hidden} disembunyikan` : ''}
        </span>
      </div>

      <div className="mt-2 flex flex-wrap items-center gap-2">
        <Chip selected={prof === 'all'} onClick={() => setProf('all')}>Semua jenis kapal</Chip>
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

      {total === 0 ? (
        <p className="mt-3 rounded-2xl border border-dashed border-slate-300 p-4 text-center text-sm text-slate-500">Tidak ada item yang cocok.</p>
      ) : (
        <>
          {products.length > 0 && (
            <ul className="mt-3 divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200 bg-white">
              {products.map((it) => (
                <Item key={`${it.no}|${it.kind ?? ''}`} it={it} tipe={tipe} />
              ))}
            </ul>
          )}
          {welding.length > 0 && (
            <>
              <h5 className="mt-3 px-1 text-xs font-bold uppercase tracking-wide text-slate-600">Pengelasan</h5>
              <ul className="mt-1 divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200 bg-white">
                {welding.map((it) => (
                  <Item key={it.no} it={it} tipe={tipe} />
                ))}
              </ul>
            </>
          )}
        </>
      )}
    </div>
  );
}
