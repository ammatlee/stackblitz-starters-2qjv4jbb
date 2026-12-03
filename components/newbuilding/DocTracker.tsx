'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { Button, Chip } from '../Controls';
import { Fold } from '../classValidity/ui';
import DateInput from '../DateInput';
import { saveKeyedRow, selectKeyed } from '../../lib/rowLock';
import type { KeyedClient } from '../../lib/rowLock';
import type { MatStatus } from '../../lib/materialTracker';
import type { MatTipe } from '../../lib/materialRules';
import { DOC_DETAIL_COLS, DOC_STATUS_LABEL, FORM_GROUP_LABEL, PIHAK_SUGGEST, SECTION_ORDER, SECTION_TITLE, canDefer, daysBetween, defaultPhase, dueState, formGroupOf, isMissing, itemHint, missingListText, phaseItems, planBulk, planBulkMeta, safeLink, summarizeCert, visibleDocs } from '../../lib/newbuildingCertDocs';
import type { CertCtx, DocRow, DocStatus, DocView, Phase, Prog, Resolved } from '../../lib/newbuildingCertDocs';
import { BlurInput, INPUT } from './fields';
import { todayIso } from '../../lib/todayIso';
import { downloadText, exportStamp } from '../../lib/fleetExport';
import { slugName } from '../../lib/drawingExport';
import { docsToCSV } from '../../lib/newbuildingDocExport';

/** Jumlah simpanan yang dikirim bersamaan pada aksi massal. */
const BULK_CHUNK = 6;

type Props = {
  projectId: string;
  projectName: string;
  vesselType: string | null;
  propelled: boolean;
  tipe: MatTipe | null;
  /** Ada permohonan load line (kolom load_line di data proyek). */
  loadLine: boolean;
  onBack: () => void;
  onOpenMaterial: () => void;
  /** Mengubah isian load line di data proyek; mengembalikan pesan galat ('' bila berhasil). */
  onSetLoadLine: (v: boolean) => Promise<string>;
};

type Patch = Partial<Omit<DocRow, 'item_key'>>;

/** Tab fase (Interim / Permanent): sekaligus ringkasan kemajuannya. */
function PhaseTab({ title, p, selected, onSelect }: { title: string; p: Prog; selected: boolean; onSelect: () => void }) {
  const complete = p.missing.length === 0;
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onSelect}
      className={`rounded-xl border px-3 py-2 text-left transition ${selected ? 'border-teal-600 bg-white ring-2 ring-teal-600/25' : 'border-slate-200 bg-slate-50 hover:border-teal-400'}`}
    >
      <span className="flex items-center justify-between gap-2">
        <span className="text-sm font-bold text-slate-900">{title}</span>
        <span className="text-xs font-bold tabular-nums text-slate-700">{p.done}/{p.total}</span>
      </span>
      <span className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-slate-200">
        <span className="block h-full bg-teal-600" style={{ width: `${p.pct}%` }} />
      </span>
      <span className={`mt-1 block text-[11px] font-semibold ${complete ? 'text-teal-800' : 'text-amber-900'}`}>{complete ? 'Lengkap, siap diterbitkan' : `Kurang ${p.missing.length}`}</span>
    </button>
  );
}

