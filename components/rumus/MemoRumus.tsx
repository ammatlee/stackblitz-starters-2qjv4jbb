'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useAuth } from '../AuthProvider';
import { supabase } from '../../lib/supabase';
import { findVessel, listVessels, saveVessel, uniqueNames } from '../../lib/vesselDirectory';
import type { VesselRef } from '../../lib/vesselDirectory';
import MemoModule from '../classValidity/MemoModule';
import { Button, Chip, Notice } from '../Controls';
import { MEMO0 } from '../../lib/memo';
import type { MemoState } from '../../lib/memo';
import { HULL_CHOICE_TYPES, MEMO_SCOPES, buildQuickMemo, quickMemoCtx } from '../../lib/memoCepat';
import type { QuickMemoInput, QuickMemoScope } from '../../lib/memoCepat';
import { CHAIN0 } from '../../lib/classValidity/surveyRules';
import type { ChainState } from '../../lib/classValidity/surveyRules';
import { num } from '../../lib/classValidity/dateUtils';
import { defaultMachinery, hasNoIntermediate, isNonPropelled } from '../../lib/vesselTypes';
import { Block, NumField, SelectField } from './parts';
import VesselNameInput from '../VesselNameInput';
import VesselTypeSelect from '../VesselTypeSelect';
import MachineryPick from '../MachineryPick';
import { SHAFT_SYS } from '../../lib/classValidity/surveyRules';
import type { ShaftSys } from '../../lib/classValidity/surveyRules';
import { inputCls } from '../classValidity/ui';

