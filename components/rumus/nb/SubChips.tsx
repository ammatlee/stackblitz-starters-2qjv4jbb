'use client';

import React from 'react';
import { Chip } from '../../Controls';

/** Deretan chip level 3 di dalam satu grup. Bisa digeser ke samping di layar sempit. */
export default function SubChips<T extends string>({ items, value, onChange }: { items: { key: T; label: string }[]; value: T; onChange: (k: T) => void }) {
  return (
    <div role="group" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
      {items.map((t) => (
        <Chip key={t.key} selected={value === t.key} tone="dark" onClick={() => onChange(t.key)} className="shrink-0 whitespace-nowrap">
          {t.label}
        </Chip>
      ))}
    </div>
  );
}
