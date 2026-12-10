'use client';

import React, { useState } from 'react';
import { Tabs, Panel } from './parts';
import FabricationGroup from './nb/FabricationGroup';
import WeldingGroup from './nb/WeldingGroup';
import MaterialGroup from './nb/MaterialGroup';
import SeaTrialGroup from './nb/SeaTrialGroup';
import IncliningGroup from './nb/IncliningGroup';

/* Rumus Bangunan Baru: lima grup (level 2). Sub di dalam grup (level 3) ada di tiap komponen grup. */
type Group = 'fab' | 'weld' | 'material' | 'sea' | 'incl';
const GROUPS: { key: Group; label: string }[] = [
  { key: 'fab', label: 'Fabrication' },
  { key: 'weld', label: 'Welding' },
  { key: 'material', label: 'Material' },
  { key: 'sea', label: 'Sea Trial' },
  { key: 'incl', label: 'Inclining' },
];

export default function NewbuildingRumus() {
  const [group, setGroup] = useState<Group>('fab');
  return (
    <div>
      <div className="sticky top-0 z-10 -mx-4 bg-slate-100/95 px-4 py-2 backdrop-blur">
        <Tabs level={2} items={GROUPS} value={group} onChange={setGroup} />
      </div>
      <div className="mt-2">
        <Panel show={group === 'fab'}><FabricationGroup /></Panel>
        <Panel show={group === 'weld'}><WeldingGroup /></Panel>
        <Panel show={group === 'material'}><MaterialGroup /></Panel>
        <Panel show={group === 'sea'}><SeaTrialGroup /></Panel>
        <Panel show={group === 'incl'}><IncliningGroup /></Panel>
      </div>
    </div>
  );
}
