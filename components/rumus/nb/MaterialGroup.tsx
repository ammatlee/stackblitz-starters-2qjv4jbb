'use client';

import React, { useState } from 'react';
import { Chip, Notice } from '../../Controls';
import { Badge, dateIn } from '../../classValidity/ui';
import MaterialRequirements from '../MaterialRequirements';
import MaterialProcedures from './MaterialProcedures';
import { num } from '../../../lib/classValidity/dateUtils';
import { suggestRegime } from '../../../lib/newbuildingCriteria';
import { materialTipe, itemsRequired, circularApplies, MATERIAL_ITEMS, TIPE_LEGEND, WELDING, CIRCULAR_185_START } from '../../../lib/materialRules';
import { Block, NumField, Out } from '../parts';

/* ------------------------------------------------------------------ Tipe material (Circular 22-SV-185) */
export default function MaterialGroup() {
  const [l20, setL20] = useState(false);
  const [propelled, setPropelled] = useState(true);
  const [intl, setIntl] = useState(false);
  const [gt, setGt] = useState('');
  const [date, setDate] = useState('');
  const gtN = num(gt);
  const tipe = materialTipe({ notasiL20: l20, propelled, international: intl, gt: gtN });
  const regime = suggestRegime({ propelled, international: intl, gt: gtN });
  const apps = date ? circularApplies(date) : null;
  const weld = (a: string | null) => a ?? 'tidak disyaratkan';
  return (
    <Block title={<>Tipe material (<i>material type</i>) dan rezim uji</>} formula="Circular 22-SV-185: L(20) → D · tanpa penggerak → C · selain itu menurut pelayaran internasional dan GT (batas 500)">
      <div className="flex flex-wrap gap-2">
        <Chip selected={l20} onClick={() => setL20(!l20)}>Notasi dibatasi L(20)</Chip>
        <Chip selected={propelled} onClick={() => setPropelled(!propelled)}>Berpenggerak (<i>self-propelled</i>)</Chip>
        <Chip selected={intl} onClick={() => setIntl(!intl)}>Pelayaran internasional (<i>international voyage</i>)</Chip>
      </div>
      <div className="mt-2 grid grid-cols-2 gap-2">
        <NumField label="Gross tonnage" unit="GT" value={gt} onChange={setGt} />
        <label className="block">
          <span className="mb-1 block text-xs font-semibold text-slate-600">Tanggal permohonan klas diterima (<i>request for class</i>)</span>
          {dateIn(date, setDate)}
        </label>
      </div>
      <div className="mt-3 grid gap-2 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
          <p className="text-[11px] font-semibold text-slate-500">Tipe material</p>
          <p className="text-2xl font-extrabold text-slate-900">{tipe ?? '—'}</p>
        </div>
        <Out label="Jumlah item material yang disyaratkan" value={tipe ? `${itemsRequired(tipe).length} / ${MATERIAL_ITEMS.length}` : '—'} />
        <Out label="Saran rezim S14" value={regime.regime === 'A' ? 'Part A/B' : regime.regime === 'C' ? 'Part C' : '—'} />
      </div>
      {tipe === null && <Notice tone="info" size="xs" className="mt-2">Isi GT untuk menentukan tipe material.</Notice>}
      {tipe && (
        <>
          <p className="mt-2 text-xs text-slate-700">{TIPE_LEGEND[tipe]}</p>
          <p className="mt-2 text-xs text-slate-600">Bengkel las (<i>welding shop</i>): <b>{weld(WELDING.weldingShop[tipe])}</b> · WPS: <b>{weld(WELDING.wps[tipe])}</b> · Juru las (<i>welder</i>): <b>{weld(WELDING.welder[tipe])}</b></p>
          <p className="mt-1 text-[11px] text-slate-500">Rincian persyaratan WPS dan sertifikat juru las ada di tab Welding.</p>
        </>
      )}
      <p className="mt-2 text-xs text-slate-600">{regime.reason}</p>
      {apps !== null && (
        <div className="mt-2 flex items-center gap-2 text-xs text-slate-700">
          <Badge v={apps ? 'COMPLIANT' : 'SUSPENDED'} />
          {apps ? 'Circular berlaku untuk permohonan ini.' : `Circular tidak berlaku: permohonan sebelum ${CIRCULAR_185_START.split('-').reverse().join('.')}.`}
        </div>
      )}
      {tipe && <MaterialRequirements tipe={tipe} />}
      <MaterialProcedures refDate={date} />
    </Block>
  );
}
