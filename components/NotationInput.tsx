'use client';

import React, { useRef } from 'react';
import Sym from './rumus/NotasiSymbol';
import { insertSymbol } from '../lib/notationFlags';

/** Simbol sertifikat yang tidak ada di keyboard; tulisan lain (A100, P, A-SM, ESP, …) diketik biasa. */
const SYMBOLS: [string, string][] = [
  ['✠', 'Salib Malta'],
  ['✠_', 'Salib Malta bergaris bawah'],
  ['⊗', 'Lingkaran silang'],
  ['□', 'Kotak (subdivision dan stabilitas bocor)'],
  ['(I)', 'Jangkar I'],
  ['(II)', 'Jangkar II'],
];

/** Kotak notasi kelas dengan tombol simbol. Jangan dibungkus <label>: klik label akan menekan tombol pertama. */
export default function NotationInput({ label, value, onChange, className }: { label: string; value: string; onChange: (v: string) => void; className: string }) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const insert = (sym: string) => {
    const el = ref.current;
    const r = insertSymbol(value, sym, el?.selectionStart ?? value.length, el?.selectionEnd ?? value.length);
    onChange(r.text);
    requestAnimationFrame(() => {
      el?.focus();
      el?.setSelectionRange(r.cursor, r.cursor);
    });
  };
  return (
    <div>
      <span className="mb-1 block text-xs font-semibold text-slate-600">{label}</span>
      <div className="mb-1 flex flex-wrap gap-1.5">
        {SYMBOLS.map(([v, name]) => (
          <button key={v} type="button" title={name} aria-label={`Sisipkan ${name}`} onClick={() => insert(v)} className="flex h-9 min-w-[2.5rem] items-center justify-center rounded-lg border border-slate-300 bg-white px-2 text-base text-slate-800 hover:border-teal-500 hover:bg-teal-50">
            <Sym v={v} />
          </button>
        ))}
      </div>
      <textarea ref={ref} aria-label={label} className={`${className} font-mono`} rows={2} value={value} onChange={(e) => onChange(e.target.value)} placeholder={'✠ A100 (II) P Barge\n✠ A-SM'} />
    </div>
  );
}
