'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { fmtDateId } from '../../lib/dateFmt';
import { supabase } from '../../lib/supabase';
import { Button, Chip } from '../Controls';
import { useDialog } from '../DialogProvider';
import DateInput from '../DateInput';
import { saveKeyedRow, selectKeyed } from '../../lib/rowLock';
import type { KeyedClient } from '../../lib/rowLock';
import { REQ_LABEL, SEA_GROUPS, criteriaOf, evalMeasure, isMandatory, measureRule, parseMeasure, summarizeSeaTrial, contractRuleNote } from '../../lib/newbuildingSeaTrial';
import type { Req, SeaResolved, SeaRow, SeaStatus } from '../../lib/newbuildingSeaTrial';
import CriteriaFold from './CriteriaFold';
import FindingPhotos from './FindingPhotos';
import { EVIDENCE_STORE, evidenceRef, groupEvidence } from '../../lib/newbuildingPhotos';
import type { PhotoPhase } from '../../lib/newbuildingPhotos';
import { BlurInput, INPUT } from './fields';
import { todayIso } from '../../lib/todayIso';
import { countMandatory, normalizeReason, saveUntilFailure, seaNaRow, seaNaTargets, stoppedText } from '../../lib/bulkActions';

type Props = {
  projectId: string;
  projectName: string;
  propelled: boolean;
  onBack: () => void;
};

type Filter = 'semua' | 'wajib' | 'belum';
type Patch = Partial<Omit<SeaRow, 'item_key'>>;

const REQ_TONE: Record<Req, string> = {
  class: 'bg-teal-600 text-white',
  statutory: 'bg-indigo-100 text-indigo-800',
  recommended: 'bg-slate-100 text-slate-600',
  proc: 'bg-amber-100 text-amber-900',
};

const fmtNum = (n: number) => String(n).replace('.', ',');

