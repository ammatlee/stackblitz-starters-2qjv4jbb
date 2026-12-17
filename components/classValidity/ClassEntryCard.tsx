'use client';

/** Penerimaan kelas kapal sudah jadi (Rules Sec. 2.D, ITS Sec. 2.D). Alat bantu; tidak mengubah status. */
import { useState } from 'react';
import { classEntry, ENTRY_DOCS, ENTRY_ITS, type EntryCase } from '../../lib/classValidity/classEntry';

const CASES: [EntryCase, string][] = [
  ['qscs', 'Pindah dari society QSCS (kapal dalam dinas)'],
  ['delivery', 'Pindah saat serah terima kapal baru'],
  ['dual', 'Dual class'],
  ['double', 'Double class'],
];

export default function ClassEntryCard({ age, vType }: { age?: number | null; vType?: string }) {
  const [c, setC] = useState<EntryCase>('qscs');
  const [a, setA] = useState<string>(age != null ? String(age) : '');
  const [esp, setEsp] = useState(false);
  const n = Number(a);
  const ok = a !== '' && Number.isFinite(n) && n >= 0;
  const r = ok ? classEntry(c, { age: n, esp, gas: vType === 'Gas Carrier', tanker: vType === 'Oil Tanker' || vType === 'Chemical Tanker' }) : null;

  return (
    <details className="rounded-2xl border border-slate-200 bg-white p-4 text-sm text-slate-800">
      <summary className="cursor-pointer font-semibold">Penerimaan kelas kapal sudah jadi (Rules & ITS Sec. 2.D)</summary>
      <label className="mt-3 block font-semibold" htmlFor="entry-case">Kasus</label>
      <select id="entry-case" className="mt-1 w-full rounded-lg border border-slate-300 p-2" value={c} onChange={(e) => setC(e.target.value as EntryCase)}>
        {CASES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
      </select>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-2" htmlFor="entry-age">Umur (tahun, dari serah terima)
          <input id="entry-age" inputMode="decimal" className="w-20 rounded-lg border border-slate-300 p-1" value={a} onChange={(e) => setA(e.target.value)} />
        </label>
        <label className="flex items-center gap-2"><input type="checkbox" checked={esp} onChange={(e) => setEsp(e.target.checked)} /> Notasi ESP</label>
      </div>
      {r && (
        <div className="mt-3 space-y-2 leading-relaxed">
          <p className="font-semibold">Lingkup class entry survey (hull)</p>
          <ul className="list-disc space-y-1 pl-5">{r.hull.map((t) => <li key={t}>{t}</li>)}{r.notes.map((t) => <li key={t}>{t}</li>)}</ul>
          <p className="font-semibold">Interim Certificate</p>
          <p>{r.interim}</p>
        </div>
      )}
      <p className="mt-3 font-semibold">Dokumen yang diminta (2.1)</p>
      <ul className="list-disc space-y-1 pl-5">{ENTRY_DOCS.map((t) => <li key={t}>{t}</li>)}</ul>
      <p className="mt-3 font-semibold">Langkah menurut ITS</p>
      <ul className="list-disc space-y-1 pl-5">{ENTRY_ITS.map((t) => <li key={t}>{t}</li>)}</ul>
      <p className="mt-3 text-xs text-slate-600">Kapal dari society non-QSCS atau belum pernah berkelas dibedakan di ITS 1.2, tetapi lingkupnya belum dicocokkan di sini.</p>
    </details>
  );
}
