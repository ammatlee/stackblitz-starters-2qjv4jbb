'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CollapseButton, CompactRow, useRowCollapse } from './CollapsibleRow';
import { fmtDateId } from '../../lib/dateFmt';
import { supabase } from '../../lib/supabase';
import { Button, Chip } from '../Controls';
import DateInput from '../DateInput';
import { saveKeyedRow, selectKeyed } from '../../lib/rowLock';
import type { KeyedClient } from '../../lib/rowLock';
import { INCLINING_ITEMS, INCL_GROUPS, evalInclMeasure, inclCriteriaOf, parseMeasure, summarizeInclining } from '../../lib/newbuildingInclining';
import type { InclResolved, InclRow, InclStatus } from '../../lib/newbuildingInclining';
import { measureRule } from '../../lib/newbuildingSeaTrial';
import CriteriaFold from './CriteriaFold';
import FindingPhotos from './FindingPhotos';
import { EVIDENCE_STORE, evidenceRef, groupEvidence } from '../../lib/newbuildingPhotos';
import type { PhotoPhase } from '../../lib/newbuildingPhotos';
import { BlurInput, INPUT } from './fields';
import { todayIso } from '../../lib/todayIso';

type Props = {
  projectId: string;
  projectName: string;
  onBack: () => void;
};

type Filter = 'semua' | 'belum';
type Patch = Partial<Omit<InclRow, 'item_key'>>;

const TABLE = 'nb_inclining_status';
const fmtNum = (n: number) => String(n).replace('.', ',');

