'use client';

import React from 'react';
import { Button } from '../Controls';
import type { ActionItem } from '../../lib/newbuildingActions';
import type { NbView } from '../../lib/newbuildingRoute';

const TONE: Record<ActionItem['level'], string> = {
  high: 'border-red-300 bg-red-50 text-red-900',
  med: 'border-amber-300 bg-amber-50 text-amber-900',
};

/** Satu daftar ringkas "apa yang harus diurus" di atas Tahapan. Tidak tampil bila tidak ada yang perlu diurus. */
export default function ActionList({ items, onGo }: { items: ActionItem[]; onGo: (v: NbView) => void }) {
  if (items.length === 0) return null;
  return (
    <section aria-label="Perlu tindakan" className="mt-4 rounded-xl border border-slate-200 bg-white p-3 print:hidden">
      <p className="text-xs font-bold uppercase tracking-wide text-slate-500">Perlu tindakan ({items.length})</p>
      <ul className="mt-2 space-y-2">
        {items.map((a) => (
          <li key={a.id} className={`flex items-center justify-between gap-3 rounded-lg border p-2 text-xs ${TONE[a.level]}`}>
            <span className="min-w-0 font-semibold">{a.text}</span>
            <Button size="sm" variant="warn" className="shrink-0" onClick={() => onGo(a.view)}>
              Buka
            </Button>
          </li>
        ))}
      </ul>
    </section>
  );
}
