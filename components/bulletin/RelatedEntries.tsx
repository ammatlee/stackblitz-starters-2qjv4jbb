import React from 'react';
import { dmy, kindLabel, type Entry } from './shared';

/** Entri lain yang mirip (tag / kategori sama). Tidak tampil bila kosong. */
export default function RelatedEntries({ items, onOpen }: { items: Entry[]; onOpen: (e: Entry) => void }) {
  if (items.length === 0) return null;
  return (
    <section className="mt-6" aria-labelledby="related-h">
      <h2 id="related-h" className="text-xs font-bold uppercase tracking-widest text-teal-700">Entri terkait</h2>
      <ul className="mt-3 grid gap-3 sm:grid-cols-3">
        {items.map((e) => (
          <li key={e.id} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm hover:border-teal-500">
            <button type="button" onClick={() => onOpen(e)} className="block h-full w-full text-left">
              {e.cover_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={e.cover_url} alt="" loading="lazy" className="h-28 w-full object-cover" />
              ) : (
                <div className="h-28 w-full bg-gradient-to-br from-teal-700 to-slate-800" aria-hidden="true" />
              )}
              <div className="p-3">
                <p className="line-clamp-3 text-sm font-bold text-slate-900">{e.title}</p>
                <p className="mt-1.5 text-xs text-slate-500">{[kindLabel(e.kind), dmy(e.updated_at)].filter(Boolean).join(' · ')}</p>
              </div>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
