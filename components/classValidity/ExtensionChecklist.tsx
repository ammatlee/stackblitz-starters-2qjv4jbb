'use client';

/** Checklist syarat extension Renewal maks. 3 bulan (BKI Rules Pt.1 Vol.I Sec. 3.B.1.3.1, butir 2 & 3).
 *  Alat bantu saja: centang tidak disimpan dan tidak mengubah status. */
import { useState } from 'react';

const SETS = {
  exceptional: {
    label: 'Exceptional circumstances (butir 2)',
    items: [
      'Kapal dihadiri surveyor dan surveyor merekomendasikan extension',
      'Annual Survey sudah dilaksanakan',
      'Recommendation sudah diperiksa ulang',
      'Renewal Survey sudah dikerjakan sejauh yang praktis dilakukan',
      'Bila docking jatuh tempo sebelum extension berakhir: underwater examination oleh approved diving company (dapat ditiadakan jika docking masih ≤ 36 bulan dan tanpa recommendation bawah air)',
    ],
  },
  atSea: {
    label: 'Sertifikat habis saat di laut (butir 3)',
    items: [
      'Persetujuan extension terdokumentasi sebelum expiry',
      'Kehadiran surveyor di pelabuhan pertama sudah diatur',
      'BKI menerima justifikasi teknisnya',
      'Extension hanya sampai tiba di pelabuhan pertama setelah expiry',
    ],
  },
} as const;

export default function ExtensionChecklist() {
  const [mode, setMode] = useState<keyof typeof SETS>('exceptional');
  const [done, setDone] = useState<Record<string, boolean>>({});
  const items = SETS[mode].items;
  const n = items.filter((t) => done[t]).length;

  return (
    <details className="rounded-2xl border border-slate-200 bg-white p-4 text-sm text-slate-800">
      <summary className="cursor-pointer font-semibold">
        Checklist extension SS (maks. 3 bulan) · {n}/{items.length}
      </summary>
      <div className="mt-3 flex flex-wrap gap-3">
        {(Object.keys(SETS) as (keyof typeof SETS)[]).map((k) => (
          <label key={k} className="flex items-center gap-1">
            <input type="radio" checked={mode === k} onChange={() => setMode(k)} /> {SETS[k].label}
          </label>
        ))}
      </div>
      <ul className="mt-3 space-y-2">
        {items.map((t) => (
          <li key={t}>
            <label className="flex items-start gap-2 leading-relaxed">
              <input type="checkbox" className="mt-1" checked={!!done[t]} onChange={(e) => setDone({ ...done, [t]: e.target.checked })} />
              {t}
            </label>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-xs text-slate-600">
        Total extension tidak boleh lebih dari 3 bulan dari due date awal. Untuk butir 2, periode kelas berikutnya dihitung dari expiry sebelum extension.
      </p>
    </details>
  );
}
