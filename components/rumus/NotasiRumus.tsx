'use client';

import React, { useState } from 'react';
import { NOTATIONS, detectNotations, notationWarnings } from '../../lib/classNotations';
import { GLOSSARY } from '../../lib/notationGlossary';
import { Chip } from '../Controls';

export default function NotasiRumus() {
  const [text, setText] = useState('');
  const [picked, setPicked] = useState<string[]>([]);
  const [query, setQuery] = useState('');
  const q = query.trim().toLowerCase();
  const found = detectNotations(text);
  const active = NOTATIONS.filter((n) => found.includes(n.key) || picked.includes(n.key));
  const toggle = (k: string) => setPicked((p) => (p.includes(k) ? p.filter((x) => x !== k) : [...p, k]));

  return (
    <div className="space-y-3">
      <label className="block text-sm font-semibold text-slate-900">
        Tempel notasi dari sertifikat kelas
        <textarea value={text} onChange={(e) => setText(e.target.value)} rows={2} className="mt-1 w-full rounded-lg border border-slate-300 p-2 font-normal" placeholder="mis. A100 ESP IW OT" />
      </label>
      <div className="flex flex-wrap gap-2">
        {NOTATIONS.map((n) => (
          <Chip key={n.key} selected={active.includes(n)} onClick={() => toggle(n.key)}>{n.label}</Chip>
        ))}
      </div>
      {notationWarnings(active.map((n) => n.key)).map((w) => (
        <p key={w} className="rounded-lg bg-amber-100 p-3 text-sm text-amber-900">{w}</p>
      ))}
      {active.map((n) => (
        <section key={n.key} className="rounded-xl border border-slate-200 bg-white p-4">
          <h2 className="font-bold text-slate-900">{n.label}</h2>
          <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-slate-700">
            {n.points.map((p) => <li key={p}>{p}</li>)}
          </ul>
          <p className="mt-2 text-xs text-slate-500">BKI Pt.1 Vol.I (Juli 2026), {n.ref}</p>
        </section>
      ))}
      <h2 className="pt-2 font-bold text-slate-900">Kamus notasi</h2>
      <input value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Cari notasi" placeholder="Cari kode atau arti" className="w-full rounded-lg border border-slate-300 p-2 text-sm" />
      <p className="rounded-lg bg-amber-100 p-3 text-xs text-amber-900">Dirangkum dari BKI Vol.I Sec.2 edisi lama. Cocokkan dengan Pt.0 Vol.B terbaru.</p>
      {GLOSSARY.map((g) => {
        const terms = g.terms.filter(([c, m]) => `${c} ${m}`.toLowerCase().includes(q));
        if (!terms.length) return null;
        return (
          <section key={g.group} className="rounded-xl border border-slate-200 bg-white p-4">
            <h3 className="text-sm font-bold text-slate-900">{g.group}</h3>
            <dl className="mt-1 space-y-2 text-sm text-slate-700">
              {terms.map(([c, m]) => (
                <div key={c}><dt className="font-semibold">{c}</dt><dd>{m}</dd></div>
              ))}
            </dl>
          </section>
        );
      })}
      <p className="text-xs text-slate-500">Ringkasan untuk pengingat, bukan pengganti Rules. Notasi lain tidak dikenali di sini.</p>
    </div>
  );
}
