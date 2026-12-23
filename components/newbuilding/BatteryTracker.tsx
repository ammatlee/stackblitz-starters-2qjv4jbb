'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { Button, Chip } from '../Controls';
import DateInput from '../DateInput';
import { useDialog } from '../DialogProvider';
import { INPUT, BlurInput } from './fields';
import { fmtDateId } from '../../lib/dateFmt';
import { todayIso } from '../../lib/todayIso';
import { CONFLICT_MESSAGE, saveKeyedRow, selectKeyed } from '../../lib/rowLock';
import type { KeyedClient } from '../../lib/rowLock';
import { KIND_LABEL, SERVICE_LABEL, dueDate, dueState, emptyBattery, missingFields, summarizeBatteries, ventilation } from '../../lib/newbuildingBatteries';
import type { BatteryKind, BatteryRow, BatteryService } from '../../lib/newbuildingBatteries';

const TABLE = 'nb_batteries';
const COLS = 'item_key,type_name,service,kind,voltage,capacity_ah,location,served,cycle_months,last_date,is_spare,mfg_date,shelf_months,charge_kw,cells,charge_a';
const NUMERIC = ['voltage', 'capacity_ah', 'cycle_months', 'shelf_months', 'charge_kw', 'cells', 'charge_a'] as const;
const INTEGER: ReadonlySet<string> = new Set(['cycle_months', 'shelf_months', 'cells']);

type Props = { projectId: string; projectName: string; onBack: () => void };
type Patch = Partial<Omit<BatteryRow, 'item_key' | 'version'>>;

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-semibold text-slate-600">{label}</span>
      {children}
    </label>
  );
}

