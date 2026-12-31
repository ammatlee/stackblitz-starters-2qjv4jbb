'use client';

import { fetchAllRows } from '../lib/fetchAll';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { supabase } from '../lib/supabase';
import { downloadBackup } from '../lib/backup';
import { parseBackup, planRestore, runRestore, RESTORE_TABLES, TABLE_LABEL } from '../lib/restore';
import { planRestoreNb, runRestoreNb } from '../lib/restoreNb';
import { EXTRA_LABEL, EXTRA_TABLES, planRestoreExtra, runRestoreExtra } from '../lib/restoreExtra';
import { NB_LABEL, NB_TABLES } from '../lib/restoreNbTables';
import { updateWithVersion } from '../lib/optimisticLock';
import type { LockClient } from '../lib/optimisticLock';
import { useAuth } from './AuthProvider';
import { useDialog } from './DialogProvider';
import { dueLabel, dueTone, reportDue, todayISO } from './classValidity/VisitsModule';

import { Button } from './Controls';
type Snapshot = Record<string, unknown>;
type VesselRef = { name: string; vessel_type: string | null };
type Row = {
  id: string;
  owner: string;
  vessel_id: string | null;
  agenda_no: string;
  surveys: string[] | null;
  inspection_start: string | null;
  inspection_completion: string | null;
  status: string | null;
  scenario: string | null;
  finished: boolean;
  version?: number; // naik otomatis tiap diubah (sql/07_versi_edit.sql); dipakai untuk penguncian edit bersamaan
  data: Snapshot | null;
  vessels: VesselRef | VesselRef[] | null;
};

type Props = {
  initialAgendaId?: string;
  vesselName: string;
  vesselType: string;
  yearBuilt: string;
  agendaNo: string;
  start: string;
  completion: string;
  snapshot: Snapshot;
  summary: { status: string; scenario: string | null; surveys: string[] };
  onRestore: (d: Snapshot) => void;
  onSaved?: () => void;
  anchorNotation?: boolean;
  classNotation?: string; // notasi kelas: ikut disimpan saat kapal dibuat, atau bila data kapal belum punya
  propelled?: boolean | null;
  shaftMaster?: { shaft_system: string | null; prop_connection: string | null; open_config: string | null } | null; // hanya diisi bila pengguna mengubah pengaturan poros; null = jangan timpa data kapal
  onClear?: () => void; // dipanggil setelah agenda tersimpan: form dikosongkan
  nearbyText?: string; // ringkasan survei lain yang window-nya sudah lewat / terbuka dan belum dipilih (dialog Finish)
};

const LABEL: Record<string, string> = {
  PS: 'Propeller Shaft', A1: 'Annual 1', A2: 'Annual 2', A3: 'Annual 3', A4: 'Annual 4', A5: 'Annual 5',
  INT: 'Intermediate', D1: 'Docking 1', REN: 'Renewal + Docking 2',
};
const reportDoneOf = (d: Snapshot | null) => (d && typeof d.reportDone === 'string' ? d.reportDone : '');
const nVisits = (d: Snapshot | null) => (d && Array.isArray(d.visits) ? d.visits.length : 0);
const dmy = (s: string | null) => (s ? s.split('-').reverse().join('.') : '—');
const TONE: Record<string, string> = {
  VALID: 'bg-emerald-100 text-emerald-800',
  SUSPENDED: 'bg-amber-100 text-amber-900',
  WITHDRAWN: 'bg-red-100 text-red-800',
};

const AGENDA_COLS = 'id,owner,vessel_id,agenda_no,surveys,inspection_start,inspection_completion,status,scenario,finished,version,data,vessels(name,vessel_type)';
const STALE_DAYS = 14; // agenda On Progress tanpa kunjungan baru selama ini diberi penanda "belum di-Finish?"
const daysSince = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number);
  const n = new Date();
  return Math.round((new Date(n.getFullYear(), n.getMonth(), n.getDate()).getTime() - new Date(y, m - 1, d).getTime()) / 86400000);
};

