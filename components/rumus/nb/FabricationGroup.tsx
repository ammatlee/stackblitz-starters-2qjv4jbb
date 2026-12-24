'use client';

import React, { useState } from 'react';
import { Chip } from '../../Controls';
import CriteriaFold from '../../newbuilding/CriteriaFold';
import { num } from '../../../lib/classValidity/dateUtils';
import { PART_A_MIN_HEAD, governingHead, governingHeadA, partCMinHead, CRITERIA } from '../../../lib/newbuildingCriteria';
import type { Regime } from '../../../lib/newbuildingCriteria';
import { Block, NumField, Out, Note, Panel, nf } from '../parts';
import SubChips from './SubChips';
import FitUpCards from './FitUpCards';
import VisualCards from './VisualCards';
import RemedialCards from './RemedialCards';
import DeformCards from './DeformCards';
import { DimensionalCards, KeelCards, LevellingCards } from './ShapeCards';

/* ------------------------------------------------------------------ Tinggi uji struktural (S14) */
function StructPanel() {
  const [regime, setRegime] = useState<Regime>('C');
  const [d, setD] = useState('');
  const [ov, setOv] = useState('');
  const depth = num(d);
  const overflow = num(ov);
  const g = regime === 'A' ? governingHeadA(overflow) : depth === null ? null : governingHead(depth, overflow);
  const raw = depth === null ? null : 0.3 * depth + 0.76;
  return (
    <Block title={<>Tinggi uji struktural (<i>structural test head</i>) — IACS UR S14</>} formula="Part C: 0,3D + 0,76 m, maks. 2,4 m · Part A/B: 2,4 m · dipakai yang terbesar terhadap top of overflow">
      <div className="flex flex-wrap gap-2">
        <Chip selected={regime === 'A'} onClick={() => setRegime('A')}>Part A/B (SOLAS)</Chip>
        <Chip selected={regime === 'C'} onClick={() => setRegime('C')}>Part C (non-SOLAS)</Chip>
      </div>
      <div className="mt-2 grid grid-cols-2 gap-2">
        {regime === 'C' && <NumField label={<>Tinggi geladak kapal (<i>depth</i>) D</>} unit="m" value={d} onChange={setD} />}
        <NumField label="Tinggi top of overflow di atas top of tank" unit="m" value={ov} onChange={setOv} hint="Opsional." />
      </div>
      <div className="mt-3 grid gap-2 sm:grid-cols-3">
        {regime === 'C' && <Out label="0,3D + 0,76" value={nf(raw)} unit="m" />}
        {regime === 'C' && <Out label="Minimum Part C" value={depth === null ? '—' : nf(partCMinHead(depth))} unit="m" />}
        {regime === 'A' && <Out label="Minimum Part A/B" value={nf(PART_A_MIN_HEAD)} unit="m" />}
        <Out label="Tinggi uji yang menentukan" value={g ? nf(g.head) : '—'} unit="m" tone={g ? 'ok' : 'idle'} />
      </div>
      {g && <p className="mt-2 text-xs text-slate-600">Ditentukan oleh {g.by === 'overflow' ? 'top of overflow' : regime === 'A' ? 'minimum Part A/B' : 'minimum Part C'}.{raw !== null && regime === 'C' && raw > 2.4 ? ' Nilai 0,3D + 0,76 dibatasi 2,4 m.' : ''}</p>}
      <Note>Tinggi diukur di atas top of tank. Syarat lain di Tabel 1 S14 (geladak sekat, <i>bulkhead deck</i>, dan tekanan uap desain) belum dihitung. Rezim mengikuti dokumen Kelas/bendera (<i>Flag</i>) dan ITP.</Note>
    </Block>
  );
}

/* ------------------------------------------------------------------ Acuan per item (tabel, tanpa isian) */
// Kalkulator tinggi uji ada di StructPanel, jadi tidak diulang di tabel acuan.
function RefBlock({ k, title }: { k: string; title: React.ReactNode }) {
  const set = CRITERIA[k];
  if (!set) return null;
  return (
    <Block title={title}>
      <CriteriaFold bare set={{ ...set, calc: undefined }} />
    </Block>
  );
}

type Sub = 'dimensional' | 'fitup' | 'visual' | 'deform' | 'remedial' | 'keel' | 'levelling' | 'leak' | 'struct';
const SUBS: { key: Sub; label: string }[] = [
  { key: 'fitup', label: 'Fit-up' },
  { key: 'visual', label: 'Visual las' },
  { key: 'deform', label: 'Deformasi & fairness' },
  { key: 'remedial', label: 'Perbaikan (remedial)' },
  { key: 'leak', label: 'Leak test' },
  { key: 'struct', label: 'Structural test' },
  { key: 'keel', label: 'Keel deflection' },
  { key: 'levelling', label: 'Levelling' },
  { key: 'dimensional', label: 'Dimensional' },
];

export default function FabricationGroup() {
  const [sub, setSub] = useState<Sub>('fitup');
  return (
    <div className="space-y-3">
      <SubChips items={SUBS} value={sub} onChange={setSub} />
      <Panel show={sub === 'fitup'}>
        <FitUpCards />
        <RefBlock k="fabrication.fitup" title="Fit-up (Rec. 47)" />
      </Panel>
      <Panel show={sub === 'visual'}>
        <VisualCards />
        <RefBlock k="fabrication.visual" title={<>Acuan visual, deformasi, dan kelurusan (<i>fairness</i>) — Rec. 47</>} />
      </Panel>
      <Panel show={sub === 'deform'}>
        <DeformCards />
      </Panel>
      <Panel show={sub === 'remedial'}>
        <RemedialCards />
      </Panel>
      <Panel show={sub === 'leak'}>
        <RefBlock k="fabrication.leaktest" title={<>Uji kebocoran (<i>leak test</i>) — S14</>} />
      </Panel>
      <Panel show={sub === 'struct'}>
        <StructPanel />
        <RefBlock k="fabrication.structtest" title={<>Acuan uji struktural (<i>structural test</i>) — S14</>} />
      </Panel>
      <Panel show={sub === 'keel'}>
        <KeelCards />
        <RefBlock k="fabrication.keeldeflection" title="Keel deflection (Rec. 47)" />
      </Panel>
      <Panel show={sub === 'levelling'}>
        <LevellingCards />
        <RefBlock k="fabrication.levelling" title="Levelling (Rec. 47)" />
      </Panel>
      <Panel show={sub === 'dimensional'}>
        <DimensionalCards />
        <RefBlock k="fabrication.dimensional" title="Dimensional (Rec. 47)" />
      </Panel>
    </div>
  );
}