/** Butir yang statusnya dibaca dari pelacak material / Tahapan: satu daftar ringkas, bukan baris berkotak centang yang mati. */
function AutoStrip({ list, busy, onNa, onOpenMaterial }: { list: Resolved[]; busy: ReadonlySet<string>; onNa: (r: Resolved) => void; onOpenMaterial: () => void }) {
  const needMaterial = list.some((r) => r.item.derived && r.item.derived !== 'interim' && r.status === 'belum');
  return (
    <section className="mt-4 rounded-xl border border-slate-200 bg-white p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xs font-bold uppercase tracking-widest text-slate-500">Otomatis dari pelacak material dan tahapan</h2>
        {needMaterial && (
          <Button size="sm" variant="primary" className="print:hidden" onClick={onOpenMaterial}>
            Buka pelacak material
          </Button>
        )}
      </div>
      <ul className="mt-2 divide-y divide-slate-100">
        {list.map((r) => {
          const na = r.status === 'tidak_ada';
          const ada = r.status === 'ada';
          return (
            <li key={r.item.key} className="flex items-center gap-2 py-1.5 text-sm">
              <span aria-hidden className={`w-4 shrink-0 text-center font-bold ${ada ? 'text-teal-600' : na ? 'text-slate-400' : 'text-amber-600'}`}>{ada ? '✓' : na ? '–' : '○'}</span>
              <span className="sr-only">{ada ? 'Ada' : na ? 'Tidak berlaku' : 'Belum'}</span>
              <span className={`min-w-0 flex-1 ${na ? 'text-slate-400 line-through' : 'text-slate-800'}`}>
                {r.item.code ? <span className="mr-1.5 font-mono text-xs text-slate-500">{r.item.code}</span> : null}
                {r.item.label}
                {r.detail && !na ? <span className="block text-[11px] text-slate-500">{r.detail}</span> : null}
              </span>
              <button
                type="button"
                disabled={busy.has(r.item.key)}
                title={na ? 'Berlakukan kembali' : 'Tandai tidak berlaku untuk kapal ini'}
                onClick={() => onNa(r)}
                className="shrink-0 rounded border border-slate-200 px-2 py-0.5 text-[11px] font-semibold text-slate-500 hover:bg-slate-100 print:hidden"
              >
                {na ? 'Berlakukan' : 'N/A'}
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

const fmtDate = (iso: string | null | undefined) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso ?? '');
  return m ? `${m[3]}/${m[2]}/${m[1]}` : '';
};

function DocItemRow({
  r,
  row,
  busy,
  onStatus,
  onDate,
  onNote,
  showInterimBadge,
  selectMode,
  selected,
  onToggleSelect,
  detail,
  today,
  onLink,
  onRev,
  onPihak,
  onDue,
}: {
  r: Resolved;
  row: DocRow | undefined;
  busy: boolean;
  onStatus: (s: DocStatus) => void;
  onDate: (iso: string) => void;
  onNote: (v: string) => void;
  /** Lencana "Wajib Interim" hanya berguna di tampilan Permanent; di tampilan Interim semuanya wajib. */
  showInterimBadge: boolean;
  /** Mode pilih beberapa: baris hanya menampilkan kotak pilih dan status. */
  selectMode: boolean;
  selected: boolean;
  onToggleSelect: () => void;
  /** Kolom rincian (tautan, revisi, penanggung jawab, target) tersedia di database. */
  detail: boolean;
  today: string;
  onLink: (v: string) => void;
  onRev: (v: string) => void;
  onPihak: (v: string) => void;
  onDue: (iso: string) => void;
}) {
  const it = r.item;
  const ada = r.status === 'ada';
  const na = r.status === 'tidak_ada';
  const later = r.status === 'menyusul';
  const manual = row?.status ?? 'belum';
  const note = row?.note ?? '';
  const hint = itemHint(it);
  // dokumen Ada / N/A ditampilkan satu baris; yang diubah selama sesi ini tetap terbuka sampai diketuk "Ringkas"
  const [expanded, setExpanded] = useState(false);
  // rincian (tautan, revisi, penanggung jawab, target) dibuka bila diminta
  const [more, setMore] = useState(false);
  const eligible = ada || na;
  const link = detail ? safeLink(row?.link) : null;
  const due = detail && !eligible ? row?.due_date ?? null : null;
  const dueSt = dueState(due, today);
  const hasExtra = detail && !!(row?.link || row?.rev || row?.pihak || row?.due_date);
  const change = (s: DocStatus) => {
    setExpanded(true);
    onStatus(s);
  };
  if (selectMode) {
    return (
      <li className={`rounded-xl border px-3 py-2 ${selected ? 'border-teal-500 bg-teal-50' : 'border-slate-200 bg-white'}`}>
        <label className="flex cursor-pointer items-center gap-3">
          <input type="checkbox" aria-label={`Pilih ${it.label}`} className="h-5 w-5 shrink-0 accent-teal-600" checked={selected} onChange={onToggleSelect} />
          <span className="min-w-0 flex-1 text-sm font-semibold text-slate-800">
            {it.code ? <span className="mr-1.5 font-mono text-xs font-medium text-slate-500">{it.code}</span> : null}
            {it.label}
          </span>
          <span className="shrink-0 text-[11px] font-bold text-slate-500">{DOC_STATUS_LABEL[r.status]}</span>
        </label>
      </li>
    );
  }
  if (eligible && !expanded) {
    const right = na ? 'N/A' : [fmtDate(row?.recv_date), detail ? row?.rev : '', link ? 'tautan' : ''].filter(Boolean).join(' · ');
    return (
      <li className={`rounded-xl border px-3 py-2 ${na ? 'border-slate-200 bg-slate-50 opacity-60' : 'border-teal-200 bg-teal-50/50'}`}>
        <div className="flex items-center gap-3">
          <input
            type="checkbox"
            aria-label={`${it.label} ada`}
            className="h-5 w-5 shrink-0 accent-teal-600"
            checked={ada}
            disabled={busy || na || r.auto}
            onChange={() => onStatus('belum')}
          />
          <button type="button" aria-expanded={false} onClick={() => setExpanded(true)} className="flex min-w-0 flex-1 items-center gap-2 text-left">
            <span className={`min-w-0 flex-1 truncate text-sm font-semibold ${na ? 'text-slate-400 line-through' : 'text-slate-700'}`}>
              {it.code ? <span className="mr-1.5 font-mono text-xs font-medium text-slate-500">{it.code}</span> : null}
              {it.label}
            </span>
            <span className="max-w-[45%] shrink-0 truncate text-[11px] font-semibold tabular-nums text-slate-500">
              {right}
              {note !== '' && !na ? ' · catatan' : ''}
            </span>
          </button>
        </div>
      </li>
    );
  }
  const formShown = !r.auto && (manual === 'ada' || manual === 'menyusul' || note !== '' || more);
  return (
    <li className={`rounded-xl border p-3 ${formShown ? 'md:col-span-2' : ''} ${ada ? 'border-teal-200 bg-teal-50/50' : later ? 'border-amber-300 bg-amber-50/60' : 'border-slate-200 bg-white'} ${na ? 'opacity-60' : ''}`}>
      <div className="flex items-start gap-3">
        <input
          type="checkbox"
          aria-label={`${it.label} ada`}
          className="mt-0.5 h-5 w-5 shrink-0 accent-teal-600"
          checked={ada}
          disabled={busy || na || r.auto}
          onChange={() => change(ada ? 'belum' : 'ada')}
        />
        <div className="min-w-0 flex-1">
          <p className={`text-sm font-semibold ${na ? 'text-slate-400 line-through' : 'text-slate-900'}`}>
            {it.code ? <span className="mr-1.5 font-mono text-xs font-medium text-slate-500">{it.code}</span> : null}
            {it.label}
          </p>
          {hint && <p className="mt-0.5 text-xs text-slate-500">{hint}</p>}
          <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px]">
            {showInterimBadge && it.interim && <span className="rounded-full bg-teal-100 px-2 py-0.5 font-bold text-teal-800">Wajib Interim</span>}
            {later && <span className="rounded-full bg-amber-200 px-2 py-0.5 font-bold text-amber-900">Menyusul</span>}
            {detail && !eligible && row?.pihak && <span className="rounded-full bg-slate-100 px-2 py-0.5 font-semibold text-slate-700">{row.pihak}</span>}
            {due && dueSt === 'terlambat' && <span className="rounded-full bg-red-100 px-2 py-0.5 font-bold text-red-800">Terlambat {Math.abs(daysBetween(today, due))} hari</span>}
            {due && dueSt !== 'terlambat' && <span className={`rounded-full px-2 py-0.5 font-semibold ${dueSt === 'segera' ? 'bg-amber-100 text-amber-900' : 'bg-slate-100 text-slate-600'}`}>Target {fmtDate(due)}</span>}
            {detail && row?.rev && <span className="rounded-full bg-slate-100 px-2 py-0.5 font-semibold text-slate-700">{row.rev}</span>}
            {link && (
              <a href={link} target="_blank" rel="noopener noreferrer" className="rounded-full border border-teal-300 bg-white px-2 py-0.5 font-semibold text-teal-800 underline print:no-underline">
                Buka tautan ↗
              </a>
            )}
            {eligible && (
              <button type="button" onClick={() => setExpanded(false)} className="rounded border border-slate-300 bg-white px-2 py-0.5 font-semibold text-slate-700 print:hidden">
                ▲ Ringkas
              </button>
            )}
            {detail && !r.auto && (
              <button type="button" aria-expanded={more} onClick={() => setMore((v) => !v)} className="font-semibold text-teal-700 underline print:hidden">
                {more ? 'Tutup rincian' : hasExtra ? 'Rincian' : 'Tambah rincian'}
              </button>
            )}
          </div>
        </div>
        <label className="shrink-0 print:hidden">
          <span className="sr-only">Status {it.label}</span>
          <select
            className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs font-semibold text-slate-700 disabled:opacity-50"
            value={manual}
            disabled={busy}
            onChange={(e) => change(e.target.value as DocStatus)}
          >
            <option value="belum">{DOC_STATUS_LABEL.belum}</option>
            <option value="ada">{DOC_STATUS_LABEL.ada}</option>
            {(canDefer(it) || manual === 'menyusul') && <option value="menyusul">{DOC_STATUS_LABEL.menyusul}</option>}
            <option value="tidak_ada">{DOC_STATUS_LABEL.tidak_ada}</option>
          </select>
        </label>
      </div>
      {!r.auto && (manual === 'ada' || manual === 'menyusul' || note !== '' || more) && (
        <div className="mt-2 grid gap-2 pl-8 sm:grid-cols-2">
          {manual === 'ada' && (
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-slate-600">Tanggal diterima</span>
              <DateInput className={INPUT} value={row?.recv_date ?? ''} onChange={onDate} />
            </label>
          )}
          {more && manual !== 'ada' && manual !== 'tidak_ada' && (
            <>
              <label className="block">
                <span className="mb-1 block text-xs font-semibold text-slate-600">Target tanggal diterima</span>
                <DateInput className={INPUT} value={row?.due_date ?? ''} onChange={onDue} />
              </label>
              <label className="block">
                <span className="mb-1 block text-xs font-semibold text-slate-600">Penanggung jawab</span>
                <BlurInput value={row?.pihak ?? ''} disabled={busy} placeholder="mis. Galangan, Owner" list="nb-pihak" onSave={onPihak} />
              </label>
            </>
          )}
          {more && (
            <>
              <label className="block">
                <span className="mb-1 block text-xs font-semibold text-slate-600">Tautan dokumen (http/https)</span>
                <BlurInput value={row?.link ?? ''} disabled={busy} placeholder="https://..." onSave={onLink} />
              </label>
              <label className="block">
                <span className="mb-1 block text-xs font-semibold text-slate-600">Revisi</span>
                <BlurInput value={row?.rev ?? ''} disabled={busy} placeholder="mis. Rev.1" onSave={onRev} />
              </label>
            </>
          )}
          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-slate-600">{manual === 'menyusul' && !detail ? 'Catatan / target tanggal' : 'Catatan'}</span>
            <BlurInput value={note} disabled={busy} placeholder="Catatan (opsional)" onSave={onNote} />
          </label>
        </div>
      )}
    </li>
  );
}

export default function DocTracker({ projectId, projectName, vesselType, propelled, tipe, loadLine, onBack, onOpenMaterial, onSetLoadLine }: Props) {
  const [rows, setRows] = useState<Map<string, DocRow>>(new Map());
  const [matRows, setMatRows] = useState<Map<string, { status: MatStatus }> | null>(null);
  const [interimDone, setInterimDone] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [err, setErr] = useState('');
  // kunci butir yang sedang disimpan (bisa banyak sekaligus pada aksi massal)
  const [busyKeys, setBusyKeys] = useState<ReadonlySet<string>>(new Set());
  const [selectMode, setSelectMode] = useState(false);
  const [picked, setPicked] = useState<ReadonlySet<string>>(new Set());
  const [bulkBusy, setBulkBusy] = useState(false);
  const [notice, setNotice] = useState('');
  // kolom rincian (SQL nb_doc_detail) sudah ada di database?
  const [detail, setDetail] = useState(false);
  const [bulkPihak, setBulkPihak] = useState('');
  const [bulkDue, setBulkDue] = useState('');
  const today = useMemo(() => todayIso(), []);
  const [llBusy, setLlBusy] = useState(false);
  // fase yang dipilih pengguna; null = ikuti otomatis (Interim selama masih kurang, sesudah itu Permanent)
  const [phasePick, setPhasePick] = useState<Phase | null>(null);
  const [view, setView] = useState<DocView>('perlu');
  const [q, setQ] = useState('');
  // butir yang diubah selama sesi ini: tetap tampil di "Perlu tindakan" sampai halaman dimuat ulang
  const [touched, setTouched] = useState<ReadonlySet<string>>(new Set());
  const [printing, setPrinting] = useState(false);
  const [copyText, setCopyText] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  // false bila kolom version belum ada di database: simpan dengan cara lama (tanpa cek edit bersamaan)
  const versioned = useRef(true);

  const load = useCallback(async () => {
    if (!supabase) return;
    setErr('');
    const sb = supabase;
    // kolom rincian baru ada setelah SQL nb_doc_detail dijalankan: bila belum, baca tanpa kolom itu dan sembunyikan fiturnya
    const readDocs = async () => {
      const kc = sb as unknown as KeyedClient;
      const full = await selectKeyed(kc, 'nb_doc_status', `item_key,status,recv_date,note,${DOC_DETAIL_COLS}`, projectId);
      if (!full.error) return { ...full, detail: true };
      if (!/column|link|rev\b|pihak|due_date/i.test(full.error.message)) return { ...full, detail: false };
      return { ...(await selectKeyed(kc, 'nb_doc_status', 'item_key,status,recv_date,note', projectId)), detail: false };
    };
    const [dc, mt, st] = await Promise.all([
      readDocs(),
      sb.from('nb_material_status').select('item_key,status').eq('project_id', projectId),
      sb.from('nb_stage_status').select('item_key,status').eq('project_id', projectId).eq('item_key', 'certificate.interim').maybeSingle(),
    ]);
    versioned.current = dc.versioned;
    setDetail(dc.detail);
    if (dc.error) {
      setErr(dc.error.message + (/relation|does not exist/i.test(dc.error.message) ? ' (sudah menjalankan SQL nb_doc_status?)' : ''));
      setLoaded(true);
      return;
    }
    setRows(new Map(((dc.data ?? []) as DocRow[]).map((r) => [r.item_key, r] as [string, DocRow])));
    // pelacak material dan status Interim hanya memperkaya tampilan; bila gagal dibaca, butir turunan tampil Belum
    setMatRows(mt.error ? null : new Map(((mt.data ?? []) as { item_key: string; status: MatStatus }[]).map((r) => [r.item_key, { status: r.status }] as [string, { status: MatStatus }])));
    setInterimDone(!st.error && (st.data as { status?: string } | null)?.status === 'selesai');
    setLoaded(true);
  }, [projectId]);

  useEffect(() => {
    load();
  }, [load]);

  const ctx: CertCtx = useMemo(() => ({ vesselType, propelled, loadLine, tipe }), [vesselType, propelled, loadLine, tipe]);
  const sum = useMemo(() => summarizeCert(ctx, { docRows: rows, matRows, interimDone }), [ctx, rows, matRows, interimDone]);
  const group = formGroupOf(vesselType);

  const phase: Phase = phasePick ?? defaultPhase(sum);
  const inPhase = useMemo(() => phaseItems(sum, phase), [sum, phase]);
  const needCount = useMemo(() => inPhase.filter(isMissing).length, [inPhase]);
  const shown = useMemo(() => visibleDocs(sum, phase, view, q, touched), [sum, phase, view, q, touched]);
  const autoList = shown.filter((r) => r.auto);
  const manualList = shown.filter((r) => !r.auto);
  const searching = q.trim() !== '';
  // dokumen yang disembunyikan oleh tampilan "Perlu tindakan" (sudah Ada atau N/A)
  const hiddenDone = view === 'perlu' ? inPhase.filter((r) => !isMissing(r) && !touched.has(r.item.key)).length : 0;

  const markBusy = (key: string, on: boolean) =>
    setBusyKeys((cur) => {
      const n = new Set(cur);
      if (on) n.add(key);
      else n.delete(key);
      return n;
    });

  /**
   * Menyimpan satu butir. Tampilan diperbarui lebih dulu (optimistik) dan dikembalikan bila simpanan gagal.
   * Mengembalikan pesan galat ('' bila berhasil). quiet = pesan tidak ditampilkan (dipakai aksi massal yang merangkum sendiri).
   */
  const save = async (it: Resolved['item'], patch: Patch, quiet = false): Promise<string> => {
    if (!supabase) return 'Supabase belum dikonfigurasi.';
    const prev = rows.get(it.key);
    const next: DocRow = {
      item_key: it.key,
      status: prev?.status ?? 'belum',
      recv_date: prev?.recv_date ?? null,
      note: prev?.note ?? null,
      link: prev?.link ?? null,
      rev: prev?.rev ?? null,
      pihak: prev?.pihak ?? null,
      due_date: prev?.due_date ?? null,
      ...patch,
    };
    markBusy(it.key, true);
    if (!quiet) setErr('');
    setRows((m) => new Map(m).set(it.key, { ...next, version: prev?.version }));
    // baris sudah ada: cek version; belum ada: insert; kolom version belum ada: cara lama
    const ver = !versioned.current ? undefined : prev ? prev.version : null;
    const values: Record<string, unknown> = {
      status: next.status,
      recv_date: next.recv_date,
      note: next.note,
      updated_at: new Date().toISOString(),
    };
    // kolom rincian hanya dikirim bila sudah ada di database
    if (detail) Object.assign(values, { link: next.link ?? null, rev: next.rev ?? null, pihak: next.pihak ?? null, due_date: next.due_date ?? null });
    const r = await saveKeyedRow(supabase as unknown as KeyedClient, 'nb_doc_status', projectId, it.key, ver, values);
    markBusy(it.key, false);
    if (r.status !== 'ok') {
      // kembalikan ke keadaan sebelum diubah
      setRows((m) => {
        const n = new Map(m);
        if (prev) n.set(it.key, prev);
        else n.delete(it.key);
        return n;
      });
      if (!quiet) {
        if (r.status === 'conflict') await load(); // tampilkan data terbaru dulu, lalu pesannya
        setErr(r.message);
      }
      return r.message;
    }
    setRows((m) => new Map(m).set(it.key, { ...next, version: r.version }));
    return '';
  };

  const setStatus = (it: Resolved['item'], status: DocStatus) => {
    const prev = rows.get(it.key);
    setTouched((t) => new Set(t).add(it.key));
    setNotice('');
    save(it, { status, recv_date: status === 'ada' ? prev?.recv_date ?? todayIso() : null });
  };

  const toggleNa = (r: Resolved) => setStatus(r.item, r.status === 'tidak_ada' ? 'belum' : 'tidak_ada');

  const togglePick = (keys: string[]) =>
    setPicked((cur) => {
      const n = new Set(cur);
      const all = keys.every((k) => n.has(k));
      keys.forEach((k) => (all ? n.delete(k) : n.add(k)));
      return n;
    });

  const leaveSelect = () => {
    setSelectMode(false);
    setPicked(new Set());
  };

  /** Menyimpan banyak butir bergelombang (BULK_CHUNK sekaligus). Mengembalikan nama butir yang gagal. */
  const runSaves = async (changes: { item: Resolved['item']; patch: Patch }[]): Promise<string[]> => {
    setTouched((t) => {
      const n = new Set(t);
      changes.forEach((c) => n.add(c.item.key));
      return n;
    });
    const failed: string[] = [];
    for (let i = 0; i < changes.length; i += BULK_CHUNK) {
      const part = changes.slice(i, i + BULK_CHUNK);
      const res = await Promise.all(part.map((c) => save(c.item, c.patch, true)));
      res.forEach((m, j) => {
        if (m) failed.push(part[j].item.code ?? part[j].item.label);
      });
    }
    return failed;
  };

  /** Akhir aksi massal: laporkan yang gagal (dan muat ulang), atau bersihkan pilihan dan tampilkan ringkasan. */
  const finishBulk = async (failed: string[], total: number, okText: string) => {
    setBulkBusy(false);
    if (failed.length > 0) {
      await load(); // tampilkan data terbaru, lalu pesannya
      setErr(`${failed.length} dari ${total} dokumen gagal disimpan (${failed.slice(0, 3).join(', ')}${failed.length > 3 ? ', dst.' : ''}). Tampilan dimuat ulang; ulangi untuk yang gagal.`);
      return;
    }
    setPicked(new Set());
    setNotice(okText);
  };

  const applyBulk = async (status: DocStatus) => {
    const chosen = sum.items.filter((r) => picked.has(r.item.key));
    const plan = planBulk(chosen, status, rows, todayIso());
    setNotice('');
    setErr('');
    if (plan.changes.length === 0) {
      setNotice(plan.skipped > 0 ? `Tidak ada yang diubah: ${plan.skipped} dokumen tidak bisa diberi status ${DOC_STATUS_LABEL[status]}.` : 'Tidak ada yang berubah: semua sudah berstatus itu.');
      return;
    }
    setBulkBusy(true);
    const failed = await runSaves(plan.changes.map((c) => ({ item: c.item, patch: { status: c.status, recv_date: c.recv_date } })));
    const extra = [plan.skipped > 0 ? `${plan.skipped} dilewati` : '', plan.unchanged > 0 ? `${plan.unchanged} sudah berstatus itu` : ''].filter(Boolean).join(', ');
    await finishBulk(failed, plan.changes.length, `${plan.changes.length} dokumen diubah menjadi ${DOC_STATUS_LABEL[status]}${extra ? ` (${extra})` : ''}.`);
  };

  /** Mengatur penanggung jawab atau target tanggal untuk yang dipilih (hanya dokumen yang masih kurang). */
  const applyBulkMeta = async (patch: { pihak: string | null } | { due_date: string | null }) => {
    const label = 'pihak' in patch ? 'penanggung jawab' : 'target tanggal';
    const plan = planBulkMeta(sum.items.filter((r) => picked.has(r.item.key)), patch, rows);
    setNotice('');
    setErr('');
    if (plan.changes.length === 0) {
      setNotice(plan.skipped > 0 ? `Tidak ada yang diubah: ${label} hanya untuk dokumen yang masih kurang (${plan.skipped} dilewati).` : `Tidak ada yang berubah: ${label} sudah sama.`);
      return;
    }
    setBulkBusy(true);
    const failed = await runSaves(plan.changes.map((r) => ({ item: r.item, patch })));
    const extra = [plan.skipped > 0 ? `${plan.skipped} dilewati karena sudah Ada / N/A / otomatis` : '', plan.unchanged > 0 ? `${plan.unchanged} sudah sama` : ''].filter(Boolean).join(', ');
    await finishBulk(failed, plan.changes.length, `${plan.changes.length} dokumen: ${label} diatur${extra ? ` (${extra})` : ''}.`);
  };

  const saveLink = (it: Resolved['item'], v: string) => {
    const t = v.trim();
    if (t === '') return save(it, { link: null });
    const l = safeLink(t);
    if (!l) {
      setErr('Tautan harus berupa alamat lengkap yang diawali http:// atau https://.');
      return Promise.resolve('');
    }
    return save(it, { link: l });
  };

  const doExport = () => downloadText(`dokumen-${phase}-${slugName(projectName)}-${exportStamp()}.csv`, 'text/csv', docsToCSV(projectName, phase, inPhase, rows));

  const changeLoadLine = async (v: boolean) => {
    if (v === loadLine) return;
    setLlBusy(true);
    setErr('');
    const m = await onSetLoadLine(v);
    setLlBusy(false);
    if (m) setErr(m);
  };

  const print = () => {
    // bagian yang terlipat tidak tercetak: buka semua dulu, lalu cetak
    setPrinting(true);
    setTimeout(() => {
      window.print();
      setPrinting(false);
    }, 60);
  };

  const copy = async () => {
    const text = missingListText(projectName, sum, rows);
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setCopyText(null);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // clipboard ditolak browser: tampilkan teksnya supaya bisa disalin manual
      setCopyText(text);
    }
  };

  return (
    <main className="mx-auto max-w-3xl px-3 py-6 sm:px-4 sm:py-8 md:max-w-5xl">
      <div className="print:hidden">
        <Button size="sm" onClick={onBack}>← Tahapan</Button>
      </div>
      <p className="mt-4 text-xs font-semibold uppercase tracking-widest text-teal-700">Dokumen sertifikasi</p>
      <h1 className="mt-1 text-xl font-extrabold text-slate-900">{projectName}</h1>
      <p className="mt-1 text-sm text-slate-600">
        Centang sekali: dokumen Interim otomatis ikut terhitung di Permanent. Yang tidak berlaku untuk kapal ini ditandai N/A.
      </p>

      {err && <p className="mt-4 rounded-xl border border-red-300 bg-red-50 p-3 text-sm text-red-800">{err}</p>}

      {!loaded ? (
        <p className="mt-4 text-sm text-slate-500">Memuat…</p>
      ) : (
        <>
          <div className="sticky top-0 z-20 -mx-3 mt-3 border-b border-slate-200 bg-white/95 px-3 py-2 backdrop-blur sm:-mx-4 sm:px-4 print:static print:border-0">
            <div className="grid grid-cols-2 gap-2">
              <PhaseTab title="Interim" p={sum.interim} selected={phase === 'interim'} onSelect={() => setPhasePick('interim')} />
              <PhaseTab title="Permanent" p={sum.permanent} selected={phase === 'permanent'} onSelect={() => setPhasePick('permanent')} />
            </div>
          </div>

          <p className="mt-2 text-xs text-slate-500">
            {phase === 'interim'
              ? 'Dokumen yang wajib ada sebelum Interim certificate.'
              : 'Semua dokumen yang berlaku, termasuk dokumen Interim. Dokumen yang boleh menyusul bisa ditandai Menyusul dan diserahkan bersama laporan lengkap.'}
          </p>

          <div className="mt-3 flex flex-wrap items-center gap-2 print:hidden">
            <Chip selected={view === 'perlu'} onClick={() => setView('perlu')}>Perlu tindakan ({needCount})</Chip>
            <Chip selected={view === 'semua'} onClick={() => setView('semua')}>Semua ({inPhase.length})</Chip>
            <Button size="sm" className="ml-auto" variant={selectMode ? 'primary' : 'secondary'} onClick={() => (selectMode ? leaveSelect() : setSelectMode(true))}>
              {selectMode ? 'Selesai memilih' : 'Pilih beberapa'}
            </Button>
          </div>
          <div className="mt-2 flex flex-wrap gap-2 print:hidden">
            <Button size="sm" onClick={copy}>{copied ? 'Tersalin' : 'Salin daftar kekurangan'}</Button>
            <Button size="sm" onClick={doExport}>Ekspor CSV (Excel)</Button>
            <Button size="sm" onClick={print}>Cetak / PDF</Button>
          </div>
          {notice !== '' && <p role="status" className="mt-2 rounded-lg border border-teal-200 bg-teal-50 px-3 py-2 text-xs font-semibold text-teal-900">{notice}</p>}
          <input className={`${INPUT} mt-2 print:hidden`} placeholder="Cari dokumen (mis. F21.2.35, ITP, keel)" aria-label="Cari dokumen" value={q} onChange={(e) => setQ(e.target.value)} />
          {copyText !== null && (
            <textarea readOnly className={`${INPUT} mt-2 h-40 font-mono text-xs`} value={copyText} onFocus={(e) => e.currentTarget.select()} />
          )}

          {shown.length === 0 ? (
            <div className="mt-4 rounded-2xl border border-dashed border-slate-300 p-5 text-center text-sm text-slate-500">
              <p>
                {searching
                  ? 'Tidak ada dokumen yang cocok dengan pencarian.'
                  : view === 'perlu'
                    ? `Semua dokumen ${phase === 'interim' ? 'Interim' : 'Permanent'} sudah lengkap.`
                    : 'Tidak ada dokumen.'}
              </p>
              {view === 'perlu' && !searching && inPhase.length > 0 && (
                <Button size="sm" className="mt-3 print:hidden" onClick={() => setView('semua')}>Lihat semua ({inPhase.length})</Button>
              )}
            </div>
          ) : (
            <>
              {autoList.length > 0 && <AutoStrip list={autoList} busy={busyKeys} onNa={toggleNa} onOpenMaterial={onOpenMaterial} />}
              <div className="mt-4 space-y-3">
                {SECTION_ORDER.map((sec) => {
                  const list = manualList.filter((r) => r.item.section === sec);
                  if (list.length === 0) return null;
                  const all = inPhase.filter((r) => r.item.section === sec && r.status !== 'tidak_ada');
                  const done = all.filter((r) => r.status === 'ada').length;
                  const kurang = all.length - done;
                  return (
                    <Fold
                      key={`${sec}-${phase}-${view}-${searching}-${selectMode}`}
                      title={SECTION_TITLE[sec]}
                      open={printing || searching || selectMode || kurang > 0 || list.some((r) => touched.has(r.item.key))}
                      right={<span className={`text-xs font-bold tabular-nums ${kurang > 0 ? 'text-amber-900' : 'text-teal-700'}`}>{done}/{all.length}</span>}
                    >
                      {selectMode && (
                        <div className="mb-2">
                          <Button size="sm" onClick={() => togglePick(list.map((r) => r.item.key))}>
                            {list.every((r) => picked.has(r.item.key)) ? 'Batal pilih seksi ini' : `Pilih semua di seksi ini (${list.length})`}
                          </Button>
                        </div>
                      )}
                      <ul className="grid gap-2 md:grid-cols-2 md:items-start">
                        {list.map((r) => (
                          <DocItemRow
                            key={r.item.key}
                            r={r}
                            row={rows.get(r.item.key)}
                            busy={busyKeys.has(r.item.key)}
                            showInterimBadge={phase === 'permanent'}
                            selectMode={selectMode}
                            selected={picked.has(r.item.key)}
                            onToggleSelect={() => togglePick([r.item.key])}
                            detail={detail}
                            today={today}
                            onLink={(v) => saveLink(r.item, v)}
                            onRev={(v) => save(r.item, { rev: v === '' ? null : v })}
                            onPihak={(v) => save(r.item, { pihak: v === '' ? null : v })}
                            onDue={(iso) => save(r.item, { due_date: iso === '' ? null : iso })}
                            onStatus={(s) => setStatus(r.item, s)}
                            onDate={(iso) => save(r.item, { recv_date: iso === '' ? null : iso })}
                            onNote={(v) => save(r.item, { note: v === '' ? null : v })}
                          />
                        ))}
                      </ul>
                    </Fold>
                  );
                })}
              </div>
              {selectMode && (
                <div className="sticky bottom-16 z-30 mt-3 rounded-xl border border-teal-300 bg-white p-3 shadow-lg md:bottom-3 print:hidden">
                  <p className="text-xs font-bold text-slate-800">
                    {picked.size} dokumen dipilih{bulkBusy ? ' (menyimpan…)' : ''}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <Button size="sm" variant="primary" disabled={picked.size === 0 || bulkBusy} onClick={() => applyBulk('ada')}>Tandai Ada</Button>
                    <Button size="sm" variant="warn" disabled={picked.size === 0 || bulkBusy} onClick={() => applyBulk('menyusul')}>Menyusul</Button>
                    <Button size="sm" disabled={picked.size === 0 || bulkBusy} onClick={() => applyBulk('tidak_ada')}>N/A</Button>
                    <Button size="sm" disabled={picked.size === 0 || bulkBusy} onClick={() => applyBulk('belum')}>Kembalikan ke Belum</Button>
                    <Button size="sm" className="ml-auto" disabled={bulkBusy} onClick={leaveSelect}>Batal</Button>
                  </div>
                  {detail && (
                    <div className="mt-2 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-2">
                      <div className="w-48">
                        <input className={INPUT} list="nb-pihak" aria-label="Penanggung jawab untuk yang dipilih" placeholder="Penanggung jawab" value={bulkPihak} onChange={(e) => setBulkPihak(e.target.value)} />
                      </div>
                      <Button size="sm" disabled={picked.size === 0 || bulkBusy} onClick={() => applyBulkMeta({ pihak: bulkPihak.trim() === '' ? null : bulkPihak.trim() })}>
                        {bulkPihak.trim() === '' ? 'Kosongkan pihak' : 'Atur pihak'}
                      </Button>
                      <div className="w-40">
                        <DateInput className={INPUT} value={bulkDue} onChange={setBulkDue} />
                      </div>
                      <Button size="sm" disabled={picked.size === 0 || bulkBusy} onClick={() => applyBulkMeta({ due_date: bulkDue === '' ? null : bulkDue })}>
                        {bulkDue === '' ? 'Kosongkan target' : 'Atur target'}
                      </Button>
                    </div>
                  )}
                </div>
              )}
            </>
          )}

          {hiddenDone > 0 && !searching && (
            <p className="mt-3 text-center text-xs text-slate-500 print:hidden">
              {hiddenDone} dokumen sudah lengkap atau N/A disembunyikan.{' '}
              <button type="button" className="font-semibold text-teal-700 underline" onClick={() => setView('semua')}>Tampilkan</button>
            </p>
          )}

          {detail && (
            <datalist id="nb-pihak">
              {PIHAK_SUGGEST.map((n) => (
                <option key={n} value={n} />
              ))}
            </datalist>
          )}

          <details className="mt-5 rounded-xl border border-slate-200 bg-white p-3 text-sm print:hidden">
            <summary className="cursor-pointer text-xs font-bold text-slate-700">Pengaturan dokumen: load line dan grup form</summary>
            <div className="mt-3">
              <span className="mb-1 block text-xs font-semibold text-slate-600">Permohonan load line</span>
              <div className="flex flex-wrap gap-2">
                <Chip selected={!loadLine} disabled={llBusy} onClick={() => changeLoadLine(false)}>Tidak ada</Chip>
                <Chip selected={loadLine} disabled={llBusy} onClick={() => changeLoadLine(true)}>Ada permohonan load line</Chip>
              </div>
              <p className="mt-1.5 text-xs text-slate-500">
                {loadLine ? 'Form F23 (statutory, load line) serta BA tanda garis muat dan bukti PNBP ikut diwajibkan.' : 'Form F23 serta BA tanda garis muat dan bukti PNBP disembunyikan.'}
              </p>
              <p className="mt-2 text-xs text-slate-500">
                {group ? FORM_GROUP_LABEL[group] : 'Jenis kapal ini tidak punya grup form tambahan di standar PKBB: hanya form utama yang dihitung.'}
                {sum.hidden > 0 ? ` ${sum.hidden} dokumen tidak berlaku (load line, penggerak, atau tipe material) dan disembunyikan.` : ''}
              </p>
              {!detail && (
                <p className="mt-2 rounded-lg border border-amber-300 bg-amber-50 p-2 text-xs text-amber-900">
                  Tautan dokumen, revisi, penanggung jawab, dan target tanggal aktif setelah SQL nb_doc_detail dijalankan.
                </p>
              )}
            </div>
          </details>
        </>
      )}
    </main>
  );
}