function InclItemRow({
  r,
  busy,
  projectId,
  photos,
  onPhotos,
  onStatus,
  onDate,
  onValue,
  onNote,
}: {
  r: InclResolved;
  busy: boolean;
  projectId: string;
  /** Foto bukti item ini; null = tabel foto bukti belum bisa dibaca (bagian foto disembunyikan). */
  photos: { phase: PhotoPhase }[] | null;
  onPhotos: (rows: { phase: PhotoPhase }[]) => void;
  onStatus: (s: InclStatus) => void;
  onDate: (iso: string) => void;
  onValue: (v: string) => void;
  onNote: (v: string) => void;
}) {
  const it = r.item;
  const done = r.status === 'selesai';
  const na = r.status === 'tidak_ada';
  const note = r.row?.note ?? '';
  const value = r.row?.value ?? null;
  const verdict = evalInclMeasure(it, value);
  const rule = it.measure ? measureRule(it.measure) : null;
  const needReason = na && !it.ifAny && note.trim() === '';
  const crit = inclCriteriaOf(it);
  const [more, setMore] = useState(false);
  // item selesai / N/A ditampilkan satu baris; tetap terbuka bila masih ada yang perlu dilengkapi
  const col = useRowCollapse((done || na) && !needReason && verdict !== 'luar');
  const change = (st: InclStatus) => {
    col.keepOpen();
    onStatus(st);
  };
  if (col.compact) {
    const right = na ? 'N/A' : [value != null && it.measure ? `${fmtNum(value)} ${it.measure.unit}` : '', fmtDateId(r.row?.done_date)].filter(Boolean).join(' · ');
    return (
      <CompactRow
        na={na}
        onOpen={col.open}
        lead={
          <input
            type="checkbox"
            aria-label={`${it.label} selesai`}
            className="h-5 w-5 shrink-0 accent-teal-600"
            checked={done}
            disabled={busy || na}
            onChange={() => onStatus('belum')}
          />
        }
        label={
          <>
            <span className="mr-1.5 font-mono text-xs font-medium text-slate-500">{it.no}</span>
            {it.label}
          </>
        }
        right={`${right}${note !== '' && !na ? ' · catatan' : ''}${photos && photos.length > 0 && !na ? ` · 📷 ${photos.length}` : ''}`}
      />
    );
  }
  const photoCount = photos?.length ?? 0;
  const open = more || needReason;
  return (
    <li className={`rounded-xl border px-2.5 py-2 ${done ? 'border-teal-200 bg-teal-50/50' : 'border-slate-200 bg-white'} ${na ? 'opacity-70' : ''}`}>
      <div className="flex items-start gap-2.5">
        <input
          type="checkbox"
          aria-label={`${it.label} selesai`}
          className="mt-0.5 h-5 w-5 shrink-0 accent-teal-600"
          checked={done}
          disabled={busy || na}
          onChange={() => change(done ? 'belum' : 'selesai')}
        />
        <button type="button" aria-expanded={open} onClick={() => setMore((v) => !v)} className="min-w-0 flex-1 text-left">
          <span className={`text-sm font-semibold leading-snug ${na ? 'text-slate-400 line-through' : 'text-slate-900'}`}>
            <span className="mr-1.5 font-mono text-xs font-medium text-slate-500">{it.no}</span>
            {it.label}
          </span>
          <span className="ml-1.5 whitespace-nowrap text-[11px] font-normal text-slate-500">
            {it.ifAny ? 'jika ada · ' : ''}
            {photoCount > 0 ? `📷 ${photoCount} · ` : ''}
            {note !== '' && !open ? 'catatan · ' : ''}
            <span className="font-semibold text-teal-700 print:hidden">{open ? 'tutup' : 'detail'}</span>
          </span>
        </button>
        {col.canCollapse && <CollapseButton small onClick={col.collapse} />}
        <button
          type="button"
          disabled={busy}
          title="Tandai tidak berlaku untuk kapal ini"
          onClick={() => change(na ? 'belum' : 'tidak_ada')}
          className={`shrink-0 rounded border px-1.5 py-0.5 text-[11px] font-semibold print:hidden ${na ? 'border-slate-400 bg-slate-200 text-slate-700' : 'border-slate-200 text-slate-500 hover:bg-slate-100'}`}
        >
          N/A
        </button>
      </div>

      {!na && it.measure && (
        <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 pl-7">
          <span className="text-[11px] font-semibold text-slate-600">
            {it.measure.label} ({it.measure.unit}){rule ? `, acuan ${rule}` : ''}
          </span>
          <div className="w-28">
            <BlurInput value={value == null ? '' : fmtNum(value)} disabled={busy} placeholder="Hasil" inputMode="decimal" onSave={onValue} />
          </div>
          {verdict === 'ok' && <span className="text-[11px] font-semibold text-teal-800">Sesuai</span>}
        </div>
      )}
      {verdict === 'luar' && <p className="mt-1.5 ml-7 rounded-lg border border-red-300 bg-red-50 px-2 py-1 text-xs text-red-900">Di luar acuan R-31 ({rule}). Putuskan bersama Surveyor; status tidak berubah otomatis.</p>}
      {needReason && <p className="mt-1.5 pl-7 text-xs text-amber-900">N/A harus beralasan: isi catatan (mis. persetujuan BKI).</p>}

      {open && (
        <div className="mt-2 space-y-2 border-t border-slate-100 pt-2 pl-7">
          {(it.hint || it.ref) && (
            <div>
              {it.hint && <p className="text-xs text-slate-500">{it.hint}</p>}
              <p className="text-[11px] text-slate-400">{it.ref}</p>
            </div>
          )}
          {crit && <CriteriaFold set={crit} bare />}
          <div className="grid gap-2 sm:grid-cols-2">
            {done && (
              <label className="block">
                <span className="mb-1 block text-xs font-semibold text-slate-600">Tanggal selesai</span>
                <DateInput className={INPUT} value={r.row?.done_date ?? ''} onChange={onDate} />
              </label>
            )}
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-slate-600">{na ? 'Alasan N/A' : 'Catatan'}</span>
              <BlurInput value={note} disabled={busy} placeholder={na ? 'Mis. diganti prosedur setara, disetujui BKI' : 'Catatan (opsional)'} onSave={onNote} />
            </label>
          </div>
          {!na && photos && (
            <div className="print:hidden">
              <FindingPhotos projectId={projectId} findingId={evidenceRef('inclining', it.key)} defaultPhase="bukti" store={EVIDENCE_STORE} disabled={busy} known={photos} onChange={onPhotos} />
            </div>
          )}
        </div>
      )}
    </li>
  );
}

