'use client';

import React, { useEffect, useRef, useState } from 'react';

type Props = {
  value: string;
  options: string[];
  onChange: (v: string) => void;
  className?: string;
  placeholder?: string;
  /** tombol tambahan di dasar daftar; menerima teks pencarian saat ditekan */
  extra?: { label: string; onSelect: (query: string) => void };
};

/** Pilihan dengan pencarian: ketuk untuk melihat semua (bisa digulir), ketik untuk menyaring. */
export default function SearchSelect({ value, options, onChange, className, placeholder = 'Ketik atau pilih…', extra }: Props) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const outside = (e: Event) => {
      if (box.current && !box.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', outside);
    document.addEventListener('touchstart', outside);
    return () => {
      document.removeEventListener('mousedown', outside);
      document.removeEventListener('touchstart', outside);
    };
  }, []);

  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const list = options.filter((o) => words.every((w) => o.toLowerCase().includes(w)));

  const show = () => {
    if (!open) setQuery('');
    setOpen(true);
  };
  const pick = (v: string) => {
    onChange(v);
    setOpen(false);
  };
  const item = 'block w-full px-3 py-2 text-left text-sm hover:bg-slate-50';

  return (
    <div ref={box} className="relative">
      <input
        className={className}
        role="combobox"
        aria-expanded={open}
        autoComplete="off"
        placeholder={open && value ? value : placeholder}
        value={open ? query : value}
        onFocus={show}
        onClick={show}
        onChange={(e) => {
          setQuery(e.target.value);
          setOpen(true);
        }}
        onKeyDown={(e) => {
          if (e.key === 'Escape' || e.key === 'Tab') setOpen(false);
          if (e.key === 'Enter') {
            e.preventDefault();
            if (open && words.length && list.length) pick(list[0]);
          }
        }}
      />
      {open && (
        <ul className="absolute z-30 mt-1 max-h-60 w-full overflow-auto rounded-xl border border-slate-200 bg-white shadow-lg">
          {list.map((o) => (
            <li key={o}>
              <button type="button" className={item + (o === value ? ' font-bold text-teal-700' : '')} onClick={() => pick(o)}>
                {o}
              </button>
            </li>
          ))}
          {list.length === 0 && <li className="px-3 py-2 text-xs text-slate-500">Tidak ada yang cocok.</li>}
          {extra && (
            <li className="border-t border-slate-100">
              <button type="button" className={item + ' font-semibold text-teal-700'} onClick={() => { extra.onSelect(query.trim()); setOpen(false); }}>
                {extra.label}
              </button>
            </li>
          )}
        </ul>
      )}
    </div>
  );
}
