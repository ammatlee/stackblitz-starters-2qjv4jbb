'use client';

import React from 'react';
import type { NbView } from '../../lib/newbuildingRoute';

export const NB_TABS: { view: NbView; label: string }[] = [
  { view: 'stage', label: 'Tahapan' },
  { view: 'drawing', label: 'Gambar' },
  { view: 'finding', label: 'Temuan' },
  { view: 'tank', label: 'Uji tangki' },
  { view: 'seatrial', label: 'Sea trial' },
  { view: 'inclining', label: 'Inclining' },
  { view: 'docs', label: 'Dokumen' },
  { view: 'material', label: 'Material' },
];

/** Pindah antar pelacak satu proyek tanpa kembali ke Tahapan dulu. */
export default function NbTabs({ current, onGo }: { current: NbView; onGo: (v: NbView) => void }) {
  return (
    <nav aria-label="Pelacak proyek" className="mx-auto max-w-6xl px-4 pt-4 md:px-6 print:hidden">
      <div className="rounded-2xl border border-slate-200 bg-white p-2 shadow-sm">
        <p className="px-2 pb-2 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-500">Project trackers</p>
        <div className="flex gap-1.5 overflow-x-auto pb-1">
          {NB_TABS.map((t) => {
            const on = t.view === current;
            return (
              <button
                key={t.view}
                type="button"
                aria-current={on ? 'page' : undefined}
                onClick={() => {
                  if (!on) onGo(t.view);
                }}
                className={`shrink-0 rounded-xl border px-3.5 py-2 text-xs font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 focus-visible:ring-offset-2 ${on ? 'border-[#102b46] bg-[#102b46] text-white shadow-sm' : 'border-transparent bg-slate-50 text-slate-600 hover:border-slate-200 hover:bg-slate-100'}`}
              >
                {t.label}
              </button>
            );
          })}
        </div>
      </div>
    </nav>
  );
}
