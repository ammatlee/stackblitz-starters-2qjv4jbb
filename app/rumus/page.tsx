'use client';

import React, { useState } from 'react';
import SurveyRumus from '../../components/rumus/SurveyRumus';
import ScopeRumus from '../../components/rumus/ScopeRumus';
import NewbuildingRumus from '../../components/rumus/NewbuildingRumus';
import NotasiRumus from '../../components/rumus/NotasiRumus';
import MemoRumus from '../../components/rumus/MemoRumus';
import { Tabs } from '../../components/rumus/parts';
import { Button } from '../../components/Controls';

type Top = 'survey' | 'scope' | 'nb' | 'notasi' | 'memo';

/** Kalkulator rumus mandiri: tanpa data kapal, tanpa agenda, tidak ada yang disimpan. */
export default function RumusPage() {
  const [top, setTop] = useState<Top>('survey');
  const [reset, setReset] = useState(0);
  const sections = [
    { key: 'survey' as Top, label: 'Survey', description: 'Perhitungan dan pemeriksaan terkait pekerjaan survey.' },
    { key: 'scope' as Top, label: 'Scope', description: 'Bantuan perhitungan untuk penentuan lingkup survey.' },
    { key: 'nb' as Top, label: 'Bangunan Baru', description: 'Perhitungan pendukung proses pembangunan kapal baru.' },
    { key: 'notasi' as Top, label: 'Notasi', description: 'Referensi dan perhitungan terkait notasi klasifikasi.' },
    { key: 'memo' as Top, label: 'Memo', description: 'Memorandum cepat untuk owner / OS, tanpa agenda.' },
  ];
  const current = sections.find((item) => item.key === top)!;
  return (
    <main className="rdk-page rdk-tools-page rdk-rumus-page">
      <header className="rdk-tools-hero">
        <div className="rdk-tools-hero-copy">
          <p className="rdk-eyebrow">Technical Resources / Calculation Tools</p>
          <h1 className="rdk-page-title">Technical Calculators</h1>
          <p className="rdk-page-subtitle">Kumpulan alat bantu perhitungan untuk mendukung pekerjaan survey dan klasifikasi kapal.</p>
          <div className="rdk-tools-notice"><span aria-hidden>ⓘ</span><span>Perhitungan dilakukan langsung di perangkat. Isian tidak disimpan (kecuali data kapal yang Anda simpan dari Memo) dan hasil tetap perlu diverifikasi terhadap rules serta prosedur yang berlaku.</span></div>
        </div>
        <div className="rdk-tools-hero-action"><Button size="sm" onClick={() => setReset((n) => n + 1)}>Kosongkan semua</Button></div>
      </header>

      <section className="rdk-tools-workspace" aria-label="Kalkulator teknis">
        <div className="rdk-tools-nav">
          <div className="rdk-tools-nav-heading"><span className="rdk-section-label">Calculation categories</span><span className="rdk-tools-count">05</span></div>
          <Tabs level={1} items={sections.map(({ key, label }) => ({ key, label }))} value={top} onChange={setTop} />
          <p className="rdk-tools-current"><strong>{current.label}</strong><span>{current.description}</span></p>
        </div>
        <div key={reset} className="rdk-tools-content">
          <div className="rdk-tools-content-head"><div><p className="rdk-eyebrow">Selected workspace</p><h2>{current.label}</h2></div><span className="rdk-tools-local">Local calculation</span></div>
          <div hidden={top !== 'survey'}><SurveyRumus /></div>
          <div hidden={top !== 'scope'}><ScopeRumus /></div>
          <div hidden={top !== 'nb'}><NewbuildingRumus /></div>
          <div hidden={top !== 'notasi'}><NotasiRumus /></div>
          <div hidden={top !== 'memo'}><MemoRumus /></div>
        </div>
      </section>
    </main>
  );
}