export default function AgendaPanel({ initialAgendaId, vesselName, vesselType, yearBuilt, agendaNo, start, completion, snapshot, summary, onRestore, onSaved, anchorNotation, propelled, shaftMaster, onClear, nearbyText, classNotation }: Props) {
  const { user, configured, loading, isAdmin } = useAuth();
  const { confirm } = useDialog();
  const [rows, setRows] = useState<Row[]>([]);
  const [finRows, setFinRows] = useState<Row[]>([]); // semua agenda yang sudah di-Finish (untuk pengingat laporan; tidak dibatasi 50 terbaru)
  const [openRows, setOpenRows] = useState<Row[]>([]); // agenda yang belum di-Finish
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ k: 'err' | 'ok'; t: string } | null>(null);
  const [bkBusy, setBkBusy] = useState(false);
  const [bkMsg, setBkMsg] = useState<{ k: 'err' | 'ok'; t: string } | null>(null);
  const [rsBusy, setRsBusy] = useState(false);
  const [rsMsg, setRsMsg] = useState<{ k: 'err' | 'ok'; t: string } | null>(null);
  const rsFile = useRef<HTMLInputElement>(null);
  // agenda yang sedang dilanjutkan dari riwayat (tombol Buka): disimpan versinya untuk mendeteksi perubahan orang lain
  const [opened, setOpened] = useState<{ id: string; agendaNo: string; version: number; owner: string } | null>(null);
  const openRow = (r: Row, finished: boolean) => {
    if (!r.data) return;
    setOpened(typeof r.version === 'number' ? { id: r.id, agendaNo: r.agenda_no, version: r.version, owner: r.owner } : null);
    onRestore({ ...r.data, finished });
  };

  const load = useCallback(async () => {
    if (!supabase || !user) return;
    const { data, error } = await supabase
      .from('agendas')
      .select(AGENDA_COLS)
      .order('created_at', { ascending: false })
      .limit(50);
    if (error) setMsg({ k: 'err', t: 'Gagal memuat riwayat: ' + error.message });
    else setRows((data ?? []) as unknown as Row[]);
    // daftar selesai / berjalan dimuat utuh dengan paging (dulu dibatasi 300 dan 100 baris, sisanya hilang diam-diam)
    const sb = supabase;
    const [fin, opn] = await Promise.all([
      fetchAllRows((f, t) => sb.from('agendas').select(AGENDA_COLS).eq('finished', true).order('inspection_completion', { ascending: false }).order('id').range(f, t)),
      fetchAllRows((f, t) => sb.from('agendas').select(AGENDA_COLS).or('finished.is.null,finished.eq.false').order('created_at', { ascending: false }).order('id').range(f, t)),
    ]);
    if (!fin.error) setFinRows(fin.data as unknown as Row[]);
    if (!opn.error) setOpenRows(opn.data as unknown as Row[]);
  }, [user]);

  useEffect(() => {
    load();
  }, [load]);

  // Tautan dari pengingat dashboard dapat membuka agenda tersimpan secara langsung.
  const autoOpenedId = useRef('');
  useEffect(() => {
    if (!initialAgendaId || autoOpenedId.current === initialAgendaId) return;
    const row = [...rows, ...finRows, ...openRows].find((item) => item.id === initialAgendaId);
    if (!row?.data) return;
    autoOpenedId.current = initialAgendaId;
    openRow(row, !!row.finished);
  }, [initialAgendaId, rows, finRows, openRows]);

  const save = async (finish: boolean) => {
    if (!supabase || !user) return;
    const name = vesselName.trim();
    const no = agendaNo.trim();
    if (!name || !no) {
      setMsg({ k: 'err', t: 'Isi Nama Kapal dan No. Agenda terlebih dahulu.' });
      return;
    }
    if (finish) {
      // Finish mengunci tanggal completion (= kunjungan terakhir) sebagai awal hitungan deadline laporan
      const due = reportDue(completion, null);
      if (!due) {
        return setMsg({ k: 'err', t: 'Tanggal Inspection Completion masih kosong. Tambahkan kunjungan (tab Laporan) atau isi tanggalnya dulu sebelum Finish.' });
      }
      if (summary.surveys.includes('PS') && !snapshot.shaftPlan) {
        return setMsg({ k: 'err', t: 'Pilih Method atau extension Propeller Shaft dulu (tab Scope) sebelum Finish. Tanpa itu, jatuh tempo poros bisa salah hitung.' });
      }
      const ok = await confirm({
        title: `Finish agenda ${no}?`,
        message: `Completion (kunjungan terakhir): ${dmy(completion)}\nDeadline laporan: ${dmy(due.dueISO)} (${dueLabel(due.days)})\n\nPastikan semua kunjungan sudah tercatat.${nearbyText ? `\n\nSurvei lain yang sudah bisa dikerjakan tapi belum dipilih: ${nearbyText}.` : ''}`,
        confirmText: 'Finish',
      });
      if (!ok) return;
    }
    setBusy(true);
    setMsg(null);
    const yb = parseInt(yearBuilt, 10);
    const vinfo = { vessel_type: vesselType || null, year_built: Number.isFinite(yb) ? yb : null, anchor_notation: anchorNotation ?? false, propelled: propelled ?? null, ...(shaftMaster ?? {}) };

    // kapal dipakai bersama semua akun: cari berdasarkan nama (tanpa membedakan huruf besar/kecil)
    const note = classNotation?.trim();
    const found = await supabase.from('vessels').select(note ? 'id,owner,class_notation' : 'id,owner').ilike('name', name.replace(/[\\%_]/g, '\\$&'));
    if (found.error) {
      setBusy(false);
      return setMsg({ k: 'err', t: 'Gagal membaca data kapal: ' + found.error.message });
    }
    const matches = (found.data ?? []) as unknown as { id: string; owner: string; class_notation?: string | null }[];
    if (matches.length > 1) {
      setBusy(false);
      return setMsg({ k: 'err', t: `Ada ${matches.length} data kapal bernama "${name}". Minta admin menggabungkannya dulu supaya riwayat statusnya tidak terpecah.` });
    }
    let vesselId = matches[0]?.id;
    if (vesselId) {
      // isian kosong tidak menimpa data kapal yang sudah diisi akun lain
      const filled = Object.fromEntries(Object.entries(vinfo).filter(([, v]) => v !== null));
      if (note && !matches[0].class_notation) filled.class_notation = note;
      const upd = await supabase.from('vessels').update(filled).eq('id', vesselId);
      if (upd.error) {
        setBusy(false);
        return setMsg({ k: 'err', t: 'Gagal memperbarui data kapal: ' + upd.error.message });
      }
    } else {
      const ins = await supabase.from('vessels').insert({ owner: user.id, name, ...vinfo, ...(note ? { class_notation: note } : {}) }).select('id').single();
      if (ins.error) {
        setBusy(false);
        return setMsg({ k: 'err', t: 'Gagal menyimpan kapal: ' + ins.error.message });
      }
      vesselId = (ins.data as { id: string }).id;
    }

    // nama pemilik yang diisi di memo / laporan diingat di data kapal (diabaikan bila SQL 06 belum dijalankan)
    const snapText = (k: string, field: string) => String((snapshot[k] as Record<string, unknown> | undefined)?.[field] ?? '').trim();
    const ownerCompany = snapText('memo', 'to') || snapText('vmeta', 'owner');
    if (ownerCompany) await supabase.from('vessels').update({ owner_company: ownerCompany }).eq('id', vesselId);

    // agenda tetap milik pembuatnya; agenda baru milik akun ini. Admin yang mengetik ulang No. Agenda anggota memperbarui agenda itu, bukan menggandakan.
    let agendaOwner = opened && opened.agendaNo === no ? opened.owner : user.id;
    if (isAdmin && !(opened && opened.agendaNo === no)) {
      const ex = await supabase.from('agendas').select('owner').eq('vessel_id', vesselId).eq('agenda_no', no);
      const owners = ((ex.data ?? []) as { owner: string }[]).map((x) => x.owner);
      if (owners.length === 1) agendaOwner = owners[0];
    }

    // Finish: kunjungan terakhir menjadi Completion, yang sebelumnya On Progress
    type V = { ds?: string; ts?: string; stage?: string; sent?: boolean };
    const rawVisits = (Array.isArray(snapshot.visits) ? snapshot.visits : []) as V[];
    const lastV = [...rawVisits].sort((a, b) => ((a.ds ?? '') + (a.ts ?? '')).localeCompare((b.ds ?? '') + (b.ts ?? ''))).pop();
    const snap: Snapshot = finish && lastV ? { ...snapshot, visits: rawVisits.map((v) => ({ ...v, stage: v === lastV ? 'Completion' : 'On Progress' })) } : snapshot;
    const unsent = rawVisits.filter((v) => !v.sent).length;

    const row = {
      owner: agendaOwner,
      vessel_id: vesselId,
      agenda_no: no,
      surveys: summary.surveys,
      inspection_start: start || null,
      inspection_completion: completion || null,
      status: summary.status,
      scenario: summary.scenario,
      data: snap,
      ...(finish ? { finished: true, finished_at: new Date().toISOString() } : {}),
    };
    // Agenda yang dibuka dari riwayat: simpan hanya bila belum diubah orang lain (cek version).
    // Agenda baru (form diisi dari nol): perilaku lama, simpan berdasarkan No. Agenda.
    if (opened && opened.agendaNo === no) {
      const lk = await updateWithVersion(supabase as unknown as LockClient, 'agendas', opened.id, opened.version, row);
      setBusy(false);
      if (lk.status !== 'ok') {
        if (lk.status === 'conflict') {
          load();
          return setMsg({ k: 'err', t: `Agenda ${no} sudah diubah orang lain setelah Anda membukanya, jadi tidak disimpan agar perubahan mereka tidak tertimpa. Buka ulang agenda ini dari riwayat (daftar sudah dimuat ulang), lalu ulangi perubahan Anda.` });
        }
        return setMsg({ k: 'err', t: 'Gagal menyimpan agenda: ' + lk.message });
      }
    } else {
      const up = await supabase.from('agendas').upsert(row, { onConflict: 'owner,agenda_no' });
      setBusy(false);
      if (up.error) return setMsg({ k: 'err', t: 'Gagal menyimpan agenda: ' + up.error.message });
    }
    setOpened(null);
    setMsg({ k: 'ok', t: (finish ? `Agenda ${no} ditandai selesai dan tersimpan.` : `Agenda ${no} tersimpan.`) + (unsent ? ` ${unsent} kunjungan belum dicentang "sudah diinput di web BKI".` : '') + ' Form dikosongkan. Pilih nama kapal untuk memuat data kapal, lalu pilih lingkup survei dan isi tanggal. Ketuk Buka pada riwayat untuk melanjutkan agenda ini.' });
    load();
    onSaved?.();
    onClear?.();
  };

  const backup = async () => {
    setBkBusy(true);
    setBkMsg(null);
    try {
      const { counts: c, skipped } = await downloadBackup();
      const extra = [c.bulletins !== undefined ? `${c.bulletins} bulletin` : '', c.audit_log !== undefined ? `${c.audit_log} riwayat perubahan` : ''].filter(Boolean).join(', ');
      setBkMsg({
        k: 'ok',
        t: `Cadangan diunduh: ${c.vessels} kapal, ${c.agendas} agenda, ${c.vessel_events} pembaruan manual${extra ? `, ${extra}` : ''}.` + (skipped.length ? ` Tidak ikut (gagal dibaca): ${skipped.join(', ')}.` : ''),
      });
    } catch (e) {
      setBkMsg({ k: 'err', t: e instanceof Error ? e.message : 'Gagal membuat cadangan.' });
    }
    setBkBusy(false);
  };

  // Pulihkan dari file cadangan: hanya menambah data yang belum ada, tidak menimpa (lihat lib/restore.ts).
  const restoreBackup = async (file: File | undefined) => {
    if (!file || !user) return;
    setRsBusy(true);
    setRsMsg(null);
    try {
      const b = parseBackup(await file.text());
      const plan = await planRestore(b, user.id);
      const nb = await planRestoreNb(b, user.id);
      const ex = await planRestoreExtra(b, user.id);
      const sum = (o: Record<string, number>) => RESTORE_TABLES.reduce((n, t) => n + o[t], 0);
      const sumNb = (o: Record<string, number>) => NB_TABLES.reduce((n, t) => n + o[t], 0);
      const sumEx = (o: Record<string, number>) => EXTRA_TABLES.reduce((n, t) => n + o[t], 0);
      const toAdd = RESTORE_TABLES.reduce((n, t) => n + plan.toAdd[t].length, 0) + NB_TABLES.reduce((n, t) => n + nb.toAdd[t].length, 0) + EXTRA_TABLES.reduce((n, t) => n + ex.toAdd[t].length, 0);
      const skip = [
        sum(plan.exists) + sumNb(nb.exists) + sumEx(ex.exists) ? `${sum(plan.exists) + sumNb(nb.exists) + sumEx(ex.exists)} sudah ada di server` : '',
        sum(plan.notMine) + sumNb(nb.notMine) + sumEx(ex.notMine) ? `${sum(plan.notMine) + sumNb(nb.notMine) + sumEx(ex.notMine)} milik akun lain` : '',
        ex.unreadable.length ? `tabel tidak terbaca di server: ${ex.unreadable.map((u) => u.table).join(', ')}` : '',
        plan.conflict ? `${plan.conflict} agenda bentrok nomor` : '',
      ].filter(Boolean).join(', ');
      if (toAdd === 0) {
        setRsMsg({ k: 'ok', t: 'Tidak ada yang perlu dipulihkan: semua data di file ini sudah ada di server' + (skip ? ` (${skip}).` : '.') });
      } else {
        const list = [
          ...RESTORE_TABLES.map((t) => `${plan.toAdd[t].length} ${TABLE_LABEL[t]}`),
          ...NB_TABLES.filter((t) => nb.toAdd[t].length > 0).map((t) => `${nb.toAdd[t].length} ${NB_LABEL[t]}`),
          ...EXTRA_TABLES.filter((t) => ex.toAdd[t].length > 0).map((t) => `${ex.toAdd[t].length} ${EXTRA_LABEL[t]}`),
        ].join(', ');
        const yes = await confirm({
          title: 'Pulihkan dari cadangan?',
          message: `Akan ditambahkan: ${list}. Data yang sudah ada di server tidak diubah.` + (skip ? ` Dilewati: ${skip}.` : ''),
          confirmText: 'Pulihkan',
        });
        if (yes) {
          const r = await runRestore(plan);
          const rn = await runRestoreNb(nb);
          const re = await runRestoreExtra(ex);
          const done = [
            ...RESTORE_TABLES.map((t) => `${r.added[t]} ${TABLE_LABEL[t]}`),
            ...NB_TABLES.filter((t) => rn.added[t] > 0).map((t) => `${rn.added[t]} ${NB_LABEL[t]}`),
            ...EXTRA_TABLES.filter((t) => re.added[t] > 0).map((t) => `${re.added[t]} ${EXTRA_LABEL[t]}`),
          ].join(', ');
          const bad = [...r.failed.map((f) => `${f.count} ${TABLE_LABEL[f.table]} gagal (${f.message})`), ...rn.failed.map((f) => `${f.count} ${NB_LABEL[f.table]} gagal (${f.message})`), ...re.failed.map((f) => `${f.count} ${EXTRA_LABEL[f.table]} gagal (${f.message})`)].join('; ');
          const orphan = RESTORE_TABLES.reduce((n, t) => n + r.orphan[t], 0) + NB_TABLES.reduce((n, t) => n + rn.orphan[t], 0) + EXTRA_TABLES.reduce((n, t) => n + re.orphan[t], 0);
          setRsMsg({
            k: r.failed.length || rn.failed.length || re.failed.length || orphan ? 'err' : 'ok',
            t: `Dipulihkan: ${done}.` + (bad ? ` ${bad}.` : '') + (orphan ? ` ${orphan} data dilewati karena kapal, proyek, atau Bulletin induknya tidak ada.` : ''),
          });
          load();
          onSaved?.();
        }
      }
    } catch (e) {
      setRsMsg({ k: 'err', t: e instanceof Error ? e.message : 'Gagal memulihkan cadangan.' });
    }
    setRsBusy(false);
    if (rsFile.current) rsFile.current.value = '';
  };

  const remove = async (r: Row) => {
    if (!supabase) return;
    // pembaruan manual yang tanggalnya setelah agenda ini ikut dibersihkan agar Survey Status tidak menyisakan data lama
    let manualIds: string[] = [];
    if (r.vessel_id && r.inspection_completion) {
      let q = supabase.from('vessel_events').select('id').eq('vessel_id', r.vessel_id).gt('completion', r.inspection_completion);
      if (!isAdmin && user) q = q.eq('owner', user.id); // pembaruan akun lain tidak ikut dihapus
      const m = await q;
      if (!m.error) manualIds = ((m.data ?? []) as { id: string }[]).map((x) => x.id);
    }
    const ask = manualIds.length
      ? `Hapus agenda ${r.agenda_no}? ${manualIds.length} pembaruan manual yang tanggalnya setelah agenda ini juga akan dihapus agar Survey Status tidak menyisakan data lama.`
      : `Hapus agenda ${r.agenda_no}?`;
    if (!(await confirm({ title: 'Hapus agenda?', message: ask, confirmText: 'Hapus', tone: 'danger' }))) return;
    const { error } = await supabase.from('agendas').delete().eq('id', r.id);
    if (error) {
      setMsg({ k: 'err', t: 'Gagal menghapus: ' + error.message });
      return;
    }
    if (manualIds.length) await supabase.from('vessel_events').delete().in('id', manualIds);
    load();
    onSaved?.();
  };

  // laporan selesai: tanggal disimpan di data agenda (pengingat 7 hari hilang)
  const markReport = async (r: Row) => {
    if (!supabase) return;
    const values = { data: { ...(r.data ?? {}), reportDone: todayISO() } };
    if (typeof r.version === 'number') {
      const lk = await updateWithVersion(supabase as unknown as LockClient, 'agendas', r.id, r.version, values);
      if (lk.status !== 'ok') {
        if (lk.status === 'conflict') load();
        return setMsg({ k: 'err', t: lk.status === 'conflict' ? `Agenda ${r.agenda_no} baru saja diubah orang lain. Daftar sudah dimuat ulang; coba tandai lagi.` : 'Gagal menandai laporan selesai: ' + lk.message });
      }
    } else {
      const { error } = await supabase.from('agendas').update(values).eq('id', r.id);
      if (error) return setMsg({ k: 'err', t: 'Gagal menandai laporan selesai: ' + error.message });
    }
    setMsg({ k: 'ok', t: `Laporan agenda ${r.agenda_no} ditandai selesai.` });
    load();
  };
  const vname = (r: Row) => (Array.isArray(r.vessels) ? r.vessels[0] : r.vessels)?.name ?? '(tanpa nama kapal)';
  // agenda selesai (Finish) yang laporannya belum selesai; paling mendesak di atas
  const pendingReports = finRows
    .filter((r) => !reportDoneOf(r.data))
    .map((r) => ({ r, info: reportDue(r.inspection_completion, null) }))
    .filter((x): x is { r: Row; info: NonNullable<ReturnType<typeof reportDue>> } => x.info !== null)
    // agenda lama (tanpa kunjungan dan selesai lebih dari ±5 minggu lalu) dianggap sudah dilaporkan, agar daftar tidak penuh
    .filter((x) => nVisits(x.r.data) > 0 || x.info.days >= -30)
    .sort((a, b) => a.info.days - b.info.days);

  // agenda On Progress yang kunjungan terakhirnya sudah lama: kemungkinan lupa di-Finish
  const staleOpen = openRows
    .filter((r) => nVisits(r.data) > 0 && !!r.inspection_completion && /^\d{4}-\d{2}-\d{2}$/.test(r.inspection_completion))
    .map((r) => ({ r, ago: daysSince(r.inspection_completion as string) }))
    .filter((x) => x.ago >= STALE_DAYS)
    .sort((x, y) => y.ago - x.ago);

  // kelompokkan per kapal; agenda terbaru di atas
  const groups: [string, Row[]][] = (() => {
    const m = new Map<string, Row[]>();
    rows.forEach((r) => {
      const v = Array.isArray(r.vessels) ? r.vessels[0] : r.vessels;
      const base = v?.name ?? '(tanpa nama kapal)';
      const key = isAdmin && r.owner !== user?.id ? `${base} · data akun lain` : base;
      m.set(key, [...(m.get(key) ?? []), r]);
    });
    return Array.from(m.entries())
      .map(([k, l]) => [k, l.sort((a, b) => (b.inspection_completion ?? '').localeCompare(a.inspection_completion ?? ''))] as [string, Row[]])
      .sort((a, b) => a[0].localeCompare(b[0]));
  })();

  if (!configured) return <p className="text-sm text-slate-500">Supabase belum dikonfigurasi, penyimpanan tidak tersedia.</p>;
  if (loading) return <p className="text-sm text-slate-500">Memuat…</p>;
  if (!user) return <p className="text-sm text-slate-500">Masuk dulu untuk menyimpan agenda.</p>;

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        <Button disabled={busy} onClick={() => save(false)}>
          Simpan agenda
        </Button>
        <Button disabled={busy} onClick={() => save(true)} variant="primary">
          Finish agenda
        </Button>
        <span className="text-xs text-slate-500">Kapal: {vesselName || '—'} · No. Agenda: {agendaNo || '—'}</span>
      </div>
      {msg && <p className={'mt-2 text-sm ' + (msg.k === 'err' ? 'text-red-700' : 'text-emerald-700')}>{msg.t}</p>}

      {pendingReports.length > 0 && (
        <div className="mt-4 rounded-xl border border-amber-300 bg-amber-50 p-3">
          <p className="text-xs font-bold uppercase tracking-wide text-amber-900">Laporan belum selesai ({pendingReports.length})</p>
          <ul className="mt-2 space-y-2">
            {pendingReports.map(({ r, info }) => (
              <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 text-sm">
                <span className="min-w-0">
                  <span className="font-semibold">{vname(r)}</span> · {r.agenda_no}
                </span>
                <span className="flex items-center gap-2">
                  <span className={'rounded-full px-2.5 py-0.5 text-xs font-bold ' + dueTone(info.days)}>{dueLabel(info.days)}</span>
                  <Button onClick={() => markReport(r)} size="sm">Laporan selesai</Button>
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {staleOpen.length > 0 && (
        <div className="mt-4 rounded-xl border border-sky-300 bg-sky-50 p-3">
          <p className="text-xs font-bold uppercase tracking-wide text-sky-900">Belum di-Finish? ({staleOpen.length})</p>
          <p className="mt-0.5 text-xs text-sky-900/80">Agenda On Progress tanpa kunjungan baru ≥ {STALE_DAYS} hari. Pengingat laporan baru jalan setelah Finish.</p>
          <ul className="mt-2 space-y-2">
            {staleOpen.map(({ r, ago }) => (
              <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 text-sm">
                <span className="min-w-0">
                  <span className="font-semibold">{vname(r)}</span> · {r.agenda_no} · kunjungan terakhir {dmy(r.inspection_completion)} ({ago} hari lalu)
                </span>
                <Button onClick={() => openRow(r, false)} size="sm">Buka</Button>
              </li>
            ))}
          </ul>
        </div>
      )}

      <h3 className="mt-5 text-xs font-bold uppercase tracking-wide text-slate-500">Riwayat agenda per kapal</h3>
      {rows.length === 0 ? (
        <p className="mt-2 text-sm text-slate-500">Belum ada agenda tersimpan.</p>
      ) : (
        <div className="mt-2 space-y-2">
          {groups.map(([name, list]) => (
            <details key={name} open={name.split(' · data akun lain')[0].toLowerCase() === vesselName.trim().toLowerCase()} className="group rounded-xl border border-slate-200">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-3 py-2.5">
                <span className="text-sm font-bold">{name}</span>
                <span className="flex items-center gap-2 text-xs text-slate-500">
                  {list.length} agenda
                  <span className="transition group-open:rotate-180">▼</span>
                </span>
              </summary>
              <ul className="divide-y divide-slate-100 border-t border-slate-100 px-3">
                {list.map((r) => (
                  <li key={r.id} className="py-2">
                    <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold">
                          {r.agenda_no}
                          {r.finished ? (
                            <span className="ml-2 rounded-full bg-slate-900 px-2 py-0.5 text-xs font-bold text-white">SELESAI</span>
                          ) : (
                            <span className="ml-2 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-900">BERJALAN</span>
                          )}
                          {r.status && <span className={'ml-1 rounded-full px-2 py-0.5 text-xs font-semibold ' + (TONE[r.status] ?? 'bg-slate-100 text-slate-600')}>{r.status}</span>}
                        </p>
                        <p className="text-xs text-slate-500">
                          {dmy(r.inspection_start)} – {dmy(r.inspection_completion)} · {(r.surveys ?? []).map((k) => LABEL[k] ?? k).join(', ') || '—'}
                          {nVisits(r.data) > 0 ? ` · ${nVisits(r.data)} kunjungan` : ''}
                          {r.finished && reportDoneOf(r.data) ? <span className="font-semibold text-emerald-700"> · laporan ✓</span> : null}
                          {r.scenario ? ` · ${r.scenario}` : ''}
                        </p>
                      </div>
                      <div className="flex items-center gap-1">
                        <Button onClick={() => openRow(r, r.finished)} size="sm">
                          Buka
                        </Button>
                        <button onClick={() => remove(r)} className="rounded-md px-2 py-1 text-xs font-semibold text-red-700 hover:bg-red-50">
                          Hapus
                        </button>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </details>
          ))}
        </div>
      )}

      <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-slate-100 pt-3 print:hidden">
        <Button type="button" disabled={bkBusy} onClick={backup} size="sm">
          {bkBusy ? 'Menyiapkan…' : 'Unduh cadangan data (JSON)'}
        </Button>
        <span className="text-xs text-slate-600">Isi: kapal, agenda (beserta kunjungan), dan pembaruan manual. Simpan file ini di tempat aman, misalnya Google Drive.</span>
      </div>
      {bkMsg && <p className={'mt-1 text-xs ' + (bkMsg.k === 'err' ? 'text-red-700' : 'text-emerald-700')}>{bkMsg.t}</p>}
      <div className="mt-3 flex flex-wrap items-center gap-3 print:hidden">
        <input ref={rsFile} type="file" accept=".json,application/json" className="hidden" onChange={(e) => restoreBackup(e.target.files?.[0])} />
        <Button type="button" disabled={rsBusy} onClick={() => rsFile.current?.click()} size="sm">
          {rsBusy ? 'Memeriksa…' : 'Pulihkan dari cadangan'}
        </Button>
        <span className="text-xs text-slate-600">Pilih file rdk-cadangan-….json. Hanya menambah data yang belum ada; data yang sudah ada tidak ditimpa.</span>
      </div>
      {rsMsg && <p className={'mt-1 text-xs ' + (rsMsg.k === 'err' ? 'text-red-700' : 'text-emerald-700')}>{rsMsg.t}</p>}
    </div>
  );
}