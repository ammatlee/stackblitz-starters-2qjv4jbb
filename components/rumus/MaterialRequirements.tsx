'use client';

import React, { useMemo, useState } from 'react';
import { Chip } from '../Controls';
import { CELL_LEGEND, COL_LEGEND, NOTES, WELDING, cellsFor, hiddenByVessel, itemsRequired, parseCell, weldingItemsRequired } from '../../lib/materialRules';
import type { MatItem, MatTipe, VesselCtx } from '../../lib/materialRules';

type Profile = 'all' | 'tug' | 'barge';
const CTX: Record<Exclude<Profile, 'all'>, VesselCtx> = {
  tug: { vesselType: 'Tugboat', propelled: true },
  barge: { vesselType: 'Tongkang', propelled: false },
};
const CODE_TONE: Record<string, string> = { V: 'text-teal-800', X: 'text-sky-700', M: 'text-amber-700' };
const TH = 'sticky top-0 z-[1] border-b border-slate-200 bg-slate-50 px-1 py-2 font-semibold';
const TD = 'border-b border-slate-100 px-1 py-1.5 align-top';

/** Satu sel syarat (MP / TA / PC): kode V/X/M dengan nomor catatan sebagai superskrip. Sama dengan tampilan di Newbuilding. */
function Cell({ v }: { v: string }) {
  const p = parseCell(v);
  if (!p) return <span className="text-slate-300">–</span>;
  return (
    <span className={`font-bold ${CODE_TONE[p.code]}`} title={CELL_LEGEND[p.code]}>
      {p.code}
      {p.notes.length > 0 && <sup className="ml-0.5 text-[9px] font-semibold text-slate-500">{p.notes.join(',')}</sup>}
    </span>
  );
}

/** Nomor catatan yang dipakai satu item. */
function notesOf(it: MatItem, tipe: MatTipe): number[] {
  if (it.welding) return [];
  const c = cellsFor(it, tipe);
  if (typeof c === 'string') return [];
  return c.flatMap((x) => parseCell(x)?.notes ?? []);
}

/** Kolom syarat: tiga sel MP/TA/PC, atau satu sel gabungan untuk tipe D dan item pengelasan. */
function Requirement({ it, tipe }: { it: MatItem; tipe: MatTipe }) {
  const span = (node: React.ReactNode) => (
    <td colSpan={3} className={`${TD} text-center text-[11px] leading-tight text-slate-700`}>
      {node}
    </td>
  );
  if (it.welding) {
    const a = WELDING[it.welding][tipe];
    return span(<b className="text-teal-800">{a ?? '–'}</b>);
  }
  const c = cellsFor(it, tipe);
  if (typeof c === 'string') return span(c === '-' ? '–' : c);
  return (
    <>
      {c.map((cell, i) => (
        <td key={i} className={`${TD} text-center text-xs`}>
          <Cell v={cell} />
        </td>
      ))}
    </>
  );
}

