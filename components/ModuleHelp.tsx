'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { PANDUAN } from '../lib/panduan';
import { useAuth } from './AuthProvider';

export default function ModuleHelp() {
  const { user, approved } = useAuth();
  const path = usePathname();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [path]);
  const m = PANDUAN.find((p) => (p.href === '/' ? path === '/' : path.startsWith(p.href)));

  if (!user || !approved || !m) return null;

  return (
    <div className="fixed bottom-36 right-4 z-30 flex flex-col items-end print:hidden">
      {open && (
        <div className="mb-2 max-h-[55vh] w-[min(20rem,calc(100vw-2rem))] overflow-y-auto rounded-2xl border border-slate-200 bg-white p-4 text-sm text-slate-900 shadow-xl">
          <p className="font-bold">{m.judul}</p>
          <p className="mt-1">{m.fungsi}</p>
          <ol className="mt-2 list-decimal pl-5">
            {m.langkah.map((l) => <li key={l}>{l}</li>)}
          </ol>
          <Link href="/panduan" className="mt-3 block text-teal-700 underline">Lihat semua panduan</Link>
        </div>
      )}
      <button type="button" aria-expanded={open} aria-label="Bantuan modul ini" title="Bantuan modul ini" onClick={() => setOpen(!open)} className="h-12 w-12 rounded-full border border-teal-700 bg-white text-lg font-bold text-teal-700 shadow-lg">
        {open ? '×' : '?'}
      </button>
    </div>
  );
}
