'use client';

import { notationFlags } from '../lib/notationFlags';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from './AuthProvider';
import { useDialog } from './DialogProvider';
import DateInput from './DateInput';
import VesselTypeSelect from './VesselTypeSelect';
import { isNonPropelled } from '../lib/vesselTypes';
import { todayUTC } from '../lib/fleet';
import { fetchAllRows } from '../lib/fetchAll';
import { updateWithVersion } from '../lib/optimisticLock';
import type { LockClient } from '../lib/optimisticLock';
import { computeSurveyStatus, maxExtension, roman, toDMY, toISO } from '../lib/surveyStatus';
import { SHAFT_PLAN_OPTS, shaftPlanLabel } from '../lib/shaftPlans';
import { loadFinishedAgendas } from '../lib/agendaSummary';
import type { Baseline, Ev } from '../lib/surveyStatus';

import { Button, Notice } from './Controls';
type VesselRow = Baseline & { id: string; owner: string; version?: number; name: string; vessel_type: string | null; last_shaft: string | null; anchor_notation: boolean | null; propelled: boolean | null; shaft_system: string | null; prop_connection: string | null; open_config: string | null; owner_company?: string | null; class_notation?: string | null };
type AgRow = { vessel_id: string; agenda_no: string; plan?: string | null; surveys: string[] | null; inspection_start: string | null; inspection_completion: string | null; scenario: string | null; finished_at: string | null };
type EvRow = { id: string; vessel_id: string; surveys: string[] | null; completion: string; created_at: string; shaft_plan?: string | null };

export type ApplyValues = {
  name: string;
  ownerCompany?: string | null; // perusahaan pemilik (data kapal)
  type: string | null;
  yearBuilt: number | null;
  expiry: string | null;
  annivD: number | null;
  annivM: number | null;
  lastNo: number | null;
  propelled: boolean | null; // null = otomatis dari jenis kapal
  anchorNotation: boolean;
  shaftSystem: string | null; // open | oil | fw
  propConnection: string | null; // flanged | keyless | keyed
  openConfig: string | null; // five | three (hanya sistem open: interval 5 / 3 tahun)
  // ringkasan Survey Status untuk form inspeksi (survei yang sudah dikerjakan tidak ditawarkan lagi)
  info?: { nextAnniv: string; annCount: number; intDone: boolean; dock1Done: boolean; shaftDone: boolean; lastDock: string | null; postponed?: string | null; shaftDue?: string | null; shaftCap?: string | null } | null;
};

const STATE_TONE: Record<string, string> = {
  OVERDUE: 'bg-red-100 text-red-800',
  'DALAM WINDOW': 'bg-amber-100 text-amber-900',
  'AKAN DATANG': 'bg-slate-100 text-slate-600',
  SELESAI: 'bg-emerald-100 text-emerald-800',
  'BERSAMA RENEWAL': 'bg-sky-100 text-sky-800',
};
const SURVEY_NAME: Record<string, string> = { PS: 'Propeller Shaft', A1: 'Annual 1', A2: 'Annual 2', A3: 'Annual 3', A4: 'Annual 4', A5: 'Annual 5', INT: 'Intermediate', D1: 'Docking', REN: 'Renewal + Docking 2' };
const inp = 'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/25';
const EMPTY = { name: '', type: '', yb: '', expiry: '', ad: '', am: '', lastNo: '', lastSpecial: '', lastAnnual: '', lastAnnualNo: '', lastInt: '', lastDock: '', lastShaft: '', lastShaftPlan: '', lastShaftMajor: '', extE25: '', extE1: '', extE3: '', postponed: '', propelled: 'auto', notation: false, shaftSys: '', propConn: '', openCfg: '', classNote: '' };
const EMPTY_MU = { annual: '', int: false, dock: false, ren: false, ps: false, plan: '', completion: '' };

const evsOf = (id: string, ags: AgRow[], mev: EvRow[]): Ev[] => [
  ...ags
    .filter((a) => a.vessel_id === id)
    .map((a) => ({ agenda_no: a.agenda_no, start: a.inspection_start, completion: a.inspection_completion, surveys: a.surveys ?? [], scenario: a.scenario, finished_at: a.finished_at, shaft_plan: a.plan ?? null })),
  ...mev
    .filter((m) => m.vessel_id === id)
    .map((m) => ({ agenda_no: 'Manual', start: null, completion: m.completion, surveys: m.surveys ?? [], scenario: null, finished_at: m.created_at, shaft_plan: m.shaft_plan ?? null })),
];

