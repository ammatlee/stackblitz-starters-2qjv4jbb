import React from 'react';
import { isNdtTestName } from '../../../lib/testDetails';
import type { TestDetail } from '../../../lib/testDetails';

const FIELDS: [keyof TestDetail, React.ReactNode][] = [
  ['method', <>Metode (<i>method</i>)</>],
  ['standard', <>Dasar (<i>standard</i>)</>],
  ['extent', <>Lingkup (<i>extent</i>)</>],
  ['acceptance', <>Batas terima (<i>acceptance criteria</i>)</>],
  ['by', <>Pelaksana (<i>by</i>)</>],
];

/** Rincian satu baris uji: metode, dasar, lingkup, batas terima, pelaksana; yang belum tersedia ditandai jelas. */
export default function TestDetailView({ name, detail }: { name: string; detail?: TestDetail }) {
  if (!detail) {
    return isNdtTestName(name) ? (
      <p className="mt-2 rounded border border-amber-200 bg-amber-50 px-2 py-1 text-[11px] text-amber-800">Metode, lingkup, dan batas terima NDT untuk baris ini belum dirinci.</p>
    ) : null;
  }
  const rows = FIELDS.filter(([k]) => detail[k]);
  return (
    <div className="mt-2 border-t border-slate-200 pt-1.5">
      {rows.length > 0 && (
        <dl className="grid grid-cols-[5.5rem_minmax(0,1fr)] gap-x-2 gap-y-0.5 text-[11px] leading-snug">
          {rows.map(([k, label]) => (
            <React.Fragment key={k}>
              <dt className="font-semibold text-slate-600">{label}</dt>
              <dd className="text-slate-800">{detail[k]}</dd>
            </React.Fragment>
          ))}
        </dl>
      )}
      {detail.missing && <p className="mt-1.5 rounded border border-amber-200 bg-amber-50 px-2 py-1 text-[11px] text-amber-800"><b>Belum tersedia:</b> {detail.missing}</p>}
      {detail.checklist && <p className="mt-1 text-[11px] text-teal-700">Di tab Checklist: baris “{detail.checklist}”.</p>}
    </div>
  );
}