/** Memo Cepat: pilih jenis kapal dan lingkup, memorandum langsung jadi. Tanpa agenda; memo tidak disimpan, hanya data kapal bila diinginkan. */
export default function MemoRumus() {
  const [name, setName] = useState('');
  const [vType, setVType] = useState('');
  const [propPick, setPropPick] = useState<boolean | null>(null); // jenis buatan sendiri membawa status penggeraknya
  const [machPick, setMachPick] = useState<boolean | null>(null); // null = dari data kapal / jenis kapal
  const [scope, setScope] = useState<QuickMemoScope>('IS');
  const isSS = scope.startsWith('SS');
  const [age, setAge] = useState('');
  const [shaft, setShaft] = useState(false);
  const [doubleHull, setDoubleHull] = useState(true);
  const [notation, setNotation] = useState(true);
  const [oreCarrier, setOreCarrier] = useState(false);
  const [shaftSys, setShaftSys] = useState<ShaftSys>('open');
  const [saved, setSaved] = useState(0); // muat ulang daftar kapal setelah simpan
  const [shaftCount, setShaftCount] = useState('1');
  const [shaftD, setShaftD] = useState('');
  const [neck, setNeck] = useState('');
  const [pintle, setPintle] = useState('');
  const [anchor, setAnchor] = useState({ o: '', a: '' });
  const [chain, setChain] = useState<ChainState>(CHAIN0);
  const [memo, setMemo] = useState<MemoState>(MEMO0);

  /* ---------- data kapal bersama (memo-nya sendiri tidak disimpan) ---------- */
  const { user } = useAuth();
  const [vessels, setVessels] = useState<VesselRef[]>([]);
  const [saveMsg, setSaveMsg] = useState<{ k: 'ok' | 'err'; t: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const reload = useCallback(async () => {
    if (!supabase || !user) return;
    const r = await listVessels(supabase);
    if (r.error) return setSaveMsg({ k: 'err', t: `Data kapal belum bisa dibaca: ${r.error.message}` });
    setVessels(r.data);
  }, [user]);
  useEffect(() => { reload(); }, [reload]);

  // kapal di database yang namanya sama: pemiliknya terisi otomatis
  const vessel = findVessel(vessels, name);
  const ownerDefault = vessel?.owner_company ?? '';
  const ownerName = (memo.to || ownerDefault).trim();
  const ownerList = useMemo(() => uniqueNames(vessels.map((v) => v.owner_company ?? '')), [vessels]);

  // nama kapal yang sudah tersimpan: jenis kapal ikut terisi bila belum dipilih
  const changeName = (n: string) => {
    setName(n);
    setSaveMsg(null);
    const found = findVessel(vessels, n);
    const sys = SHAFT_SYS.find(([k]) => k === found?.shaft_system)?.[0];
    if (sys) setShaftSys(sys);
    setMachPick(null); // ikuti data kapal yang dipilih
    const t = found?.vessel_type;
    if (!vType && t) setVType(t);
  };

  const save = async () => {
    if (!supabase || !user) return;
    if (!name.trim()) return setSaveMsg({ k: 'err', t: 'Isi nama kapal dulu.' });
    setBusy(true);
    const e = await saveVessel(supabase, user.id, vessel, { name, type: vType, owner: ownerName, machinery: !vType || propelled ? undefined : machinery });
    setBusy(false);
    if (e) return setSaveMsg({ k: 'err', t: `Gagal menyimpan data kapal: ${e}` });
    setSaveMsg({ k: 'ok', t: vessel ? 'Data kapal diperbarui.' : 'Kapal baru tersimpan.' });
    reload();
    setSaved((x) => x + 1);
  };

  // ganti jenis kapal / lingkup: coretan butir dikembalikan ke otomatis, isian kepala surat tetap
  const resetEdits = () => setMemo((m) => ({ ...m, off: {}, text: {}, extra: {} }));
  const propelled = !!vType && (propPick ?? !isNonPropelled(vType));
  const machinery = machPick ?? vessel?.has_machinery ?? defaultMachinery(vType);

  const input: QuickMemoInput = useMemo(
    () => ({
      vesselName: name, vType, scope, age: num(age), shaft, doubleHull, notation, oreCarrier, shaftSys, propelled: propPick ?? undefined, machinery,
      shaftCount: Number(shaftCount), shaftD: num(shaftD), rudderD: [num(neck), num(pintle)],
      anchorO: num(anchor.o), chainO: num(chain.o), chainLen: num(chain.len),
    }),
    [name, vType, scope, age, shaft, doubleHull, notation, oreCarrier, shaftSys, propPick, machinery, shaftCount, shaftD, neck, pintle, anchor.o, chain.o, chain.len]
  );
  const ctx = useMemo(() => quickMemoCtx(input), [input]);
  const sections = useMemo(() => (vType ? buildQuickMemo(input) : []), [input, vType]);

  return (
    <>
      <Block title="Memo cepat" formula="Pilih jenis kapal dan lingkup survei; memorandum langsung bisa diedit dan diunduh">
        <div className="grid gap-2 sm:grid-cols-2">
          <div>
            <span className="mb-1 block text-xs font-semibold text-slate-600">Jenis kapal (<i>ship type</i>)</span>
            <VesselTypeSelect className={inputCls} value={vType} onChange={(v, info) => { setVType(v); setPropPick(info?.propelled ?? null); setMachPick(null); setOreCarrier(false); resetEdits(); }} />
          </div>
          <div>
            <span className="mb-1 block text-xs font-semibold text-slate-600">Nama kapal</span>
            <VesselNameInput className={inputCls} value={name} onChange={changeName} refreshKey={saved} />
          </div>
        </div>

        <p className="mb-1 mt-3 text-xs font-semibold text-slate-600">Lingkup survei</p>
        <div className="flex flex-wrap gap-2">
          {MEMO_SCOPES.map((s) => <Chip key={s.key} selected={scope === s.key} onClick={() => { setScope(s.key); resetEdits(); }}>{s.label}</Chip>)}
        </div>
        {scope === 'IS' && hasNoIntermediate(vType) && (
          <Notice tone="warn" size="xs" className="mt-2">Pontoon tidak memiliki Intermediate Survey; memo yang dibuat hanya untuk dok antara.</Notice>
        )}

        {vType && !propelled && (
          <div className="mt-3">
            <MachineryPick key={vType} value={machinery} onPick={(v) => { setMachPick(v); resetEdits(); }} />
          </div>
        )}

        {propelled && (
          <div className="mt-3 sm:w-1/2">
            <SelectField label="Sistem pelumasan poros" value={shaftSys} onChange={(v) => { setShaftSys(v as ShaftSys); resetEdits(); }}>
              {SHAFT_SYS.map(([k, label]) => <option key={k} value={k}>{label}</option>)}
            </SelectField>
          </div>
        )}

        <div className="mt-3 flex flex-wrap gap-2">
          {propelled && <Chip selected={shaft} onClick={() => { setShaft((v) => !v); resetEdits(); }}>+ Survei poros baling-baling</Chip>}
          {isSS && <Chip selected={notation} onClick={() => setNotation((v) => !v)}>Notasi jangkar</Chip>}
          {HULL_CHOICE_TYPES.includes(vType) && (
            <>
              <Chip selected={doubleHull} onClick={() => setDoubleHull(true)}>Double hull</Chip>
              <Chip selected={!doubleHull} onClick={() => setDoubleHull(false)}>Single hull</Chip>
            </>
          )}
          {vType === 'Bulk Carrier' && doubleHull && isSS && <Chip selected={oreCarrier} onClick={() => { setOreCarrier((v) => !v); resetEdits(); }}>Ore carrier</Chip>}
        </div>

        <details className="mt-3">
          <summary className="cursor-pointer text-xs font-semibold text-slate-700">Data kapal (opsional, bila sudah diketahui)</summary>
          <div className="mt-2 grid gap-2 sm:grid-cols-3">
            <NumField label="Umur kapal" unit="tahun" value={age} onChange={setAge} />
            {propelled && (
              <>
                <SelectField label="Jumlah poros" value={shaftCount} onChange={setShaftCount}>
                  <option value="1">1</option>
                  <option value="2">2</option>
                  <option value="3">3</option>
                </SelectField>
                <NumField label={shaftSys === 'oil' ? 'Diameter poros / liner' : 'Diameter poros'} unit="mm" value={shaftD} onChange={setShaftD} />
                <NumField label="Diameter neck bearing" unit="mm" value={neck} onChange={setNeck} />
                <NumField label="Diameter pintle bearing" unit="mm" value={pintle} onChange={setPintle} />
              </>
            )}
            {isSS && notation && (
              <>
                <NumField label="Berat jangkar original" unit="kg" value={anchor.o} onChange={(v) => setAnchor((x) => ({ ...x, o: v }))} />
                <NumField label="Diameter rantai original" unit="mm" value={chain.o} onChange={(v) => setChain((x) => ({ ...x, o: v }))} />
                <NumField label="Panjang minimum rantai" unit="m" value={chain.len} onChange={(v) => setChain((x) => ({ ...x, len: v }))} />
              </>
            )}
          </div>
        </details>
      </Block>

      {saveMsg && <p role="status" className={'mt-2 text-sm ' + (saveMsg.k === 'err' ? 'text-red-700' : 'text-emerald-700')}>{saveMsg.t}</p>}

      {vType && (
        <div className="mt-4 space-y-4">
          <MemoModule quick ctx={ctx} sections={sections} memo={memo} setMemo={setMemo} ownerDefault={ownerDefault} surveyorDefault="" anchor={anchor} setAnchor={setAnchor} chain={chain} setChain={setChain} toSuggestions={ownerList} />
          {user && (
            <div>
              <Button type="button" variant="primary" size="sm" disabled={busy} onClick={save}>Simpan data kapal</Button>
              <p className="mt-1 text-xs text-slate-500">Hanya nama kapal, jenis, pemilik (kolom Kepada Yth), dan penanda permesinan. Isi memo tidak disimpan.</p>
            </div>
          )}
        </div>
      )}
    </>
  );
}