export default function VesselStatus({ refreshKey, vesselName, onApply, newNotation }: { refreshKey: number; vesselName: string; onApply: (v: ApplyValues) => void; newNotation?: string }) {
  const { user, configured } = useAuth();
  const { confirm } = useDialog();
  const [vessels, setVessels] = useState<VesselRow[]>([]);
  const [ags, setAgs] = useState<AgRow[]>([]);
  const [mev, setMev] = useState<EvRow[]>([]);
  const [selId, setSelId] = useState('');
  const [panel, setPanel] = useState<'none' | 'baseline' | 'manual'>('none');
  const [f, setF] = useState(EMPTY);
  const [mu, setMu] = useState(EMPTY_MU);
  const [msg, setMsg] = useState<{ k: 'err' | 'ok'; t: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const selRef = useRef('');
  selRef.current = selId;
  const applyRef = useRef(onApply);
  applyRef.current = onApply;
  const nameRef = useRef(vesselName);
  nameRef.current = vesselName;

  const load = useCallback(async () => {
    if (!supabase || !user) return null;
    const sb = supabase;
    const [v, a, m] = await Promise.all([
      fetchAllRows((f, t) => sb.from('vessels').select('*').order('name').order('id').range(f, t)),
      loadFinishedAgendas(sb),
      fetchAllRows((f, t) => sb.from('vessel_events').select('*').order('completion', { ascending: false }).order('id').range(f, t)),
    ]);
    // gagal membaca kapal / agenda selesai / pembaruan manual: batalkan, jangan hitung status dari data yang tidak lengkap
    const failed = v.error ? ['kapal', v.error.message] : a.error ? ['agenda selesai', a.error.message] : m.error ? ['pembaruan manual', m.error.message] : null;
    if (failed) {
      setMsg({ k: 'err', t: `Gagal memuat ${failed[0]}: ${failed[1]}. Status survei tidak dihitung agar tidak menyesatkan; coba lagi.` });
      return null;
    }
    const vs = (v.data ?? []) as unknown as VesselRow[];
    const as: AgRow[] = a.data;
    const ev = (m.data ?? []) as unknown as EvRow[];
    setVessels(vs);
    setAgs(as);
    setMev(ev);
    return { vs, as, ev };
  }, [user]);

  const emit = useCallback((v: VesselRow, all: AgRow[], evr: EvRow[]) => {
    const r = computeSurveyStatus(v, evsOf(v.id, all, evr), todayUTC());
    const auto = r ? r.ad === r.expiry.getUTCDate() && r.am === r.expiry.getUTCMonth() + 1 : true;
    applyRef.current({
      name: v.name,
      ownerCompany: v.owner_company ?? null,
      type: v.vessel_type,
      yearBuilt: v.year_built,
      expiry: r ? toISO(r.expiry) : null,
      annivD: r && !auto ? r.ad : null,
      annivM: r && !auto ? r.am : null,
      lastNo: r ? r.lastNo : null,
      propelled: v.propelled ?? null,
      anchorNotation: !!v.anchor_notation,
      shaftSystem: v.shaft_system ?? null,
      propConnection: v.prop_connection ?? null,
      openConfig: v.open_config ?? null,
      info: r
        ? { nextAnniv: toISO(r.nextAnniv), annCount: r.annCount, intDone: r.intDone, dock1Done: r.dock1Done, shaftDone: r.shaftDone, lastDock: r.lastDock ? toISO(r.lastDock) : null, postponed: r.postponedEff ? toISO(r.postponedEff) : null, shaftDue: r.shaft ? toISO(r.shaft.due) : null, shaftCap: r.shaft?.lateExtOk ? toISO(r.shaft.capDue) : null }
        : null,
    });
  }, []);

  // muat ulang (mis. setelah Finish agenda) lalu perbarui form dengan status terbaru kapal yang dipilih
  useEffect(() => {
    (async () => {
      const d = await load();
      if (d && selRef.current) {
        const v = d.vs.find((x) => x.id === selRef.current);
        // hanya memuat ulang form bila form masih mengerjakan kapal ini (tidak setelah form dikosongkan)
        if (v && nameRef.current.trim().toLowerCase() === v.name.toLowerCase()) emit(v, d.as, d.ev);
      }
    })();
  }, [load, emit, refreshKey]);

  const sel = vessels.find((x) => x.id === selId) ?? null;
  const result = useMemo(() => (sel ? computeSurveyStatus(sel, evsOf(sel.id, ags, mev), todayUTC()) : null), [sel, ags, mev]);
  const selEvents = useMemo(() => mev.filter((m) => m.vessel_id === selId), [mev, selId]);

  const choose = (id: string) => {
    setSelId(id);
    setPanel('none');
    setMsg(null);
    const v = vessels.find((x) => x.id === id);
    if (v) emit(v, ags, mev);
  };

  // ketik/pilih nama kapal di form inspeksi → otomatis memilih kapal tersimpan
  useEffect(() => {
    const n = vesselName.trim().toLowerCase();
    if (!n) return;
    const v = vessels.find((x) => x.name.toLowerCase() === n);
    if (v) {
      if (v.id !== selRef.current) choose(v.id);
    } else if (selRef.current) {
      // nama diganti ke kapal yang belum ada di database: lepas pilihan kapal sebelumnya
      setSelId('');
      setPanel('none');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vesselName, vessels]);

  const openBaseline = (isNew: boolean) => {
    setMsg(null);
    if (isNew || !sel) {
      setSelId('');
      setF({ ...EMPTY, name: vesselName, classNote: newNotation ?? '', notation: notationFlags(newNotation ?? '').anchor ?? false });
    } else {
      setF({
        name: sel.name,
        type: sel.vessel_type ?? '',
        yb: sel.year_built ? String(sel.year_built) : '',
        expiry: sel.cert_expiry ?? '',
        ad: sel.anniv_day ? String(sel.anniv_day) : '',
        am: sel.anniv_month ? String(sel.anniv_month) : '',
        lastNo: sel.last_renewal_no !== null ? String(sel.last_renewal_no) : '',
        lastSpecial: sel.last_special ?? '',
        lastAnnual: sel.last_annual ?? '',
        lastAnnualNo: sel.last_annual_no !== null ? String(sel.last_annual_no) : '',
        lastInt: sel.last_intermediate ?? '',
        lastDock: sel.last_docking ?? '',
        lastShaft: sel.last_shaft ?? '',
        lastShaftPlan: sel.last_shaft_plan ?? '',
        lastShaftMajor: sel.last_shaft_major ?? '',
        extE25: String((sel.shaft_exts ?? []).filter((k) => k === 'E25').length || ''),
        extE1: String((sel.shaft_exts ?? []).filter((k) => k === 'E1').length || ''),
        extE3: String((sel.shaft_exts ?? []).filter((k) => k === 'E3').length || ''),
        postponed: sel.postponed_until ?? '',
        propelled: sel.propelled === null || sel.propelled === undefined ? 'auto' : sel.propelled ? 'yes' : 'no',
        notation: !!sel.anchor_notation,
        shaftSys: sel.shaft_system ?? '',
        propConn: sel.prop_connection ?? '',
        openCfg: sel.open_config ?? '',
        classNote: sel.class_notation ?? '',
      });
    }
    setPanel('baseline');
  };

  const saveBaseline = async () => {
    if (!supabase || !user) return;
    if (!f.expiry) return setMsg({ k: 'err', t: 'Isi tanggal expiry sertifikat (dd.mm.yyyy).' });
    if (f.postponed && f.postponed > maxExtension(f.expiry)) return setMsg({ k: 'err', t: `Extension/Postponed maksimal 3 bulan setelah expiry (paling lambat ${maxExtension(f.expiry).split('-').reverse().join('.')}).` });
    if (!selId && !f.name.trim()) return setMsg({ k: 'err', t: 'Isi nama kapal.' });
    if (!selId && vessels.some((x) => x.name.trim().toLowerCase() === f.name.trim().toLowerCase())) return setMsg({ k: 'err', t: `Kapal "${f.name.trim()}" sudah ada di database. Pilih dari daftar kapal tersimpan.` });
    const n = (s: string) => (s ? Number(s) : null);
    const cntOf = (v: string) => Math.min(5, Math.max(0, Math.round(Number(v) || 0)));
    const extsArr = [...Array(cntOf(f.extE1)).fill('E1'), ...Array(cntOf(f.extE25)).fill('E25'), ...Array(cntOf(f.extE3)).fill('E3')] as string[];
    // kolom poros baru hanya dikirim bila sudah ada di database (atau sedang diisi), supaya penyimpanan lama tetap jalan tanpa SQL 03
    const shaftExtra =
      (sel && sel.last_shaft_plan !== undefined) || f.lastShaftPlan || f.lastShaftMajor || extsArr.length > 0
        ? { last_shaft_plan: f.lastShaftPlan || null, last_shaft_major: f.lastShaftMajor || null, shaft_exts: extsArr }
        : {};
    // Status awal (baseline) hanya di-reset bila field status benar-benar berubah. Mengubah jenis kapal, notasi,
    // sistem poros, dll. tidak boleh membuat agenda yang sudah di-Finish berhenti dihitung.
    const norm = (v: unknown) => (v === undefined || v === '' ? null : v);
    const newStatus: Record<string, unknown> = {
      cert_expiry: f.expiry, anniv_day: n(f.ad), anniv_month: n(f.am), last_renewal_no: n(f.lastNo),
      last_special: f.lastSpecial || null, last_annual: f.lastAnnual || null, last_annual_no: n(f.lastAnnualNo),
      last_intermediate: f.lastInt || null, last_docking: f.lastDock || null, last_shaft: f.lastShaft || null,
      postponed_until: f.postponed || null,
      ...('last_shaft_plan' in shaftExtra ? { last_shaft_plan: f.lastShaftPlan || null, last_shaft_major: f.lastShaftMajor || null, shaft_exts: [...extsArr].sort().join(',') } : {}),
    };
    const oldRec = (sel ?? {}) as unknown as Record<string, unknown>;
    const statusChanged = !selId || !sel || Object.entries(newStatus).some(([k, v]) => {
      const old = k === 'shaft_exts' ? [...(sel.shaft_exts ?? [])].sort().join(',') : oldRec[k];
      return norm(v) !== norm(old);
    });
    if (selId && statusChanged && result && result.applied.length > 0) {
      const ok = await confirm({
        title: 'Ubah status awal?',
        message: `Anda mengubah isian status (tanggal/nomor survei). Status akan dihitung ulang dari isian ini, dan agenda yang sudah di-Finish (${result.applied.join(', ')}) tidak ikut dihitung lagi.\n\nBila hanya ingin mengubah jenis kapal atau notasi, batalkan lalu jangan ubah isian tanggal.`,
        confirmText: 'Ya, ubah',
        tone: 'danger',
      });
      if (!ok) return;
    }
    setBusy(true);
    setMsg(null);
    const payload = {
      vessel_type: f.type || null,
      year_built: n(f.yb),
      cert_expiry: f.expiry,
      anniv_day: n(f.ad),
      anniv_month: n(f.am),
      last_renewal_no: n(f.lastNo),
      last_special: f.lastSpecial || null,
      last_annual: f.lastAnnual || null,
      last_annual_no: n(f.lastAnnualNo),
      last_intermediate: f.lastInt || null,
      last_docking: f.lastDock || null,
      last_shaft: f.lastShaft || null,
      propelled: f.propelled === 'auto' ? null : f.propelled === 'yes',
      anchor_notation: f.notation,
      shaft_system: f.shaftSys || null,
      prop_connection: f.propConn || null,
      open_config: f.shaftSys === 'open' ? f.openCfg || null : null,
      postponed_until: f.postponed || null,
      ...(statusChanged ? { baseline_at: new Date().toISOString() } : {}),
      ...shaftExtra,
      // dikirim hanya bila berubah, supaya tetap bisa menyimpan sebelum SQL 09 dijalankan
      ...(f.classNote.trim() !== ((selId ? sel?.class_notation : '') ?? '').trim() ? { class_notation: f.classNote.trim() || null } : {}),
    };
    let id = selId;
    if (selId) {
      // simpan hanya bila data kapal belum diubah orang lain sejak dimuat (cek version)
      const ver = sel && sel.id === selId ? sel.version : undefined;
      let errMsg = '';
      if (typeof ver === 'number') {
        const lk = await updateWithVersion(supabase as unknown as LockClient, 'vessels', selId, ver, payload);
        if (lk.status === 'conflict') {
          await load();
          setBusy(false);
          return setMsg({ k: 'err', t: 'Data kapal ini sudah diubah orang lain setelah Anda membukanya, jadi tidak disimpan agar perubahan mereka tidak tertimpa. Data sudah dimuat ulang; buka Status awal lagi lalu ulangi perubahan Anda.' });
        }
        if (lk.status !== 'ok') errMsg = lk.message;
      } else {
        const r = await supabase.from('vessels').update(payload).eq('id', selId);
        if (r.error) errMsg = r.error.message;
      }
      if (errMsg) {
        setBusy(false);
        return setMsg({ k: 'err', t: errMsg + (/shaft_(exts|plan)|last_shaft_(plan|major)/.test(errMsg) ? ' (jalankan SQL 03_shaft.sql dulu)' : '') });
      }
    } else {
      const r = await supabase.from('vessels').insert({ owner: user.id, name: f.name.trim(), ...payload }).select('id').single();
      if (r.error) {
        setBusy(false);
        return setMsg({ k: 'err', t: r.error.message + (/shaft_(exts|plan)|last_shaft_(plan|major)/.test(r.error.message) ? ' (jalankan SQL 03_shaft.sql dulu)' : '') });
      }
      id = (r.data as { id: string }).id;
    }
    const fresh = await load();
    setBusy(false);
    setSelId(id);
    setPanel('none');
    setMsg({ k: 'ok', t: 'Status awal tersimpan.' });
    const v = fresh?.vs.find((x) => x.id === id);
    if (v && fresh) emit(v, fresh.as, fresh.ev);
  };

  const saveManual = async () => {
    if (!supabase || !user || !selId) return;
    const surveys: string[] = [];
    if (mu.annual) surveys.push('A' + mu.annual);
    if (mu.int) surveys.push('INT');
    if (mu.dock) surveys.push('D1');
    if (mu.ren) surveys.push('REN');
    if (mu.ps) surveys.push('PS');
    if (surveys.length === 0) return setMsg({ k: 'err', t: 'Pilih minimal satu jenis survei.' });
    if (!mu.completion) return setMsg({ k: 'err', t: 'Isi tanggal selesai (dd.mm.yyyy).' });
    setBusy(true);
    setMsg(null);
    const r = await supabase.from('vessel_events').insert({ owner: user.id, vessel_id: selId, surveys, completion: mu.completion, ...(mu.ps && mu.plan ? { shaft_plan: mu.plan } : {}) });
    if (r.error) {
      setBusy(false);
      return setMsg({ k: 'err', t: r.error.message + (/shaft_plan/.test(r.error.message) ? ' (jalankan SQL 03_shaft.sql dulu)' : ' (sudah menjalankan SQL pembaruan manual?)') });
    }
    const fresh = await load();
    setBusy(false);
    setMu(EMPTY_MU);
    setMsg({ k: 'ok', t: 'Status kapal diperbarui.' });
    const v = fresh?.vs.find((x) => x.id === selId);
    if (v && fresh) emit(v, fresh.as, fresh.ev);
  };

  const removeManual = async (id: string) => {
    if (!supabase) return;
    if (!(await confirm({ title: 'Hapus pembaruan?', message: 'Hapus pembaruan manual ini dari riwayat kapal?', confirmText: 'Hapus', tone: 'danger' }))) return;
    const r = await supabase.from('vessel_events').delete().eq('id', id).select('id');
    if (r.error) return setMsg({ k: 'err', t: r.error.message });
    if (!r.data?.length) return setMsg({ k: 'err', t: 'Pembaruan ini dibuat akun lain; hanya pembuatnya atau admin yang bisa menghapus.' });
    const fresh = await load();
    const v = fresh?.vs.find((x) => x.id === selId);
    if (v && fresh) emit(v, fresh.as, fresh.ev);
  };

  if (!configured) return <p className="text-sm text-slate-500">Supabase belum dikonfigurasi.</p>;
  if (!user) return <p className="text-sm text-slate-500">Masuk dulu untuk melihat Survey Status kapal.</p>;

  const fld = (label: string, el: React.ReactNode) => (
    <label className="block text-xs font-semibold text-slate-600">
      {label}
      <div className="mt-1">{el}</div>
    </label>
  );
  const set = (k: keyof typeof EMPTY) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value });
  const setD = (k: keyof typeof EMPTY) => (iso: string) => setF({ ...f, [k]: iso });

  return (
    <div>

      <div className="flex flex-wrap items-end gap-2">
        <div className="min-w-[200px] flex-1">
          <span className="mb-1 block text-xs font-semibold text-slate-600">Pilih kapal tersimpan</span>
          <select className={inp} value={selId} onChange={(e) => choose(e.target.value)}>
            <option value="">— pilih kapal —</option>
            {vessels.map((v) => (
              <option key={v.id} value={v.id}>{v.name}</option>
            ))}
          </select>
        </div>
        <Button onClick={() => openBaseline(true)} size="sm">+ Kapal baru</Button>
      </div>
      {sel && (
        <div className="mt-2 flex flex-wrap gap-2">
          <Button onClick={() => openBaseline(false)} size="sm">Edit data kapal &amp; status awal</Button>
          <a href={`/audit?vessel=${sel.id}`} className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold hover:bg-slate-50">Riwayat perubahan</a>
          <button onClick={() => { setPanel(panel === 'manual' ? 'none' : 'manual'); setMsg(null); }} className="rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-700">Update status (tanpa agenda)</button>
        </div>
      )}
      {msg && <p className={'mt-2 text-sm ' + (msg.k === 'err' ? 'text-red-700' : 'text-emerald-700')}>{msg.t}</p>}

      {/* ---------- status awal ---------- */}
      {panel === 'baseline' && (
        <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
          <p className="text-sm font-bold">Status awal kapal</p>
          <p className="mt-1 text-xs text-slate-600">
            Isi sesuai sertifikat kelas saat ini. Hanya tanggal expiry yang wajib. Agenda yang di-Finish dan pembaruan manual <b>setelah</b> status awal ini disimpan akan memperbarui Survey Status otomatis. Mengubah jenis kapal, notasi, atau sistem poros tidak mereset status.
          </p>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {!selId && fld('Nama kapal', <input className={inp} value={f.name} onChange={set('name')} />)}
            <div>
              <span className="block text-xs font-semibold text-slate-600">Jenis kapal</span>
              <div className="mt-1"><VesselTypeSelect className={inp} value={f.type} onChange={(v, info) => setF({ ...f, type: v, propelled: info && info.propelled !== null ? (info.propelled ? 'yes' : 'no') : 'auto' })} /></div>
            </div>
            {fld('Penggerak (propulsi)', (
              <select className={inp} value={f.propelled} onChange={set('propelled')}>
                <option value="auto">Otomatis dari jenis kapal</option>
                <option value="yes">Berpenggerak</option>
                <option value="no">Tanpa penggerak</option>
              </select>
            ))}
            <label className="flex items-center gap-2 self-end pb-2 text-xs font-semibold text-slate-600">
              <input type="checkbox" className="h-4 w-4 accent-teal-600" checked={f.notation} onChange={(e) => setF({ ...f, notation: e.target.checked })} />
              Notasi jangkar
            </label>
            <label className="col-span-full block">
              <span className="mb-1 block text-xs font-semibold text-slate-600">Notasi kelas (opsional: baris lambung dan mesin)</span>
              <textarea
                className={`${inp} font-mono`}
                rows={2}
                value={f.classNote}
                placeholder={'✠ A100 (II) P Barge\n✠ A-SM'}
                onChange={(e) => {
                  const anchor = notationFlags(e.target.value).anchor;
                  setF({ ...f, classNote: e.target.value, ...(anchor === null ? {} : { notation: anchor }) });
                }}
              />
            </label>
            {fld('Sistem pelumasan poros', (
              <select className={inp} value={f.shaftSys} onChange={set('shaftSys')}>
                <option value="">— belum diatur —</option>
                <option value="open">Open loop (dilumasi air laut)</option>
                <option value="oil">Closed loop — oil</option>
                <option value="fw">Closed loop — fresh water</option>
              </select>
            ))}
            {fld('Tipe sambungan propeller', (
              <select className={inp} value={f.propConn} onChange={set('propConn')}>
                <option value="">— belum diatur —</option>
                <option value="flanged">Flanged</option>
                <option value="keyless">Keyless</option>
                <option value="keyed">Keyed</option>
              </select>
            ))}
            {f.shaftSys === 'open' && fld('Konfigurasi poros (sistem open)', (
              <select className={inp} value={f.openCfg} onChange={set('openCfg')}>
                <option value="">— belum diatur —</option>
                <option value="five">5 tahun — single shaft air tawar / proteksi korosi memadai / multiple shaft</option>
                <option value="three">3 tahun — konfigurasi lainnya</option>
              </select>
            ))}
            {fld('Tahun dibangun', <input className={inp} inputMode="numeric" value={f.yb} onChange={set('yb')} />)}
            {fld('Certificate expiry *', <DateInput className={inp} value={f.expiry} onChange={setD('expiry')} />)}
            {fld('Anniversary — hari (opsional)', <input className={inp} inputMode="numeric" placeholder="otomatis dari expiry" value={f.ad} onChange={set('ad')} />)}
            {fld('Anniversary — bulan 1–12 (opsional)', <input className={inp} inputMode="numeric" placeholder="otomatis dari expiry" value={f.am} onChange={set('am')} />)}
            {fld('Renewal terakhir selesai ke- (opsional)', <input className={inp} inputMode="numeric" placeholder="kosong = ikut umur kapal" value={f.lastNo} onChange={set('lastNo')} />)}
            {fld('Special Survey terakhir', <DateInput className={inp} value={f.lastSpecial} onChange={setD('lastSpecial')} />)}
            {fld('Annual terakhir (periode ini)', <DateInput className={inp} value={f.lastAnnual} onChange={setD('lastAnnual')} />)}
            {fld('Annual terakhir itu yang ke- (1–5)', <input className={inp} inputMode="numeric" placeholder="mis. 2" value={f.lastAnnualNo} onChange={set('lastAnnualNo')} />)}
            {fld('Intermediate terakhir (periode ini)', <DateInput className={inp} value={f.lastInt} onChange={setD('lastInt')} />)}
            {fld('Docking terakhir', <DateInput className={inp} value={f.lastDock} onChange={setD('lastDock')} />)}
            {(f.propelled === 'yes' || (f.propelled === 'auto' && !isNonPropelled(f.type))) && fld('Propeller Shaft Survey terakhir', <DateInput className={inp} value={f.lastShaft} onChange={setD('lastShaft')} />)}
            {(f.propelled === 'yes' || (f.propelled === 'auto' && !isNonPropelled(f.type))) && fld('Method survei poros terakhir', (
              <select className={inp} value={f.lastShaftPlan} onChange={set('lastShaftPlan')}>
                <option value="">— belum diisi —</option>
                {SHAFT_PLAN_OPTS.filter((o) => o[0].startsWith('M')).map((o) => <option key={o[0]} value={o[0]}>{o[1]}</option>)}
              </select>
            ))}
            {(f.propelled === 'yes' || (f.propelled === 'auto' && !isNonPropelled(f.type))) && fld('Method 1/2 (sistem open: Method 4) terakhir — untuk batas 15 tahun', <DateInput className={inp} value={f.lastShaftMajor} onChange={setD('lastShaftMajor')} />)}
            {(f.propelled === 'yes' || (f.propelled === 'auto' && !isNonPropelled(f.type))) && (
              <div className="sm:col-span-2">
                <span className="block text-xs font-semibold text-slate-600">Extension poros yang sudah diambil sejak survei penuh terakhir (jumlah kali)</span>
                <div className="mt-1 grid grid-cols-3 gap-2">
                  <input className={inp} inputMode="numeric" placeholder="2,5 thn: 0" value={f.extE25} onChange={set('extE25')} />
                  <input className={inp} inputMode="numeric" placeholder="1 thn: 0" value={f.extE1} onChange={set('extE1')} />
                  <input className={inp} inputMode="numeric" placeholder="3 bln: 0" value={f.extE3} onChange={set('extE3')} />
                </div>
              </div>
            )}
            {fld('Postponed s/d (opsional)', <DateInput className={inp} value={f.postponed} onChange={setD('postponed')} />)}
          </div>
          <div className="mt-4 flex gap-2">
            <Button disabled={busy} onClick={saveBaseline} variant="primary">Simpan status awal</Button>
            <button onClick={() => setPanel('none')} className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold hover:bg-white">Batal</button>
          </div>
        </div>
      )}

      {/* ---------- update manual tanpa agenda ---------- */}
      {panel === 'manual' && sel && (
        <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
          <p className="text-sm font-bold">Update status {sel.name} (tanpa nomor agenda)</p>
          <p className="mt-1 text-xs text-slate-600">
            Untuk survei yang dikerjakan surveyor lain. Cukup pilih jenis survei dan tanggal selesai.
          </p>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {fld('Annual', (
              <select className={inp} value={mu.annual} onChange={(e) => setMu({ ...mu, annual: e.target.value })}>
                <option value="">— tidak —</option>
                {[1, 2, 3, 4, 5].filter((n) => n <= 4 || result?.showA5 || mu.annual === '5').map((n) => <option key={n} value={n}>Annual {n}</option>)}
              </select>
            ))}
            {fld('Tanggal selesai *', <DateInput className={inp} value={mu.completion} onChange={(iso) => setMu({ ...mu, completion: iso })} />)}
          </div>
          <div className="mt-3 flex flex-wrap gap-4 text-xs font-semibold text-slate-700">
            <label className="flex items-center gap-2"><input type="checkbox" className="h-4 w-4 accent-teal-600" checked={mu.int} onChange={(e) => setMu({ ...mu, int: e.target.checked })} />Intermediate</label>
            <label className="flex items-center gap-2"><input type="checkbox" className="h-4 w-4 accent-teal-600" checked={mu.dock} onChange={(e) => setMu({ ...mu, dock: e.target.checked })} />Docking</label>
            <label className="flex items-center gap-2"><input type="checkbox" className="h-4 w-4 accent-teal-600" checked={mu.ren} onChange={(e) => setMu({ ...mu, ren: e.target.checked })} />Renewal + Docking 2</label>
            {result?.propelled !== false && <label className="flex items-center gap-2"><input type="checkbox" className="h-4 w-4 accent-teal-600" checked={mu.ps} onChange={(e) => setMu({ ...mu, ps: e.target.checked })} />Propeller Shaft</label>}
          </div>
          {mu.ps && result?.propelled !== false && (
            <div className="mt-3 sm:max-w-sm">
              {fld('Method / extension poros', (
                <select className={inp} value={mu.plan} onChange={(e) => setMu({ ...mu, plan: e.target.value })}>
                  {SHAFT_PLAN_OPTS.map((o) => <option key={o[0]} value={o[0]}>{o[1]}</option>)}
                </select>
              ))}
            </div>
          )}
          <div className="mt-4 flex gap-2">
            <Button disabled={busy} onClick={saveManual} variant="primary">Simpan pembaruan</Button>
            <button onClick={() => setPanel('none')} className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold hover:bg-white">Tutup</button>
          </div>
          {selEvents.length > 0 && (
            <div className="mt-4">
              <p className="text-xs font-bold uppercase tracking-wide text-slate-500">Pembaruan manual tersimpan</p>
              <ul className="mt-1 divide-y divide-slate-200">
                {selEvents.map((m) => (
                  <li key={m.id} className="flex items-center justify-between gap-2 py-2 text-sm">
                    <span>{toDMY(new Date(m.completion + 'T00:00:00Z'))} · {(m.surveys ?? []).map((k) => SURVEY_NAME[k] ?? k).join(', ')}{m.shaft_plan ? ` (${shaftPlanLabel(m.shaft_plan)})` : ''}</span>
                    <button onClick={() => removeManual(m.id)} className="text-xs font-semibold text-red-700">Hapus</button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {sel && !result && panel === 'none' && (
        <Notice tone="warn" className="mt-4">Kapal ini belum punya status awal. Ketuk <b>Edit status awal</b> dan isi tanggal expiry sertifikat.</Notice>
      )}

      {/* ---------- tabel Survey Status ---------- */}
      {sel && result && (
        <div className="mt-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h3 className="text-sm font-extrabold tracking-wide">SURVEY STATUS OF CLASS — {sel.name}</h3>
            <p className="text-xs text-slate-500">Format tanggal: dd.mm.yyyy</p>
          </div>
          <p className="mt-1 text-xs text-slate-600">
            Jenis kapal: <b>{sel.vessel_type ?? '—'}</b> · Tahun dibangun: <b>{sel.year_built ?? '—'}</b> · Penggerak: <b>{result.propelled ? 'Ya' : 'Tidak'}</b> · Notasi jangkar: <b>{sel.anchor_notation ? 'Ya' : 'Tidak'}</b>
          </p>
          <p className="mt-1 text-xs text-slate-600">
            Anniversary date of Class Survey : <b>{String(result.ad).padStart(2, '0')}.{String(result.am).padStart(2, '0')}</b> · Periode berjalan: {toDMY(result.periodStart)} – {toDMY(result.expiry)}
            {result.nextNo !== null && <> · Renewal berikutnya: <b>Renewal {roman(result.nextNo)}</b></>}
          </p>
          {/* HP: tiap survei jadi kartu (status di kanan atas, tanpa geser ke samping). Layar lebar dan cetak tetap memakai tabel. */}
          <ul className="mt-2 divide-y divide-slate-100 border-y border-slate-200 sm:hidden print:hidden">
            {result.rows.map((r) => (
              <li key={r.kind} className="py-3">
                <div className="flex items-start justify-between gap-3">
                  <p className="text-sm font-semibold text-slate-900">{r.kind}</p>
                  <span className={'inline-block shrink-0 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ' + (STATE_TONE[r.state] ?? 'bg-slate-100 text-slate-600')}>{r.state}</span>
                </div>
                {r.note && <p className="mt-0.5 text-xs leading-snug text-slate-500">{r.note}</p>}
                {r.warn && <p className="mt-0.5 text-xs font-semibold leading-snug text-amber-700">⚠ {r.warn}</p>}
                <dl className="mt-2 grid grid-cols-2 gap-x-3 gap-y-2 text-sm">
                  <div><dt className="text-xs text-slate-500">Due Date</dt><dd className="font-medium">{r.due || '—'}</dd></div>
                  <div><dt className="text-xs text-slate-500">Last Date</dt><dd>{r.last || '—'}</dd></div>
                  {r.range && <div><dt className="text-xs text-slate-500">Range Date</dt><dd>{r.range}</dd></div>}
                  {r.postponed && <div><dt className="text-xs text-slate-500">Postponed</dt><dd>{r.postponed}</dd></div>}
                </dl>
              </li>
            ))}
          </ul>
          <div className="mt-2 hidden overflow-x-auto sm:block print:block">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="border-y border-slate-300 text-xs text-slate-500">
                <tr><th className="py-2 pr-3">Kind of Survey</th><th className="pr-3">Due Date</th><th className="pr-3">Range Date</th><th className="pr-3">Postponed</th><th className="pr-3">Last Date</th><th>Status</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {result.rows.map((r) => (
                  <tr key={r.kind} className="align-top">
                    <td className="py-2 pr-3 font-medium">{r.kind}{r.note && <span className="block text-xs font-normal text-slate-600">{r.note}</span>}{r.warn && <span className="block text-xs font-semibold text-amber-700">⚠ {r.warn}</span>}</td>
                    <td className="pr-3">{r.due || '—'}</td>
                    <td className="pr-3">{r.range || '—'}</td>
                    <td className="pr-3">{r.postponed || '—'}</td>
                    <td className="pr-3">{r.last || '—'}</td>
                    <td><span className={'inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ' + (STATE_TONE[r.state] ?? 'bg-slate-100 text-slate-600')}>{r.state}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {result.applied.length > 0 && <p className="mt-2 text-xs text-slate-600">Diperbarui oleh: {result.applied.join(', ')}</p>}
        </div>
      )}
    </div>
  );
}