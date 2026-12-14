'use client';

import { useState } from 'react';
import type { StatusCalc } from '../../lib/classValidity/statusCalc';
import { endorsements, outOfClass } from '../../lib/classValidity/reinstatement';

export default function ReinstatementCard({ A }: { A: StatusCalc }) {
  const [copied, setCopied] = useState('');
  const periods = outOfClass(A);
  const list = endorsements(A);
  const noVisa = periods.length > 0;
  if (!periods.length && !list.length) return null;

  const copy = async (title: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(title);
    } catch {
      setCopied('');
    }
  };

  return (
    <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 text-sm text-slate-800">
      {periods.length > 0 && (
        <div>
          <p className="font-semibold">Periode kelas tidak dipertahankan</p>
          {periods.map((p) => (
            <p key={p.scope} className="mt-1 leading-relaxed"><b>{p.scope}.</b> {p.text}</p>
          ))}
        </div>
      )}
      {noVisa && <p className="text-xs text-slate-600">Circular 12-SV-034 tidak memuat kalimat visa untuk reinstatement atau penerimaan kelas kembali.</p>}
      {list.length > 0 && (
        <details>
          <summary className="cursor-pointer font-semibold">Contoh penulisan visa (Circular 12-SV-034)</summary>
          {list.map((e) => (
            <div key={e.title} className="mt-2 rounded-xl bg-slate-50 p-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold text-slate-500">{e.title}</p>
                <button type="button" className="text-xs font-semibold text-teal-700 underline" onClick={() => copy(e.title, e.text)}>
                  {copied === e.title ? 'Tersalin' : 'Salin'}
                </button>
              </div>
              <p className="mt-1 whitespace-pre-line">{e.text}</p>
            </div>
          ))}
        </details>
      )}
    </div>
  );
}
