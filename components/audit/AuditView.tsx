'use client';

import React, { useMemo, useState } from 'react';
import { actorLabel, auditGroupPreview, describeAudit, filterAudit, fmtTime, groupAudit } from '../../lib/audit';
import type { AuditFilters, AuditGroup, AuditRow } from '../../lib/audit';

import { Notice, Chip } from '../Controls';
const OP_TONE: Record<string, string> = {
  INSERT: 'bg-emerald-100 text-emerald-800',
  UPDATE: 'bg-amber-100 text-amber-900',
  DELETE: 'bg-red-100 text-red-800',
};
const OP_DOT: Record<string, string> = { INSERT: 'bg-emerald-500', UPDATE: 'bg-amber-500', DELETE: 'bg-red-500' };
const OP_LABEL: Record<string, string> = { INSERT: 'BARU', UPDATE: 'DIUBAH', DELETE: 'DIHAPUS' };
const LINE_CAP = 3;
const SUMMARY_RESET = 'list-none [&::-webkit-details-marker]:hidden';

type Viewer = { isAdmin: boolean; userId?: string | null };

/** Satu catatan di dalam kelompok: judul, pelaku, dan perubahan (3 baris pertama, sisanya lewat tombol). */
function Entry({ r, viewer, showTime }: { r: AuditRow; viewer: Viewer; showTime: boolean }) {
  const [all, setAll] = useState(false);
  const d = describeAudit(r);
  const lines = all ? d.lines : d.lines.slice(0, LINE_CAP);
  const hidden = d.lines.length - LINE_CAP;
  return (
    <div className="py-2">
      <p className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
        <span className={`rounded-full px-2 py-0.5 font-semibold ${OP_TONE[r.op] ?? 'bg-slate-100 text-slate-700'}`}>{OP_LABEL[r.op] ?? r.op}</span>
        <span className="font-semibold text-slate-800">{d.title}</span>
        <span className="text-slate-500">
          {showTime ? `${fmtTime(r.at)} · ` : ''}
          {actorLabel(r, viewer)}
        </span>
      </p>
      {lines.length > 0 && (
        <ul className="mt-1 space-y-0.5 text-xs text-slate-700">
          {lines.map((l, i) => (
            <li key={i}>
              <span className="text-slate-500">{l.label}:</span>{' '}
              {l.from !== undefined ? (
                <>
                  <span className="text-red-700 line-through decoration-red-300">{l.from}</span> <span aria-hidden>→</span> <span className="font-semibold text-emerald-800">{l.to}</span>
                </>
              ) : (
                <span className="font-medium">{l.to}</span>
              )}
            </li>
          ))}
        </ul>
      )}
      {hidden > 0 && (
        <button type="button" onClick={() => setAll(!all)} className="mt-1 text-xs font-semibold text-teal-700 hover:underline">
          {all ? 'Ringkas' : `Lihat ${hidden} lainnya`}
        </button>
      )}
    </div>
  );
}

