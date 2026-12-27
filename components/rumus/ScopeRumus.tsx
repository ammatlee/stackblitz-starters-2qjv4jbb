'use client';

import React, { useMemo, useState } from 'react';
import ScopeModule from '../classValidity/ScopeModule';
import DryCargoCard from '../classValidity/DryCargoCard';
import ClassEntryCard from '../classValidity/ClassEntryCard';
import { Chip, Notice } from '../Controls';
import { quickScope, quickSel, QUICK_SURVEYS } from '../../lib/classValidity/quickScope';
import type { QuickKey } from '../../lib/classValidity/quickScope';
import { num } from '../../lib/classValidity/dateUtils';
import { VESSEL_TYPES, isNonPropelled } from '../../lib/vesselTypes';
import SearchSelect from '../SearchSelect';
import { inputCls } from '../classValidity/ui';
import { roman } from '../../lib/surveyStatus';
import type { ShaftSys } from '../../lib/classValidity/surveyRules';
import type { Conn, OpenCfg, PlanKey } from '../../lib/shaftRules';
import { Block, NumField } from './parts';

/**
 * Scope survei cepat: pilih jenis kapal, umur, dan survei, langsung muncul checklist scope.
 * Tanpa agenda, tanpa tanggal, tidak ada yang disimpan. Isinya memakai ScopeModule dan computeStatus yang sama
 * dengan halaman Class Validity (lewat quickScope), jadi aturannya tidak ada dua versi.
 */
export default function ScopeRumus() {
  const [vType, setVType] = useState('');
  const [age, setAge] = useState('');
  const [rnPick, setRnPick] = useState<number | null>(null);
  const [picked, setPicked] = useState<Partial<Record<QuickKey, boolean>>>({});
  const [propFlag, setPropFlag] = useState<boolean | null>(null); // null = otomatis dari jenis kapal
  const [notation, setNotation] = useState(false);
  const [checks, setChecks] = useState<Record<string, string>>({});
  const [shaftSys, setShaftSys] = useState<ShaftSys>('open');
  const [shaftPlan, setShaftPlan] = useState<PlanKey | ''>('');
  const [propConn, setPropConn] = useState<Conn | ''>('');
  const [openCfg, setOpenCfg] = useState<OpenCfg | ''>('');

  const propelled = propFlag ?? !isNonPropelled(vType || null);
  const ageN = num(age);
  const A = useMemo(() => quickScope({ vType, age: ageN, rnPick, picked, propelled }), [vType, ageN, rnPick, picked, propelled]);
  const sel = useMemo(() => quickSel(picked, propelled), [picked, propelled]);
  const toggle = (k: QuickKey) => setPicked((p) => ({ ...p, [k]: !p[k] }));
  const needAge = A.active.renewal && A.rn === null;

  return (
    <>
      <Block title={<>Lingkup survei cepat (<i>quick survey scope</i>)</>} formula="Pilih survei yang dikerjakan; checklist scope muncul sesuai jenis dan umur kapal">
        <div className="grid gap-2 sm:grid-cols-2">
          <div>
            <span className="mb-1 block text-xs font-semibold text-slate-600">Jenis kapal (<i>ship type</i>)</span>
            <SearchSelect className={inputCls} value={vType} options={VESSEL_TYPES} onChange={setVType} />
          </div>
          <NumField label="Umur kapal" unit="tahun" value={age} onChange={setAge} hint={rnPick === null && A.rn !== null ? `Umur ${age} tahun → Renewal ${roman(A.rn)}` : 'Menentukan nomor Renewal serta lingkup tangki, UT, dan air pipe head.'} />
        </div>

        <p className="mb-1 mt-3 text-xs font-semibold text-slate-600">Jenis survei (<i>survey type</i>)</p>
        <div className="flex flex-wrap gap-2">
          {QUICK_SURVEYS.filter((s) => s.key !== 'PS' || propelled).map((s) => <Chip key={s.key} selected={!!picked[s.key]} onClick={() => toggle(s.key)}>{s.label}</Chip>)}
        </div>

        {picked.REN && (
          <>
            <p className="mb-1 mt-3 text-xs font-semibold text-slate-600">Nomor Renewal (kosongkan agar mengikuti umur)</p>
            <div className="flex flex-wrap gap-2">
              {[1, 2, 3, 4].map((n) => (
                <Chip key={n} tone="dark" selected={n === 4 ? (rnPick ?? 0) >= 4 : rnPick === n} onClick={() => setRnPick(rnPick === n ? null : n)}>{n === 4 ? 'Renewal IV+' : `Renewal ${roman(n)}`}</Chip>
              ))}
            </div>
          </>
        )}

        <div className="mt-3 flex flex-wrap gap-2">
          <Chip tone="dark" selected={!propelled} onClick={() => setPropFlag(propelled ? false : null)}>Tanpa penggerak (<i>non-propelled</i>)</Chip>
          <Chip tone="dark" selected={notation} onClick={() => setNotation(!notation)}>Notasi jangkar (<i>anchor notation</i>)</Chip>
        </div>
        {!vType && <Notice tone="warn" size="xs" className="mt-3">Jenis kapal belum dipilih, sehingga sebagian item (hatch, muatan, towing) tampil N/A.</Notice>}
        {needAge && <Notice tone="info" size="xs" className="mt-3">Isi umur kapal atau pilih nomor Renewal untuk menampilkan lingkup (<i>scope</i>) tangki dan UT.</Notice>}
      </Block>

      {vType === 'General Cargo' && <DryCargoCard A={A} />}

      <ClassEntryCard age={A.age} vType={vType} />

      <ScopeModule
        quick
        A={A} checks={checks} setCheck={(id, v) => setChecks((c) => ({ ...c, [id]: v }))} setChecks={setChecks}
        name="" vType={vType} sel={sel} expiry="" extension="" yearBuilt="" lastNo={null}
        propelled={propelled} notation={notation}
        shaftSys={shaftSys} setShaftSys={setShaftSys} shaftPlan={shaftPlan} setShaftPlan={setShaftPlan}
        propConn={propConn} setPropConn={setPropConn} openCfg={openCfg} setOpenCfg={setOpenCfg}
      />
    </>
  );
}