function SeaItemRow({
  r,
  busy,
  open,
  onToggle,
  projectId,
  photos,
  onPhotos,
  onStatus,
  onDate,
  onValue,
  onNote,
}: {
  r: SeaResolved;
  busy: boolean;
  open: boolean;
  onToggle: () => void;
  projectId: string;
  /** Foto bukti item ini; null = tabel foto bukti belum bisa dibaca (bagian foto disembunyikan). */
  photos: { phase: PhotoPhase }[] | null;
  onPhotos: (rows: { phase: PhotoPhase }[]) => void;
  onStatus: (s: SeaStatus) => void;
  onDate: (iso: string) => void;
  onValue: (v: string) => void;
  onNote: (v: string) => void;
}) {
  const it = r.item;
  const done = r.status === 'selesai';
  const na = r.status === 'tidak_ada';
  const note = r.row?.note ?? '';
  const value = r.row?.value ?? null;
  const verdict = evalMeasure(it, value);
  const rule = it.measure ? measureRule(it.measure) : null;
  const needReason = na && isMandatory(it) && !it.ifAny && note.trim() === '';
  const crit = criteriaOf(it);
  const mainReq = (['class', 'proc', 'statutory', 'recommended'] as Req[]).find((q) => it.req.includes(q));
  const otherReq = it.req.filter((q) => q !== mainReq);
  const [more, setMore] = useState(false);
  // baris ringkas: satu keterangan saja di kanan
  const summary = na
    ? 'N/A'
    : [
        value != null && it.measure ? `${fmtNum(value)} ${it.measure.unit}` : '',
        done ? fmtDateId(r.row?.done_date) : '',
        !done && value == null && rule ? rule : '',
        note !== '' ? 'catatan' : '',
        photos && photos.length > 0 ? `📷 ${photos.length}` : '',
      ]
        .filter(Boolean)
        .join(' · ');
  return (
    <li className={`rounded-lg border ${open ? 'p-3' : 'px-3 py-2'} ${done ? 'border-teal-200 bg-teal-50/50' : 'border-slate-200 bg-white'} ${na ? 'opacity-70' : ''}`}>
      <div className="flex items-center gap-3">
        <input
          type="checkbox"
          aria-label={`${it.label} selesai`}
          className="h-5 w-5 shrink-0 accent-teal-600"
          checked={done}
          disabled={busy || na}
          onChange={() => onStatus(done ? 'belum' : 'selesai')}
        />
        <button type="button" aria-expanded={open} onClick={onToggle} className="flex min-w-0 flex-1 items-center gap-2 text-left">
          <span className={`min-w-0 flex-1 text-sm font-semibold ${open ? '' : 'line-clamp-2'} ${na ? 'text-slate-400 line-through' : 'text-slate-900'}`}>
            {it.no ? <span className="mr-1.5 font-mono text-xs font-medium text-slate-500">{it.no}</span> : null}
            {it.label}
          </span>
          {verdict === 'luar' && !na && <span className="shrink-0 rounded-full bg-red-100 px-2 py-0.5 text-[11px] font-bold text-red-800">Di luar acuan</span>}
          {needReason && <span className="shrink-0 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-900">Isi alasan</span>}
          {!open && summary !== '' && <span className="shrink-0 text-[11px] font-semibold tabular-nums text-slate-500">{summary}</span>}
          <span aria-hidden="true" className="shrink-0 text-slate-400 print:hidden">{open ? '▴' : '▾'}</span>
        </button>
      </div>

      {open && (
        <>
          <div className="mt-2 flex flex-wrap items-center gap-1.5 pl-8 text-[11px]">
            {mainReq && <span className={`rounded-full px-2 py-0.5 font-bold ${REQ_TONE[mainReq]}`}>{REQ_LABEL[mainReq]}</span>}
            {it.ifAny && <span className="rounded-full bg-slate-100 px-2 py-0.5 font-semibold text-slate-600">Jika ada</span>}
            <button type="button" aria-expanded={more} onClick={() => setMore((v) => !v)} className="font-semibold text-teal-700 print:hidden">
              {more ? 'Tutup acuan' : 'Acuan dan kriteria'}
            </button>
            <button
              type="button"
              disabled={busy}
              title="Tandai tidak berlaku untuk kapal ini"
              onClick={() => onStatus(na ? 'belum' : 'tidak_ada')}
              className={`ml-auto rounded border px-2 py-0.5 font-semibold print:hidden ${na ? 'border-slate-400 bg-slate-200 text-slate-700' : 'border-slate-200 text-slate-500 hover:bg-slate-100'}`}
            >
              N/A
            </button>
          </div>
          {more && (
            <div className="mt-1 pl-8">
              {otherReq.length > 0 && <p className="text-[11px] text-slate-500">Juga: {otherReq.map((q) => REQ_LABEL[q]).join(', ')}</p>}
              {it.hint && <p className="text-xs text-slate-500">{it.hint}</p>}
              <p className="text-[11px] text-slate-400">{it.ref}</p>
            </div>
          )}
      {more && crit && <CriteriaFold set={crit} bare />}

      {!na && it.measure && (
        <div className="mt-2 pl-8">
          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-slate-600">
              {it.measure.label} ({it.measure.unit}){rule ? `, acuan ${rule}` : ''}
            </span>
            <BlurInput value={value == null ? '' : fmtNum(value)} disabled={busy} placeholder="Angka hasil ukur" inputMode="decimal" onSave={onValue} />
          </label>
          {verdict === 'ok' && <p className="mt-1 text-xs font-semibold text-teal-800">Sesuai acuan ({rule}).</p>}
          {verdict === 'luar' && <p className="mt-1 rounded-lg border border-red-300 bg-red-50 p-2 text-xs text-red-900">Di luar acuan ({rule}). Periksa dan putuskan bersama Surveyor/ITP; status tidak berubah otomatis.</p>}
        </div>
      )}

      {(
        <div className="mt-2 grid gap-2 pl-8 sm:grid-cols-2">
          {done && (
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-slate-600">Tanggal selesai</span>
              <DateInput className={INPUT} value={r.row?.done_date ?? ''} onChange={onDate} />
            </label>
          )}
          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-slate-600">{na ? 'Alasan N/A' : 'Catatan'}</span>
            <BlurInput value={note} disabled={busy} placeholder={na ? 'Mis. data sister ship, disetujui BKI' : 'Catatan (opsional)'} onSave={onNote} />
          </label>
        </div>
      )}
      {needReason && <p className="mt-2 pl-8 text-xs text-amber-900">N/A item wajib harus beralasan: isi catatan (mis. persetujuan BKI).</p>}
      {!na && photos && (
        <div className="pl-8 print:hidden">
          <FindingPhotos projectId={projectId} findingId={evidenceRef('seatrial', it.key)} defaultPhase="bukti" store={EVIDENCE_STORE} disabled={busy} known={photos} onChange={onPhotos} />
        </div>
      )}
        </>
      )}
    </li>
  );
}

