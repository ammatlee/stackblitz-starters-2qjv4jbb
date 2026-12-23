'use client';

import React, { useState } from 'react';
import SurveyRumus from '../../components/rumus/SurveyRumus';
import ScopeRumus from '../../components/rumus/ScopeRumus';
import NewbuildingRumus from '../../components/rumus/NewbuildingRumus';
import NotasiRumus from '../../components/rumus/NotasiRumus';
import { Tabs } from '../../components/rumus/parts';
import { Button } from '../../components/Controls';

type Top = 'survey' | 'scope' | 'nb' | 'notasi';

/** Kalkulator rumus mandiri: tanpa data kapal, tanpa agenda, tidak ada yang disimpan. */
export default function RumusPage() {
  const [top, setTop] = useState<Top>('survey');
  const [reset, setReset] = useState(0);
  return (
    <main className="mx-auto max-w-3xl px-4 py-6">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-teal-700">Class &amp; Technical</p>
          <h1 className="mt-1 text-2xl font-extrabold text-slate-900">Rumus</h1>
          <p className="mt-1 text-sm text-slate-600">Hitung langsung tanpa memilih kapal atau agenda. Isian hanya di layar, tidak disimpan.</p>
        </div>
        <Button size="sm" onClick={() => setReset((n) => n + 1)}>Kosongkan semua</Button>
      </div>
      <div className="mt-4">
        <Tabs
          level={1}
          items={[
            { key: 'survey' as Top, label: 'Survey' },
            { key: 'scope' as Top, label: 'Scope' },
            { key: 'nb' as Top, label: 'Bangunan Baru' },
            { key: 'notasi' as Top, label: 'Notasi' },
          ]}
          value={top}
          onChange={setTop}
        />
      </div>
      <div key={reset} className="mt-3">
        <div hidden={top !== 'survey'}><SurveyRumus /></div>
        <div hidden={top !== 'scope'}><ScopeRumus /></div>
        <div hidden={top !== 'nb'}><NewbuildingRumus /></div>
        <div hidden={top !== 'notasi'}><NotasiRumus /></div>
      </div>
    </main>
  );
}
