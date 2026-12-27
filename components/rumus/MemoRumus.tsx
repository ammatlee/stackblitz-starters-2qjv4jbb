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
import { HULL_CHOICE_TYPES, MEMO_SCOPES, MEMO_SHIP_GROUPS, buildQuickMemo, quickMemoCtx } from '../../lib/memoCepat';
import type { QuickMemoInput, QuickMemoScope } from '../../lib/memoCepat';
import { CHAIN0 } from '../../lib/classValidity/surveyRules';
import type { ChainState } from '../../lib/classValidity/surveyRules';
import { num } from '../../lib/classValidity/dateUtils';
import { hasNoIntermediate, isNonPropelled } from '../../lib/vesselTypes';
import { Block, NumField, SelectField } from './parts';
import { inputCls } from '../classValidity/ui';

/** Memo Cepat: pilih jenis kapal dan lingkup, memorandum langsung jadi. Tanpa agenda; memo tidak disimpan, hanya data kapal bila diinginkan. */
export default function MemoRumus() {
  const [name, setName] = useState('');
  const [vType, setVType] = useState('');
  const [scope, setScope] = useState<QuickMemoScope>('IS');
  const isSS = scope.startsWith('SS');
  const [age, setAge] = useState('');
  const [shaft, setShaft] = useState(false);
  const [doubleHull, setDoubleHull] = useState(true);
  const [notation, setNotation] = useState(true);
  const [oreCarrier, setOreCarrier] = useState(false);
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
  const nameList = useMemo(() => uniqueNames(vessels.map((v) => v.name)), [vessels]);
  const ownerList = useMemo(() => uniqueNames(vessels.map((v) => v.owner_company ?? '')), [vessels]);

  // nama kapal yang sudah tersimpan: jenis kapal ikut terisi bila belum dipilih
  const changeName = (n: string) => {
    setName(n);
    setSaveMsg(null);
    const t = findVessel(vessels, n)?.vessel_type;
    if (!vType && t && MEMO_SHIP_GROUPS.some((g) => g.types.includes(t))) setVType(t);
  };

  const save = async () => {
    if (!supabase || !user) return;
    if (!name.trim()) return setSaveMsg({ k: 'err', t: 'Isi nama kapal dulu.' });
    setBusy(true);
    const e = await saveVessel(supabase, user.id, vessel, { name, type: vType, owner: ownerName });
    setBusy(false);
    if (e) return setSaveMsg({ k: 'err', t: `Gagal menyimpan data kapal: ${e}` });
    setSaveMsg({ k: 'ok', t: vessel ? 'Data kapal diperbarui.' : 'Kapal baru tersimpan.' });
    reload();
  };

  // ganti jenis kapal / lingkup: coretan butir dikembalikan ke otomatis, isian kepala surat tetap
  const resetEdits = () => setMemo((m) => ({ ...m, off: {}, text: {}, extra: {} }));
  const propelled = !!vType && !isNonPropelled(vType);

  const input: QuickMemoInput = useMemo(
    () => ({
      vesselName: name, vType, scope, age: num(age), shaft, doubleHull, notation, oreCarrier,
      shaftCount: Number(shaftCount), shaftD: num(shaftD), rudderD: [num(neck), num(pintle)],
      anchorO: num(anchor.o), chainO: num(chain.o), chainLen: num(chain.len),
    }),
    [name, vType, scope, age, shaft, doubleHull, notation, oreCarrier, shaftCount, shaftD, neck, pintle, anchor.o, chain.o, chain.len]
  );
  const ctx = useMemo(() => quickMemoCtx(input), [input]);
  const sections = useMemo(() => (vType ? buildQuickMemo(input) : []), [input, vType]);

  return (
    <>
      <Block title="Memo cepat" formula="Pilih jenis kapal dan lingkup survei; memorandum langsung bisa diedit dan diunduh">
        <div className="grid gap-2 sm:grid-cols-2">
          <SelectField label={<>Jenis kapal (<i>ship type</i>)</>} value={vType} onChange={(v) => { setVType(v); setOreCarrier(false); resetEdits(); }}>
            <option value="">— pilih —</option>
            {MEMO_SHIP_GROUPS.map((g) => (
              <optgroup key={g.label} label={g.label}>
                {g.types.map((t) => <option key={t}>{t}</option>)}
              </optgroup>
            ))}
          </SelectField>
          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-slate-600">Nama kapal</span>
            <input className={inputCls} list="memo-vessels" value={name} onChange={(e) => changeName(e.target.value)} placeholder="Boleh dikosongkan (tampil ……)" />
            <datalist id="memo-vessels">{nameList.map((x) => <option key={x} value={x} />)}</datalist>
          </label>
        </div>

        <p className="mb-1 mt-3 text-xs font-semibold text-slate-600">Lingkup survei</p>
        <div className="flex flex-wrap gap-2">
          {MEMO_SCOPES.map((s) => <Chip key={s.key} selected={scope === s.key} onClick={() => { setScope(s.key); resetEdits(); }}>{s.label}</Chip>)}
        </div>
        {scope === 'IS' && hasNoIntermediate(vType) && (
          <Notice tone="warn" size="xs" className="mt-2">Pontoon tidak memiliki Intermediate Survey; memo yang dibuat hanya untuk dok antara.</Notice>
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
                <NumField label="Diameter poros / liner" unit="mm" value={shaftD} onChange={setShaftD} hint="Sistem open (pelumasan air laut)." />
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
          <MemoModule ctx={ctx} sections={sections} memo={memo} setMemo={setMemo} ownerDefault={ownerDefault} surveyorDefault="" anchor={anchor} setAnchor={setAnchor} chain={chain} setChain={setChain} toSuggestions={ownerList} />
          {user && (
            <div>
              <Button type="button" variant="primary" size="sm" disabled={busy} onClick={save}>Simpan data kapal</Button>
              <p className="mt-1 text-xs text-slate-500">Hanya nama kapal, jenis, dan pemilik (kolom Kepada Yth). Isi memo tidak disimpan.</p>
            </div>
          )}
        </div>
      )}
    </>
  );
}
