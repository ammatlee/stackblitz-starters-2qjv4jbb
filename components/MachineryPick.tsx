'use client';

import React, { useState } from 'react';
import { Chip } from './Controls';
import { inputCls } from './classValidity/ui';
import { machineryFromNotation } from '../lib/vesselTypes';

/** Permesinan kapal tanpa penggerak: dipilih langsung, atau terbaca dari notasi kelas yang ditempel. */
export default function MachineryPick({ value, onPick, noPaste }: { value: boolean; onPick: (v: boolean) => void; noPaste?: boolean }) {
  const [text, setText] = useState('');
  const change = (s: string) => {
    setText(s);
    const v = machineryFromNotation(s);
    if (v !== null && v !== value) onPick(v);
  };
  return (
    <div>
      <p className="mb-1 text-xs font-semibold text-slate-600">Permesinan di kapal (notasi A-SM)</p>
      <div className="flex flex-wrap gap-2">
        <Chip selected={value} onClick={() => onPick(true)}>A-SM (ada permesinan)</Chip>
        <Chip selected={!value} onClick={() => onPick(false)}>Tanpa A-SM</Chip>
      </div>
      {!noPaste && <label className="mt-2 block sm:w-1/2">
        <span className="mb-1 block text-xs text-slate-500">Atau tempel notasi kelas dari sertifikat (opsional)</span>
        <input className={inputCls} value={text} onChange={(e) => change(e.target.value)} placeholder="✠ A100 (I) P Barge / ✠ A-SM" />
      </label>}
    </div>
  );
}
