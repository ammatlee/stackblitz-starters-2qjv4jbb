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
  { view: 'battery', label: 'Baterai' },
  { view: 'docs', label: 'Dokumen' },
  { view: 'material', label: 'Material' },
];

/** Pindah antar pelacak satu proyek tanpa kembali ke Tahapan dulu. */
export default function NbTabs({ current, onGo }: { current: NbView; onGo: (v: NbView) => void }) {
  return (
    <nav aria-label="Pelacak proyek" className="mx-auto max-w-3xl px-3 pt-3 sm:px-4 md:max-w-5xl print:hidden">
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
              className={`shrink-0 rounded-full border px-3 py-1.5 text-xs font-semibold ${on ? 'border-teal-700 bg-teal-700 text-white' : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'}`}
            >
              {t.label}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