/** Persyaratan per tipe material (Circular 22-SV-185, Lampiran 1): tabel yang sama dengan Newbuilding, tanpa kolom centang. */
export default function MaterialRequirements({ tipe }: { tipe: MatTipe }) {
  const [q, setQ] = useState('');
  const [prof, setProf] = useState<Profile>('all');
  const [open, setOpen] = useState(false);

  const { rows, hidden } = useMemo(() => {
    const req = itemsRequired(tipe);
    const kept = prof === 'all' ? req : req.filter((it) => !hiddenByVessel(it, CTX[prof]));
    const s = q.trim().toLowerCase();
    const match = (it: MatItem) => !s || String(it.no) === s || it.product.toLowerCase().includes(s) || (it.kind ?? '').toLowerCase().includes(s);
    return { rows: [...kept, ...weldingItemsRequired(tipe)].filter(match), hidden: req.length - kept.length };
  }, [tipe, q, prof]);

  const usedNotes = useMemo(() => Array.from(new Set(rows.flatMap((it) => notesOf(it, tipe)))).sort((a, b) => a - b), [rows, tipe]);
  const threeCols = tipe !== 'D';
  const searching = q.trim() !== '';
  const showList = open || searching;

  return (
    <div className="mt-4 border-t border-slate-100 pt-3">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3">
        <h4 className="text-sm font-bold text-slate-900">Persyaratan (<i>requirements</i>) · tipe {tipe}</h4>
        <span className="text-xs text-slate-500">
          {rows.length} item{hidden > 0 ? ` · ${hidden} disembunyikan` : ''}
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

      {!searching && (
        <button
          type="button"
          onClick={() => setOpen(!open)}
          aria-expanded={open}
          className="mt-2 flex w-full items-center justify-between rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
        >
          <span>{open ? 'Sembunyikan daftar' : `Tampilkan daftar (${rows.length} item)`}</span>
          <span aria-hidden className={`text-[10px] text-slate-400 transition ${open ? 'rotate-180' : ''}`}>
            ▼
          </span>
        </button>
      )}

      {showList && (
        <>
      {threeCols && (
        <p className="mt-2 text-[11px] leading-snug text-slate-500">
          <b className="text-teal-800">V</b> Sertifikat BKI · <b className="text-sky-700">X</b> BKI / IACS · <b className="text-amber-700">M</b> Sertifikat manufaktur (<i>manufacturer certificate</i>) · – tidak disyaratkan
        </p>
      )}
      <details className="mt-1.5 rounded-xl border border-sky-200 bg-sky-50 p-2 text-xs text-sky-900">
        <summary className="cursor-pointer font-semibold">Arti istilah</summary>
        <ul className="mt-2 space-y-0.5">
          {Object.entries(COL_LEGEND).map(([k, v]) => (
            <li key={k}>
              <b>{k}</b>: {v}
            </li>
          ))}
          {Object.entries(CELL_LEGEND).map(([k, v]) => (
            <li key={k}>
              <b>{k}</b>: {v}
            </li>
          ))}
        </ul>
      </details>

      {rows.length === 0 ? (
        <p className="mt-3 rounded-2xl border border-dashed border-slate-300 p-4 text-center text-sm text-slate-500">Tidak ada item yang cocok.</p>
      ) : (
        <div className="mt-3 max-h-[60vh] overflow-auto overscroll-contain rounded-2xl border border-slate-200 bg-white">
          <table className="w-full table-fixed border-separate border-spacing-0 text-left">
            <colgroup>
              <col className="w-9" />
              <col />
              {threeCols ? (
                <>
                  <col className="w-11 sm:w-14" />
                  <col className="w-11 sm:w-14" />
                  <col className="w-11 sm:w-14" />
                </>
              ) : (
                <col className="w-2/5" />
              )}
            </colgroup>
            <thead className="text-[11px] font-semibold text-slate-600">
              <tr>
                <th className={`${TH} pl-2`}>No</th>
                <th className={`${TH} text-left`}>Produk</th>
                {threeCols ? (
                  (['MP', 'TA', 'PC'] as const).map((c) => (
                    <th key={c} className={`${TH} text-center`} title={COL_LEGEND[c]}>
                      {c}
                    </th>
                  ))
                ) : (
                  <th className={`${TH} text-center`}>Syarat</th>
                )}
              </tr>
            </thead>
            <tbody>
              {rows.map((it) => (
                <tr key={`${it.no}|${it.kind ?? ''}`}>
                  <td className={`${TD} pl-2 text-xs text-slate-500`}>{it.no}</td>
                  <td className={`${TD} pr-2 text-xs text-slate-900`}>
                    <span className="font-semibold">{it.product}</span>
                    {it.kind ? <span className="block text-[11px] font-normal text-slate-500">{it.kind}</span> : null}
                  </td>
                  <Requirement it={it} tipe={tipe} />
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {usedNotes.length > 0 && (
        <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50 p-3 text-[11px] leading-snug text-slate-600">
          <p className="mb-1 font-semibold text-slate-700">Catatan</p>
          <ol className="space-y-0.5">
            {usedNotes.map((n) => (
              <li key={n}>
                <b>{n}</b>. {NOTES[n]}
              </li>
            ))}
          </ol>
        </div>
      )}
        </>
      )}
    </div>
  );
}
