'use client';

import React, { useEffect, useState } from 'react';

/** Kelas bersama untuk kolom isian di layar Bangunan Baru. */
export const INPUT = 'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm';
const INPUT_UNSAVED = 'w-full rounded-lg border border-amber-500 bg-amber-50 px-3 py-2 text-sm';

/** Kolom isian yang menyimpan saat kehilangan fokus, dan hanya bila isinya berubah. */
export function BlurInput({
  value,
  placeholder,
  disabled,
  onSave,
  inputMode,
  list,
}: {
  value: string;
  placeholder: string;
  disabled: boolean;
  onSave: (v: string) => void;
  inputMode?: 'decimal' | 'numeric';
  /** id <datalist> untuk usulan isian. */
  list?: string;
}) {
  const [t, setT] = useState(value);
  const [focus, setFocus] = useState(false);
  useEffect(() => {
    setT(value);
  }, [value]);
  // sudah diketik tetapi belum tersimpan (mis. sinyal putus): tandai supaya tidak dikira sudah masuk
  const unsaved = !focus && !disabled && t.trim() !== value.trim();
  return (
    <>
      <input
        className={unsaved ? INPUT_UNSAVED : INPUT}
        placeholder={placeholder}
        inputMode={inputMode}
        list={list}
        value={t}
        disabled={disabled}
        onChange={(e) => setT(e.target.value)}
        onFocus={() => setFocus(true)}
        onBlur={() => {
          setFocus(false);
          if (t.trim() !== value.trim()) onSave(t.trim());
        }}
      />
      {unsaved && (
        <span role="status" className="mt-1 block text-[11px] font-semibold text-amber-800">
          Belum tersimpan. Periksa sinyal, lalu ketuk kolom ini dan ketuk di luar untuk mencoba lagi.
        </span>
      )}
    </>
  );
}