export default function SeaTrialTracker({ projectId, projectName, propelled, onBack }: Props) {
  const [rows, setRows] = useState<Map<string, SeaRow>>(new Map());
  const [loaded, setLoaded] = useState(false);
  const [err, setErr] = useState('');
  const [busyKey, setBusyKey] = useState('');
  const [bulkBusy, setBulkBusy] = useState(false);
  // foto bukti per rujukan item; null = tabel nb_evidence_photos belum ada (fitur foto disembunyikan)
  const [photoMap, setPhotoMap] = useState<Record<string, { phase: PhotoPhase }[]> | null>(null);
  const { prompt } = useDialog();
  const [filter, setFilter] = useState<Filter>('wajib');
  // false bila kolom version belum ada di database: simpan dengan cara lama (tanpa cek edit bersamaan)
  const versioned = useRef(true);
  // pilihan buka/tutup per grup; bila belum dipilih: terbuka selama masih ada item yang belum selesai
  const [openG, setOpenG] = useState<Record<string, boolean>>({});
  // hanya satu item terbuka pada satu waktu
  const [openKey, setOpenKey] = useState<string | null>(null);
  // undefined = kolom contract_date belum ada atau gagal dibaca (kotak tanggal kontrak disembunyikan)
  const [contract, setContract] = useState<string | null | undefined>(undefined);

  const load = useCallback(async () => {
    if (!supabase) return;
    setErr('');
    const r = await selectKeyed(supabase as unknown as KeyedClient, 'nb_seatrial_status', 'item_key,status,done_date,value,note', projectId);
    versioned.current = r.versioned;
    if (r.error) {
      setErr(r.error.message + (/relation|does not exist/i.test(r.error.message) ? ' (sudah menjalankan SQL nb_seatrial_status?)' : ''));
      setLoaded(true);
      return;
    }
    const list = (r.data as SeaRow[]).map((x) => ({ ...x, value: x.value == null ? null : Number(x.value) }));
    setRows(new Map(list.map((x) => [x.item_key, x] as [string, SeaRow])));
    // jumlah foto bukti per item (hanya baris, tanpa tautan foto); bila tabelnya belum ada, pelacak tetap jalan tanpa foto
    const ph = await supabase.from('nb_evidence_photos').select('ref,phase').eq('project_id', projectId).like('ref', 'seatrial:%');
    setPhotoMap(ph.error ? null : groupEvidence((ph.data ?? []) as { ref: string; phase: PhotoPhase }[]));
    const pr = await supabase.from('nb_projects').select('contract_date').eq('id', projectId).maybeSingle();
    setContract(pr.error || !pr.data ? undefined : ((pr.data as { contract_date: string | null }).contract_date ?? null));
    setLoaded(true);
  }, [projectId]);

  useEffect(() => {
    load();
  }, [load]);

  const sum = useMemo(() => summarizeSeaTrial(rows), [rows]);

  const shown = useMemo(
    () =>
      sum.items.filter((r) => {
        if (filter === 'wajib') return isMandatory(r.item) && r.status === 'belum';
        if (filter === 'belum') return r.status === 'belum';
        return true;
      }),
    [sum, filter],
  );

  // hanya grup pertama yang masih punya item belum selesai yang terbuka otomatis (accordion)
  const firstOpenKey = useMemo(
    () =>
      SEA_GROUPS.find((g) => {
        if (!shown.some((r) => r.item.group === g.key)) return false;
        return sum.items.some((r) => r.item.group === g.key && r.status === 'belum');
      })?.key,
    [shown, sum],
  );

  const save = async (key: string, patch: Patch) => {
    if (!supabase) return;
    const prev = rows.get(key);
    const next: SeaRow = {
      item_key: key,
      status: prev?.status ?? 'belum',
      done_date: prev?.done_date ?? null,
      value: prev?.value ?? null,
      note: prev?.note ?? null,
      ...patch,
    };
    setBusyKey(key);
    setErr('');
    // baris sudah ada: cek version; belum ada: insert; kolom version belum ada: cara lama
    const ver = !versioned.current ? undefined : prev ? prev.version : null;
    const r = await saveKeyedRow(supabase as unknown as KeyedClient, 'nb_seatrial_status', projectId, key, ver, {
      status: next.status,
      done_date: next.done_date,
      value: next.value,
      note: next.note,
      updated_at: new Date().toISOString(),
    });
    setBusyKey('');
    if (r.status !== 'ok') {
      if (r.status === 'conflict') await load(); // tampilkan data terbaru dulu, lalu pesannya
      setErr(r.message);
      return;
    }
    setRows((m) => new Map(m).set(key, { ...next, version: r.version }));
  };

  /** Tandai N/A semua item yang BELUM diisi dalam satu grup, dengan satu alasan yang dicatat di tiap item. */
  const bulkNa = async (groupKey: string, groupTitle: string) => {
    if (!supabase || bulkBusy) return;
    const targets = seaNaTargets(sum.items, groupKey);
    if (targets.length === 0) return;
    const wajib = countMandatory(targets, isMandatory);
    const raw = await prompt({
      title: 'Tandai N/A satu grup',
      message: `${targets.length} item yang belum diisi di "${groupTitle}" akan ditandai N/A${wajib > 0 ? ` (${wajib} di antaranya item wajib Class/prosedur)` : ''}. Tulis alasannya; dicatat di tiap item:`,
      placeholder: 'Mis. kapal tidak memiliki sistem ini / disetujui BKI',
      confirmText: 'Tandai N/A',
    });
    if (raw === null) return;
    const reason = normalizeReason(raw);
    if (reason === null) {
      setErr('Alasan wajib diisi untuk menandai N/A sekaligus.');
      return;
    }
    setBulkBusy(true);
    setErr('');
    let conflict = false;
    const res = await saveUntilFailure(targets, async (t) => {
      const prev = rows.get(t.item.key);
      const next = seaNaRow(t.item, prev, reason);
      const ver = !versioned.current ? undefined : prev ? prev.version : null;
      const r = await saveKeyedRow(supabase as unknown as KeyedClient, 'nb_seatrial_status', projectId, t.item.key, ver, {
        status: next.status,
        done_date: next.done_date,
        value: next.value,
        note: next.note,
        updated_at: new Date().toISOString(),
      });
      if (r.status !== 'ok') {
        conflict = r.status === 'conflict';
        return r.message;
      }
      setRows((m) => new Map(m).set(t.item.key, { ...next, version: r.version }));
      return null;
    });
    if (res.stoppedAt) {
      if (conflict) await load();
      setErr(stoppedText(res.done, res.total, 'item', res.message));
    }
    setBulkBusy(false);
  };

  const setStatus = (key: string, status: SeaStatus) => {
    const prev = rows.get(key);
    save(key, { status, done_date: status === 'selesai' ? prev?.done_date ?? todayIso() : null });
  };

  const setValue = (key: string, v: string) => {
    if (v === '') {
      save(key, { value: null });
      return;
    }
    const n = parseMeasure(v);
    if (n === null) {
      setErr('Isi angka saja (boleh pakai koma), tanpa satuan.');
      return;
    }
    save(key, { value: n });
  };

  const saveContract = async (iso: string) => {
    if (!supabase) return;
    setErr('');
    const value = iso === '' ? null : iso;
    const r = await supabase.from('nb_projects').update({ contract_date: value }).eq('id', projectId).select('id');
    if (r.error || !r.data || r.data.length === 0) {
      setErr(r.error ? r.error.message : 'Tanggal kontrak tidak tersimpan: Anda tidak punya izin mengubah proyek ini.');
      return;
    }
    setContract(value);
  };

  if (!propelled) {
    return (
      <main className="mx-auto max-w-3xl px-3 py-6 sm:px-4 sm:py-8">
        <Button size="sm" onClick={onBack}>← Tahapan</Button>
        <p className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700">Sea trial hanya untuk kapal dengan penggerak. Proyek ini ditandai tanpa penggerak.</p>
      </main>
    );
  }

  const m = sum.mandatory;
  const complete = m.total > 0 && m.missing.length === 0;

  return (
    <main className="mx-auto max-w-3xl px-3 py-6 sm:px-4 sm:py-8 md:max-w-5xl">
      <div className="print:hidden">
        <Button size="sm" onClick={onBack}>← Tahapan</Button>
      </div>
      <p className="mt-4 text-xs font-semibold uppercase tracking-widest text-teal-700">Sea trial</p>
      <h1 className="mt-1 text-xl font-extrabold text-slate-900">{projectName}</h1>
      <p className="mt-1 text-sm text-slate-600">
        Acuan: Guidance BKI 2019. Item <b>Class</b> dan prosedur wajib; Statutory dan Recommended pelengkap. Tandai N/A bila perlengkapan tidak ada.
      </p>

      {err && <p role="alert" className="sticky top-2 z-30 mt-4 rounded-xl border border-red-300 bg-red-50 p-3 text-sm text-red-800 shadow-md">{err}</p>}

      <details className="mt-3 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700">
        <summary className="cursor-pointer font-semibold text-teal-700">Syarat kondisi sea trial (Section 1 A.3)</summary>
        <ul className="mt-2 list-disc space-y-1 pl-4">
          <li>Dilakukan setelah dock trial oleh owner atau wakilnya, semua item sudah diperiksa.</li>
          <li>Full load, laut dan cuaca setenang mungkin, perairan dalam tanpa batasan. Bila tidak bisa full load: kondisi muatan yang sesuai.</li>
          <li>Hasil uji diserahkan ke BKI sebagai sea trial record. Turning test boleh ditiadakan bila data sister ship cukup, dengan persetujuan khusus BKI.</li>
          <li>Sea trial program dari galangan diajukan ke BKI Head Office; laporannya ditandatangani Surveyor dan wakil owner.</li>
        </ul>
      </details>

      {contract !== undefined && (
        <div className="mt-3 rounded-xl border border-slate-200 bg-white p-3 text-xs text-slate-700">
          <label className="block sm:max-w-xs">
            <span className="mb-1 block font-semibold text-slate-600">Tanggal kontrak pembangunan</span>
            <DateInput className={INPUT} value={contract ?? ''} onChange={saveContract} />
          </label>
          <p className={`mt-1 ${contractRuleNote(contract).level === 'lama' ? 'font-semibold text-amber-800' : ''}`}>{contractRuleNote(contract).text}</p>
        </div>
      )}

      {!loaded ? (
        <p className="mt-4 text-sm text-slate-500">Memuat…</p>
      ) : (
        <>
          <div className="sticky top-0 z-10 -mx-3 mt-3 border-b border-slate-200 bg-white/95 px-3 py-1.5 backdrop-blur sm:-mx-4 sm:px-4 print:hidden">
            <div className="flex items-center justify-between text-xs font-bold text-slate-700">
              <span>Class dan prosedur</span>
              <span className="tabular-nums">{m.done}/{m.total}</span>
            </div>
            <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-slate-200">
              <div className="h-full bg-teal-600" style={{ width: `${m.pct}%` }} />
            </div>
          </div>

          <div className={`mt-3 rounded-xl border px-3 py-2 ${complete ? 'border-teal-300 bg-teal-50' : 'border-amber-300 bg-amber-50'}`}>
            {complete ? (
              <p className="text-xs font-semibold text-teal-800">Semua item Class dan prosedur selesai ({m.done}/{m.total}).</p>
            ) : (
              <p className="text-xs font-semibold text-amber-900">Class dan prosedur: kurang {m.missing.length} dari {m.total}. Pakai filter di bawah.</p>
            )}
            <p className="mt-0.5 text-xs text-slate-600">Statutory (di luar Class): {sum.statutory.done} dari {sum.statutory.total} selesai.</p>
            {sum.naNoReason.length > 0 && <p className="mt-0.5 text-xs text-amber-900">{sum.naNoReason.length} item wajib N/A tanpa alasan.</p>}
            {sum.outOfRange.length > 0 && <p className="mt-0.5 text-xs font-semibold text-red-800">{sum.outOfRange.length} angka ukur di luar acuan.</p>}
          </div>

          <div className="mt-3 flex flex-wrap gap-2 print:hidden">
            <Chip selected={filter === 'semua'} onClick={() => setFilter('semua')}>Semua ({sum.items.length})</Chip>
            <Chip selected={filter === 'wajib'} onClick={() => setFilter('wajib')}>Class belum ({m.missing.length})</Chip>
            <Chip selected={filter === 'belum'} onClick={() => setFilter('belum')}>Semua yang belum ({sum.items.filter((r) => r.status === 'belum').length})</Chip>
          </div>

          {shown.length === 0 ? (
            <p className="mt-4 rounded-2xl border border-dashed border-slate-300 p-5 text-center text-sm text-slate-500">Tidak ada item yang cocok.</p>
          ) : (
            SEA_GROUPS.map((g) => {
              const list = shown.filter((r) => r.item.group === g.key);
              if (list.length === 0) return null;
              const all = sum.items.filter((r) => r.item.group === g.key && r.status !== 'tidak_ada');
              const done = all.filter((r) => r.status === 'selesai').length;
              const isOpen = openG[g.key] ?? g.key === firstOpenKey;
              const pendingN = sum.items.filter((r) => r.item.group === g.key && r.status === 'belum').length;
              return (
                <section key={g.key} className="mt-4">
                  <h2>
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => setOpenG((o) => ({ ...o, [g.key]: !isOpen }))}
                      className="flex w-full items-center justify-between rounded-lg bg-slate-100 px-3 py-2 text-left text-xs font-bold uppercase tracking-widest text-slate-600"
                    >
                      <span>{isOpen ? '▾' : '▸'} {g.title}</span>
                      <span className={`tabular-nums ${done === all.length ? 'text-teal-700' : ''}`}>{done}/{all.length}</span>
                    </button>
                  </h2>
                  {isOpen && pendingN > 0 && (
                    <div className="mt-2 flex justify-end print:hidden">
                      <button
                        type="button"
                        disabled={bulkBusy}
                        onClick={() => bulkNa(g.key, g.title)}
                        className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                      >
                        {bulkBusy ? 'Menyimpan…' : `Tandai sisa ${pendingN} item N/A…`}
                      </button>
                    </div>
                  )}
                  {isOpen && <ul className="mt-2 space-y-1.5">
                    {list.map((r) => (
                      <SeaItemRow
                        key={r.item.key}
                        r={r}
                        busy={busyKey === r.item.key}
                        open={openKey === r.item.key}
                        onToggle={() => setOpenKey((k) => (k === r.item.key ? null : r.item.key))}
                        projectId={projectId}
                        photos={photoMap ? photoMap[evidenceRef('seatrial', r.item.key)] ?? [] : null}
                        onPhotos={(list) => setPhotoMap((m) => ({ ...(m ?? {}), [evidenceRef('seatrial', r.item.key)]: list }))}
                        onStatus={(s) => setStatus(r.item.key, s)}
                        onDate={(iso) => save(r.item.key, { done_date: iso === '' ? null : iso })}
                        onValue={(v) => setValue(r.item.key, v)}
                        onNote={(v) => save(r.item.key, { note: v === '' ? null : v })}
                      />
                    ))}
                  </ul>}
                </section>
              );
            })
          )}
        </>
      )}
    </main>
  );
}