/** Satu kelompok (kapal + pelaku yang sama, berdekatan waktunya) = satu baris; rinciannya muncul saat dibuka. */
function GroupRow({ g, viewer }: { g: AuditGroup; viewer: Viewer }) {
  const first = g.rows[0];
  const many = g.rows.length > 1;
  const sameOp = g.rows.every((r) => r.op === first.op);
  return (
    <li>
      <details className="group">
        <summary className={`flex cursor-pointer items-start gap-3 px-3 py-2.5 hover:bg-slate-50 ${SUMMARY_RESET}`}>
          <span aria-hidden className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${sameOp ? OP_DOT[first.op] ?? 'bg-slate-400' : 'bg-slate-400'}`} />
          <span className="min-w-0 flex-1">
            <span className="flex items-center gap-2">
              <span className="truncate text-sm font-bold text-slate-900">{first.vessel_name ?? '(kapal tidak diketahui)'}</span>
              {many && <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-700">{g.rows.length} perubahan</span>}
            </span>
            <span className="block truncate text-xs text-slate-600">{auditGroupPreview(g.rows)}</span>
          </span>
          <span className="shrink-0 pt-0.5 text-xs text-slate-500">{fmtTime(first.at)}</span>
          <span aria-hidden className="shrink-0 pt-0.5 text-xs text-slate-400 transition group-open:rotate-180">
            ▼
          </span>
        </summary>
        <div className="divide-y divide-slate-100 border-t border-slate-100 py-1 pl-8 pr-3">
          {g.rows.map((r) => (
            <Entry key={r.id} r={r} viewer={viewer} showTime={many} />
          ))}
        </div>
      </details>
    </li>
  );
}

export default function AuditView({ rows, vesselFilterName, isAdmin = false, userId }: { rows: AuditRow[]; vesselFilterName?: string; isAdmin?: boolean; userId?: string | null }) {
  const [q, setQ] = useState('');
  const [kind, setKind] = useState<NonNullable<AuditFilters['kind']>>('all');
  const [op, setOp] = useState<NonNullable<AuditFilters['op']>>('all');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const viewer: Viewer = { isAdmin, userId };

  const shown = useMemo(() => filterAudit(rows, { q, kind, op, from, to, isAdmin }), [rows, q, kind, op, from, to, isAdmin]);
  const days = useMemo(() => groupAudit(shown), [shown]);
  const extraActive = op !== 'all' || !!from || !!to;

  const chip = (k: typeof kind, label: string) => (
    <Chip tone="dark" selected={kind === k} onClick={() => setKind(k)}>
      {label}
    </Chip>
  );
  const opChip = (k: typeof op, label: string) => (
    <Chip tone="dark" selected={op === k} onClick={() => setOp(k)}>
      {label}
    </Chip>
  );

  return (
    <div className="space-y-4">
      {vesselFilterName && <Notice tone="success" size="xs">Menampilkan riwayat untuk kapal: <b>{vesselFilterName}</b></Notice>}
      <div className="flex flex-wrap gap-2 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
        {chip('all', 'Semua')}
        {chip('vessels', 'Data kapal')}
        {chip('agendas', 'Agenda')}
        {chip('vessel_events', 'Pembaruan manual')}
      </div>
      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder={isAdmin ? 'Cari nama kapal atau email pelaku…' : 'Cari nama kapal…'}
        className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm shadow-sm outline-none transition focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
      />
      <details className="rounded-2xl border border-slate-200 bg-white shadow-sm">
        <summary className={`cursor-pointer px-3 py-2 text-xs font-semibold text-slate-700 ${SUMMARY_RESET}`}>
          Filter aksi &amp; tanggal{extraActive ? ' · aktif' : ''}
        </summary>
        <div className="space-y-2 border-t border-slate-100 p-3">
          <div className="flex flex-wrap gap-2">
            {opChip('all', 'Semua aksi')}
            {opChip('INSERT', 'Baru')}
            {opChip('UPDATE', 'Diubah')}
            {opChip('DELETE', 'Dihapus')}
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-600">
            <label className="flex items-center gap-2">
              Dari
              <input type="date" value={from} max={to || undefined} onChange={(e) => setFrom(e.target.value)} className="rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs outline-none focus:border-teal-500" />
            </label>
            <label className="flex items-center gap-2">
              Sampai
              <input type="date" value={to} min={from || undefined} onChange={(e) => setTo(e.target.value)} className="rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs outline-none focus:border-teal-500" />
            </label>
            {extraActive && (
              <button
                type="button"
                onClick={() => {
                  setOp('all');
                  setFrom('');
                  setTo('');
                }}
                className="font-semibold text-teal-700 hover:underline"
              >
                Atur ulang
              </button>
            )}
          </div>
        </div>
      </details>

      {rows.length > 0 && (
        <p className="px-1 text-xs text-slate-500">
          {shown.length} catatan{shown.length !== rows.length ? ` dari ${rows.length} yang dimuat` : ''}
        </p>
      )}

      {shown.length === 0 && (
        <p className="rounded-2xl border border-dashed border-slate-300 bg-white p-6 text-center text-sm text-slate-500">
          {rows.length === 0 ? 'Belum ada perubahan tercatat. Riwayat mulai terisi setelah SQL 04 dijalankan dan data diubah.' : 'Tidak ada catatan yang cocok.'}
        </p>
      )}

      {days.map((day) => (
        <section key={day.key} aria-label={day.label}>
          <h2 className="mb-2 flex items-baseline gap-2 px-1 text-xs font-bold uppercase tracking-[0.12em] text-slate-500">
            {day.label}
            <span className="font-medium normal-case text-slate-400">{day.count} perubahan</span>
          </h2>
          <ul className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            {day.groups.map((g) => (
              <GroupRow key={g.id} g={g} viewer={viewer} />
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