export default function IncliningTracker({ projectId, projectName, onBack }: Props) {
  const [rows, setRows] = useState<Map<string, InclRow>>(new Map());
  const [loaded, setLoaded] = useState(false);
  const [err, setErr] = useState('');
  const [busyKey, setBusyKey] = useState('');
  // foto bukti per rujukan item; null = tabel nb_evidence_photos belum ada (fitur foto disembunyikan)
  const [photoMap, setPhotoMap] = useState<Record<string, { phase: PhotoPhase }[]> | null>(null);
  const [filter, setFilter] = useState<Filter>('belum');
  // false bila kolom version belum ada di database: simpan dengan cara lama (tanpa cek edit bersamaan)
  const versioned = useRef(true);
  // pilihan buka/tutup per grup; bila belum dipilih: terbuka selama masih ada item yang belum selesai
  const [openG, setOpenG] = useState<Record<string, boolean>>({});

  const load = useCallback(async () => {
    if (!supabase) return;
    setErr('');
    const r = await selectKeyed(supabase as unknown as KeyedClient, TABLE, 'item_key,status,done_date,value,note', projectId);
    versioned.current = r.versioned;
    if (r.error) {
      setErr(r.error.message + (/relation|does not exist/i.test(r.error.message) ? ' (sudah menjalankan SQL nb_inclining_status?)' : ''));
      setLoaded(true);
      return;
    }
    const list = (r.data as InclRow[]).map((x) => ({ ...x, value: x.value == null ? null : Number(x.value) }));
    setRows(new Map(list.map((x) => [x.item_key, x] as [string, InclRow])));
    // jumlah foto bukti per item; bila tabelnya belum ada, pelacak tetap jalan tanpa foto
    const ph = await supabase.from('nb_evidence_photos').select('ref,phase').eq('project_id', projectId).like('ref', 'inclining:%');
    setPhotoMap(ph.error ? null : groupEvidence((ph.data ?? []) as { ref: string; phase: PhotoPhase }[]));
    setLoaded(true);
  }, [projectId]);

  useEffect(() => {
    load();
  }, [load]);

  const sum = useMemo(() => summarizeInclining(rows), [rows]);

  const shown = useMemo(() => sum.items.filter((r) => (filter === 'belum' ? r.status === 'belum' : true)), [sum, filter]);

  // hanya grup pertama yang masih punya item belum selesai yang terbuka otomatis (accordion)
  const firstOpenKey = useMemo(
    () => INCL_GROUPS.find((g) => shown.some((r) => r.item.group === g.key) && sum.items.some((r) => r.item.group === g.key && r.status === 'belum'))?.key,
    [shown, sum],
  );

  const save = async (key: string, patch: Patch) => {
    if (!supabase) return;
    const prev = rows.get(key);
    const next: InclRow = {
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
    const r = await saveKeyedRow(supabase as unknown as KeyedClient, TABLE, projectId, key, ver, {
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

  const setStatus = (key: string, status: InclStatus) => {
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

  const p = sum.progress;
  const complete = p.total > 0 && p.missing.length === 0;

  return (
    <main className="mx-auto max-w-3xl px-3 py-6 sm:px-4 sm:py-8 md:max-w-5xl">
      <div className="print:hidden">
        <Button size="sm" onClick={onBack}>← Tahapan</Button>
      </div>
      <p className="mt-4 text-xs font-semibold uppercase tracking-widest text-teal-700">Inclining test</p>
      <h1 className="mt-1 text-xl font-extrabold text-slate-900">{projectName}</h1>
      <p className="mt-1 text-sm text-slate-600">
        Acuan: BKI R-31 Recommended procedure for inclining test. Tujuannya menentukan berat lightship dan koordinat titik beratnya. Tandai N/A bila butir tidak berlaku.
      </p>

      {err && <p role="alert" className="sticky top-2 z-30 mt-4 rounded-xl border border-red-300 bg-red-50 p-3 text-sm text-red-800 shadow-md">{err}</p>}

      <details className="mt-3 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700">
        <summary className="cursor-pointer font-semibold text-teal-700">Ketentuan umum R-31</summary>
        <ul className="mt-2 list-disc space-y-1 pl-4">
          <li>Prosedur ini rekomendasi. Persyaratan alternatif yang setara boleh diterima; penerimaannya di tangan BKI dan, bila uji untuk syarat statutori, juga Flag.</li>
          <li>Prosedur DETAILED GUIDANCE FOR THE CONDUCT OF AN INCLINING TEST di Annex 1 IS Code 2008 dianggap setara.</li>
          <li>Bila Surveyor BKI diminta hadir, ia memastikan uji sesuai prosedur dan semua pengukuran dasar dan data tercatat benar.</li>
          <li>Instruksi uji diserahkan ke BKI sebelum uji; laporan dan analisis diserahkan ke BKI sebagai dasar persetujuan informasi stabilitas.</li>
        </ul>
      </details>

      {!loaded ? (
        <p className="mt-4 text-sm text-slate-500">Memuat…</p>
      ) : (
        <>
          <div className="sticky top-0 z-10 -mx-3 mt-3 border-b border-slate-200 bg-white/95 px-3 py-1.5 backdrop-blur sm:-mx-4 sm:px-4 print:hidden">
            <div className="flex items-center justify-between text-xs font-bold text-slate-700">
              <span>Butir prosedur</span>
              <span className="tabular-nums">{p.done}/{p.total}</span>
            </div>
            <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-slate-200">
              <div className="h-full bg-teal-600" style={{ width: `${p.pct}%` }} />
            </div>
          </div>

          <div className={`mt-3 rounded-xl border px-3 py-2 ${complete ? 'border-teal-300 bg-teal-50' : 'border-amber-300 bg-amber-50'}`}>
            {complete ? (
              <p className="text-xs font-semibold text-teal-800">Semua butir selesai ({p.done}/{p.total}).</p>
            ) : (
              <p className="text-xs font-semibold text-amber-900">Kurang {p.missing.length} dari {p.total} butir. Pakai filter di bawah.</p>
            )}
            {sum.naNoReason.length > 0 && <p className="mt-0.5 text-xs text-amber-900">{sum.naNoReason.length} butir N/A tanpa alasan.</p>}
            {sum.outOfRange.length > 0 && <p className="mt-0.5 text-xs font-semibold text-red-800">{sum.outOfRange.length} angka ukur di luar acuan: {sum.outOfRange.map((i) => i.measure?.label ?? i.label).join(', ')}.</p>}
          </div>

          <div className="mt-3 flex flex-wrap gap-2 print:hidden">
            <Chip selected={filter === 'semua'} onClick={() => setFilter('semua')}>Semua ({sum.items.length})</Chip>
            <Chip selected={filter === 'belum'} onClick={() => setFilter('belum')}>Belum ({sum.items.filter((r) => r.status === 'belum').length})</Chip>
          </div>

          {shown.length === 0 ? (
            <p className="mt-4 rounded-2xl border border-dashed border-slate-300 p-5 text-center text-sm text-slate-500">Tidak ada butir yang cocok.</p>
          ) : (
            INCL_GROUPS.map((g) => {
              const list = shown.filter((r) => r.item.group === g.key);
              if (list.length === 0) return null;
              const all = sum.items.filter((r) => r.item.group === g.key && r.status !== 'tidak_ada');
              const done = all.filter((r) => r.status === 'selesai').length;
              const isOpen = openG[g.key] ?? g.key === firstOpenKey;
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
                  {isOpen && (
                    <ul className="mt-2 grid gap-2 md:grid-cols-2 md:items-start">
                      {list.map((r) => (
                        <InclItemRow
                          key={r.item.key}
                          r={r}
                          busy={busyKey === r.item.key}
                          projectId={projectId}
                          photos={photoMap ? photoMap[evidenceRef('inclining', r.item.key)] ?? [] : null}
                          onPhotos={(l) => setPhotoMap((m) => ({ ...(m ?? {}), [evidenceRef('inclining', r.item.key)]: l }))}
                          onStatus={(s) => setStatus(r.item.key, s)}
                          onDate={(iso) => save(r.item.key, { done_date: iso === '' ? null : iso })}
                          onValue={(v) => setValue(r.item.key, v)}
                          onNote={(v) => save(r.item.key, { note: v === '' ? null : v })}
                        />
                      ))}
                    </ul>
                  )}
                </section>
              );
            })
          )}
          <p className="mt-6 text-[11px] text-slate-400">{INCLINING_ITEMS.length} butir dari R-31 (6 halaman). Hanya pencatatan dan pengingat; tidak mengubah status Tahapan.</p>
        </>
      )}
    </main>
  );
}