export default function BatteryTracker({ projectId, projectName, onBack }: Props) {
  const [rows, setRows] = useState<BatteryRow[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [err, setErr] = useState('');
  const [busyKey, setBusyKey] = useState('');
  const versioned = useRef(true);
  const { confirm } = useDialog();
  const today = todayIso();

  const load = useCallback(async () => {
    if (!supabase) return;
    setErr('');
    const r = await selectKeyed(supabase as unknown as KeyedClient, TABLE, COLS, projectId);
    versioned.current = r.versioned;
    if (r.error) {
      setErr(r.error.message + (/relation|does not exist|schema cache/i.test(r.error.message) ? ' (sudah menjalankan SQL nb_batteries?)' : ''));
      setLoaded(true);
      return;
    }
    const list = (r.data as Record<string, unknown>[]).map((x) => {
      const o = { ...x };
      for (const k of NUMERIC) o[k] = o[k] == null ? null : Number(o[k]);
      return o as unknown as BatteryRow;
    });
    setRows(list.sort((a, b) => a.item_key.localeCompare(b.item_key)));
    setLoaded(true);
  }, [projectId]);

  useEffect(() => {
    load();
  }, [load]);

  const add = async () => {
    if (!supabase) return;
    setErr('');
    // diawali waktu supaya urutan daftar mengikuti urutan penambahan
    const row = emptyBattery(`${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`);
    const r = await saveKeyedRow(supabase as unknown as KeyedClient, TABLE, projectId, row.item_key, null, { is_spare: false });
    if (r.status !== 'ok') {
      setErr(r.message);
      return;
    }
    setRows((l) => [...l, { ...row, version: r.version }]);
  };

  const save = async (b: BatteryRow, patch: Patch) => {
    if (!supabase) return;
    setBusyKey(b.item_key);
    setErr('');
    const r = await saveKeyedRow(supabase as unknown as KeyedClient, TABLE, projectId, b.item_key, versioned.current ? b.version : undefined, {
      ...patch,
      updated_at: new Date().toISOString(),
    });
    setBusyKey('');
    if (r.status !== 'ok') {
      if (r.status !== 'error') await load();
      setErr(r.message);
      return;
    }
    setRows((l) => l.map((x) => (x.item_key === b.item_key ? { ...x, ...patch, version: r.version } : x)));
  };

  const num = (b: BatteryRow, key: (typeof NUMERIC)[number], v: string) => {
    if (v === '') return save(b, { [key]: null });
    const n = Number(v.replace(',', '.'));
    if (!Number.isFinite(n) || n <= 0 || (INTEGER.has(key) && !Number.isInteger(n))) {
      setErr(INTEGER.has(key) ? 'Isi bilangan bulat lebih dari 0.' : 'Isi angka lebih dari 0 (boleh pakai koma), tanpa satuan.');
      return;
    }
    return save(b, { [key]: n });
  };

  const remove = async (b: BatteryRow) => {
    if (!supabase) return;
    const ok = await confirm({ title: 'Hapus baterai?', message: `Hapus "${b.type_name ?? 'baterai tanpa nama'}" dari daftar?`, confirmText: 'Hapus', tone: 'danger' });
    if (!ok) return;
    setBusyKey(b.item_key);
    setErr('');
    let q = supabase.from(TABLE).delete().eq('project_id', projectId).eq('item_key', b.item_key);
    if (b.version !== undefined) q = q.eq('version', b.version);
    const r = await q.select('item_key');
    setBusyKey('');
    if (r.error) {
      setErr(r.error.message);
      return;
    }
    if (!r.data || r.data.length === 0) {
      await load();
      setErr(CONFLICT_MESSAGE);
      return;
    }
    setRows((l) => l.filter((x) => x.item_key !== b.item_key));
  };

  const sum = summarizeBatteries(rows, today);
  const text = (b: BatteryRow, key: 'type_name' | 'location' | 'served', label: string, placeholder: string) => (
    <Field label={label}>
      <BlurInput value={b[key] ?? ''} placeholder={placeholder} disabled={busyKey === b.item_key} onSave={(v) => save(b, { [key]: v === '' ? null : v })} />
    </Field>
  );
  const number = (b: BatteryRow, key: (typeof NUMERIC)[number], label: string) => (
    <Field label={label}>
      <BlurInput value={b[key] === null ? '' : String(b[key])} placeholder="" inputMode="decimal" disabled={busyKey === b.item_key} onSave={(v) => num(b, key, v)} />
    </Field>
  );

  return (
    <main className="mx-auto max-w-3xl px-3 py-6 sm:px-4 sm:py-8 md:max-w-5xl">
      <Button size="sm" onClick={onBack}>← Dokumen</Button>
      <p className="mt-4 text-xs font-semibold uppercase tracking-widest text-teal-700">Daftar baterai</p>
      <h1 className="mt-1 text-xl font-extrabold text-slate-900">{projectName}</h1>
      <p className="mt-1 text-sm text-slate-600">
        Isi hanya bila kapal memiliki baterai untuk layanan esensial atau darurat (Vol.IV Sec. 2 C.8). Daftar disetujui BKI saat persetujuan gambar atau survei bangunan baru, dan dimasukkan ke safety management system kapal. Pengganti harus setara kinerjanya.
      </p>

      {err && <p role="alert" className="sticky top-2 z-30 mt-4 rounded-xl border border-red-300 bg-red-50 p-3 text-sm text-red-800 shadow-md">{err}</p>}
      {!loaded && <p className="mt-4 text-sm text-slate-500">Memuat…</p>}

      {loaded && (
        <>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-slate-600">
              {sum.total} baterai · {sum.incomplete} belum lengkap · {sum.overdue} lewat jatuh tempo · {sum.soon} dalam 30 hari
            </p>
            <Button size="sm" onClick={add}>Tambah baterai</Button>
          </div>

          <ul className="mt-3 space-y-3">
            {rows.map((b) => {
              const busy = busyKey === b.item_key;
              const missing = missingFields(b);
              const due = dueDate(b);
              const state = dueState(b, today);
              const vent = ventilation(b);
              return (
                <li key={b.item_key} className="rounded-xl border border-slate-200 bg-white p-3">
                  <div className="flex flex-wrap items-center gap-2">
                    {(Object.keys(SERVICE_LABEL) as BatteryService[]).map((s) => (
                      <Chip key={s} selected={b.service === s} disabled={busy} onClick={() => save(b, { service: s })}>{SERVICE_LABEL[s]}</Chip>
                    ))}
                    <Chip selected={b.is_spare} disabled={busy} onClick={() => save(b, { is_spare: !b.is_spare })}>Cadangan di gudang</Chip>
                    <button type="button" className="ml-auto text-xs font-semibold text-red-700 underline" disabled={busy} onClick={() => remove(b)}>Hapus</button>
                  </div>

                  <div className="mt-2 grid gap-2 sm:grid-cols-2">
                    {text(b, 'type_name', 'Tipe dan penunjukan pabrik', 'mis. merek, seri')}
                    {text(b, 'location', 'Lokasi', 'mis. ruang baterai darurat')}
                    {text(b, 'served', 'Peralatan/sistem yang dilayani', 'mis. radio, start emergency generator')}
                    <div className="grid grid-cols-2 gap-2">
                      {number(b, 'voltage', 'Tegangan (V)')}
                      {number(b, 'capacity_ah', 'Kapasitas (Ah)')}
                    </div>
                    {b.is_spare ? (
                      <>
                        <Field label="Tanggal produksi">
                          <DateInput className={INPUT} value={b.mfg_date ?? ''} onChange={(iso) => save(b, { mfg_date: iso === '' ? null : iso })} />
                        </Field>
                        {number(b, 'shelf_months', 'Shelf life (bulan)')}
                      </>
                    ) : (
                      <>
                        <Field label="Perawatan/ganti terakhir (atau tanggal pasang)">
                          <DateInput className={INPUT} value={b.last_date ?? ''} onChange={(iso) => save(b, { last_date: iso === '' ? null : iso })} />
                        </Field>
                        {number(b, 'cycle_months', 'Siklus perawatan/ganti (bulan)')}
                      </>
                    )}
                  </div>

                  <details className="mt-2 text-xs text-slate-700">
                    <summary className="cursor-pointer font-bold">Ventilasi (C.8.3)</summary>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {(Object.keys(KIND_LABEL) as BatteryKind[]).map((k) => (
                        <Chip key={k} selected={b.kind === k} disabled={busy} onClick={() => save(b, { kind: k })}>{KIND_LABEL[k]}</Chip>
                      ))}
                    </div>
                    <div className="mt-2 grid gap-2 sm:grid-cols-3">
                      {number(b, 'charge_kw', 'Daya pengisian (kW)')}
                      {number(b, 'cells', 'Jumlah sel seri (n)')}
                      {number(b, 'charge_a', 'Arus pengisian I (A)')}
                    </div>
                    <p className="mt-1 text-slate-500">I: arus maksimum pengisi saat pembentukan gas, minimal 25 % dari arus pengisian maksimum yang bisa dicapai.</p>
                    <p className="mt-1 font-semibold">
                      {vent.status === 'ok' ? `Udara keluar minimal ${vent.litersPerHour.toLocaleString('id-ID')} liter/jam. ${vent.note}` : vent.note}
                    </p>
                  </details>

                  {due && (
                    <p className={`mt-2 text-xs font-semibold ${state === 'lewat' ? 'text-red-700' : state === 'dekat' ? 'text-amber-800' : 'text-slate-600'}`}>
                      {b.is_spare ? 'Shelf life habis' : 'Jatuh tempo'}: {fmtDateId(due)}
                      {state === 'lewat' ? ' (sudah lewat)' : ''}
                    </p>
                  )}
                  {missing.length > 0 && <p className="mt-1 text-xs text-amber-800">Belum diisi: {missing.join(', ')}.</p>}
                </li>
              );
            })}
          </ul>
          {rows.length === 0 && <p className="mt-3 text-sm text-slate-500">Belum ada baterai.</p>}
        </>
      )}
    </main>
  );
}
