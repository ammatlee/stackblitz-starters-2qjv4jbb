'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { bundleHint, countFleet, daysLabel, dmy, groupFleet, isFleetItemIncomplete, matchesFilter } from '../../lib/fleet';
import type { FleetFilter, FleetItem, FleetSectionKey, Pending, Urgency } from '../../lib/fleet';
import { downloadText, exportStamp, fleetToCSV, fleetToICS } from '../../lib/fleetExport';
import { Button, Chip } from '../Controls';

const URG: Record<Urgency, { dot: string; text: string }> = {
  OVERDUE: { dot: 'bg-red-600', text: 'text-red-700' },
  'DALAM WINDOW': { dot: 'bg-amber-500', text: 'text-amber-800' },
  'AKAN DATANG': { dot: 'bg-slate-300', text: 'text-slate-600' },
};

const SEC_TONE: Record<FleetSectionKey, string> = {
  overdue: 'text-red-700',
  d30: 'text-amber-800',
  other: 'text-slate-600',
  nodata: 'text-slate-500',
};

const SUMMARY_RESET = 'list-none [&::-webkit-details-marker]:hidden';

function PendingLine({ p }: { p: Pending }) {
  const u = URG[p.urgency];
  return (
    <li className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 py-1.5 text-sm">
      <span className="font-medium text-slate-800">{p.kind}</span>
      {p.warn && <span className="basis-full text-xs font-medium text-amber-800">⚠ {p.warn}</span>}
      <span className="text-xs text-slate-600">
        {p.windowStart && p.urgency === 'AKAN DATANG' ? `mulai ${dmy(p.windowStart)} · ` : ''}batas {dmy(p.deadline)} · <span className={`font-semibold ${u.text}`}>{daysLabel(p.days)}</span>
      </span>
    </li>
  );
}

/** Satu kapal = satu baris ringkas; rincian (semua survei, peringatan, saran gabung kunjungan) muncul saat dibuka. */
function Row({ it, foreign, selected = false }: { it: FleetItem; foreign: boolean; selected?: boolean }) {
  const n = it.next;
  const u = n ? URG[n.urgency] : null;
  const hint = bundleHint(it);
  const warned = it.pending.some((p) => p.warn);
  return (
    <li id={`fleet-vessel-${it.id}`}>
      <details className="group" open={selected || undefined}>
        <summary className={`flex cursor-pointer items-center gap-3 px-3 py-2.5 hover:bg-slate-50 ${SUMMARY_RESET}`}>
          <span aria-hidden className={`h-2.5 w-2.5 shrink-0 rounded-full ${u ? u.dot : 'border border-slate-300 bg-white'}`} />
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-bold text-slate-900">
              {it.name}
              {warned && (
                <span className="ml-1.5 text-amber-700" role="img" aria-label="Ada peringatan">
                  ⚠
                </span>
              )}
            </span>
            <span className="block truncate text-xs text-slate-500">
              {foreign && <span className="font-semibold text-violet-700">Akun lain · </span>}
              {it.type || 'Jenis kapal belum diisi'} · {n ? n.kind : it.expiry ? 'Tidak ada survei menunggu' : 'Tanggal sertifikat belum diisi'}
            </span>
          </span>
          {n && u && (
            <span className="shrink-0 text-right">
              <span className="sr-only">{n.urgency}: </span>
              <span className={`block text-xs font-semibold ${u.text}`}>{daysLabel(n.days)}</span>
              <span className="block text-xs text-slate-500">{dmy(n.deadline)}</span>
            </span>
          )}
          <span aria-hidden className="shrink-0 text-xs text-slate-400 transition group-open:rotate-180">
            ▼
          </span>
        </summary>
        <div className="border-t border-slate-100 bg-slate-50/60 py-3 pl-4 pr-3 sm:pl-8">
          <div className="grid gap-2 sm:grid-cols-2">
            <div className="rounded-xl border border-slate-200 bg-white p-3">
              <p className="text-[10px] font-bold uppercase tracking-wide text-slate-500">Identitas kapal</p>
              <p className="mt-1 text-sm font-semibold text-slate-900">{it.name}</p>
              <p className="mt-0.5 text-xs text-slate-600">{it.type || 'Jenis kapal belum diisi'}</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-3">
              <p className="text-[10px] font-bold uppercase tracking-wide text-slate-500">Sertifikat klasifikasi</p>
              {it.expiry ? (
                <p className="mt-1 text-sm font-semibold text-slate-900">Berlaku sampai {dmy(it.expiry)}</p>
              ) : (
                <>
                  <p className="mt-1 text-sm font-semibold text-amber-800">Tanggal belum tersedia</p>
                  <p className="mt-0.5 text-xs text-slate-500">Lengkapi data kapal melalui Class Validity.</p>
                </>
              )}
            </div>
          </div>

          {hint.length > 0 && (
            <div className="mt-2 rounded-xl border border-sky-200 bg-sky-50 p-3">
              <p className="text-[10px] font-bold uppercase tracking-wide text-sky-800">Potensi penggabungan kunjungan</p>
              <p className="mt-1 text-xs font-medium text-sky-900">Survei berikut dapat dipertimbangkan dalam kunjungan yang sama: {hint.map((p) => p.kind).join(', ')}.</p>
              <p className="mt-1 text-[10px] text-sky-700">Ini hanya saran perencanaan berdasarkan data jadwal, bukan perubahan lingkup survei.</p>
            </div>
          )}

          <div className="mt-3">
            <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
              <p className="text-[10px] font-bold uppercase tracking-wide text-slate-500">Daftar survei dan tenggat</p>
              <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-600 ring-1 ring-slate-200">{it.pending.length} agenda menunggu</span>
            </div>
            {it.pending.length > 0 ? (
              <ul className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white px-3">
                {it.pending.map((p) => (
                  <PendingLine key={p.kind} p={p} />
                ))}
              </ul>
            ) : (
              <p className="rounded-xl border border-slate-200 bg-white p-3 text-xs text-slate-600">
                {it.expiry ? 'Tidak ada survei yang menunggu berdasarkan data yang tersedia.' : 'Lengkapi tanggal sertifikat melalui Class Validity agar jadwal survei dapat ditampilkan.'}
              </p>
            )}
          </div>
        </div>
      </details>
    </li>
  );
}

export default function FleetView({ items, currentUserId, initialFilter = 'all', initialVesselId }: { items: FleetItem[]; currentUserId?: string; initialFilter?: FleetFilter | 'incomplete'; initialVesselId?: string }) {
  const [filter, setFilter] = useState<FleetFilter | 'incomplete'>('all');
  const [q, setQ] = useState('');
  useEffect(() => { setFilter(initialFilter); }, [initialFilter]);
  useEffect(() => {
    if (!initialVesselId) return;
    const timer = window.setTimeout(() => {
      document.getElementById(`fleet-vessel-${initialVesselId}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 80);
    return () => window.clearTimeout(timer);
  }, [initialVesselId, items]);
  const [sort, setSort] = useState<'urgency' | 'name' | 'nearest' | 'farthest'>('urgency');
  const counts = useMemo(() => countFleet(items), [items]);
  // Kriteria kelengkapan yang dapat dipastikan dari data Dashboard Armada:
  // tanggal sertifikat dan jenis kapal. Data teknis lain tetap dikelola di Class Validity.
  const incompleteCount = counts.noData;
  const shown = useMemo(() => {
    const s = q.trim().toLocaleLowerCase('id-ID');
    const filtered = items.filter((i) => {
      const incomplete = isFleetItemIncomplete(i);
      const matches = filter === 'incomplete' ? incomplete : matchesFilter(i, filter);
      const searchText = [i.name, i.type, ...i.pending.map((p) => p.kind)].join(' ').toLocaleLowerCase('id-ID');
      return matches && (!s || searchText.includes(s));
    });
    return [...filtered].sort((a, b) => {
      if (sort === 'name') return a.name.localeCompare(b.name, 'id');
      if (sort === 'nearest' || sort === 'farthest') {
        if (!a.next && !b.next) return a.name.localeCompare(b.name, 'id');
        if (!a.next) return 1;
        if (!b.next) return -1;
        const delta = a.next.deadline.getTime() - b.next.deadline.getTime();
        return (sort === 'nearest' ? delta : -delta) || a.name.localeCompare(b.name, 'id');
      }
      // Urgensi: overdue, dalam window, akan datang; data tanpa jadwal di bagian akhir.
      const rank = (it: FleetItem) => !it.next ? 3 : it.next.urgency === 'OVERDUE' ? 0 : it.next.urgency === 'DALAM WINDOW' ? 1 : 2;
      return rank(a) - rank(b) || (a.next?.deadline.getTime() ?? Number.MAX_SAFE_INTEGER) - (b.next?.deadline.getTime() ?? Number.MAX_SAFE_INTEGER) || a.name.localeCompare(b.name, 'id');
    });
  }, [items, filter, q, sort]);
  const sections = useMemo(() => groupFleet(shown), [shown]);

  const chip = (f: FleetFilter | 'incomplete', label: string, n: number) => (
    <Chip tone="dark" selected={filter === f} onClick={() => setFilter(f)}>
      {label} <span className="opacity-70">{n}</span>
    </Chip>
  );
  const exportAs = (e: React.MouseEvent<HTMLButtonElement>, name: string, mime: string, body: string) => {
    downloadText(name, mime, body);
    e.currentTarget.closest('details')?.removeAttribute('open');
  };

  return (
    <div className="space-y-5">
      <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5" aria-label="Ringkasan status armada">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Total kapal</p>
          <p className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900">{counts.total}</p>
          <p className="mt-1 text-xs text-slate-500">Dalam daftar armada</p>
        </div>
        <div className="rounded-2xl border border-red-200 bg-red-50/70 p-4 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wide text-red-700">Overdue</p>
          <p className="mt-2 text-3xl font-extrabold tracking-tight text-red-800">{counts.overdue}</p>
          <p className="mt-1 text-xs text-red-700">Perlu ditindaklanjuti</p>
        </div>
        <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wide text-amber-800">≤ 30 hari</p>
          <p className="mt-2 text-3xl font-extrabold tracking-tight text-amber-900">{counts.d30}</p>
          <p className="mt-1 text-xs text-amber-800">Masuk window survei</p>
        </div>
        <div className="rounded-2xl border border-teal-200 bg-teal-50/70 p-4 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wide text-teal-800">≤ 90 hari</p>
          <p className="mt-2 text-3xl font-extrabold tracking-tight text-teal-900">{counts.d90}</p>
          <p className="mt-1 text-xs text-teal-800">Perlu perencanaan</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">Data perlu dilengkapi</p>
          <p className="mt-2 text-3xl font-extrabold tracking-tight text-slate-800">{counts.noData}</p>
          <p className="mt-1 text-xs text-slate-600">Tanggal sertifikat atau jenis kapal belum diisi</p>
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm sm:p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-slate-900">Daftar survei armada</h2>
            <p className="mt-0.5 text-xs text-slate-500">Pilih kapal untuk melihat rincian survei dan batas waktunya.</p>
          </div>
          <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">{shown.length} dari {items.length} kapal</span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
        {chip('all', 'Semua', counts.total)}
        {chip('overdue', 'Overdue', counts.overdue)}
        {chip('d30', '≤ 30 hari', counts.d30)}
        {chip('d90', '≤ 90 hari', counts.d90)}
        {chip('incomplete', 'Data perlu dilengkapi', incompleteCount)}
      </div>

      <div className="mt-3 grid gap-2 sm:grid-cols-[minmax(0,1fr)_190px_auto]">
        <div className="relative min-w-0">
          <label htmlFor="fleet-search" className="sr-only">Cari kapal atau jenis survei</label>
          <span aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">⌕</span>
          <input
            id="fleet-search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Cari nama kapal, jenis kapal, atau survei…"
            className="w-full rounded-xl border border-slate-300 bg-white py-2 pl-9 pr-9 text-sm outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
          />
          {q && <button type="button" onClick={() => setQ('')} aria-label="Hapus pencarian" className="absolute right-3 top-1/2 -translate-y-1/2 text-lg leading-none text-slate-400 hover:text-slate-700">×</button>}
        </div>
        <div>
          <label htmlFor="fleet-sort" className="sr-only">Urutkan daftar kapal</label>
          <select id="fleet-sort" value={sort} onChange={(e) => setSort(e.target.value as typeof sort)} className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100">
            <option value="urgency">Urutkan: paling mendesak</option>
            <option value="nearest">Tenggat terdekat</option>
            <option value="farthest">Tenggat terjauh</option>
            <option value="name">Nama kapal (A–Z)</option>
          </select>
        </div>
        <details className="relative shrink-0">
          <summary className={`inline-flex cursor-pointer items-center rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 ${SUMMARY_RESET}`}>Ekspor ▾</summary>
          <div className="absolute right-0 z-10 mt-1 w-60 space-y-1 rounded-xl border border-slate-200 bg-white p-2 shadow-lg">
            <Button size="sm" className="w-full justify-start" disabled={shown.length === 0} onClick={(e) => exportAs(e, `armada-${exportStamp()}.csv`, 'text/csv', fleetToCSV(shown))}>
              Unduh CSV (Excel)
            </Button>
            <Button size="sm" className="w-full justify-start" disabled={shown.length === 0} onClick={(e) => exportAs(e, `armada-batas-survei-${exportStamp()}.ics`, 'text/calendar', fleetToICS(shown))}>
              Unduh kalender (.ics)
            </Button>
            <p className="px-1 pt-0.5 text-xs text-slate-500">Mengikuti filter dan pencarian ({shown.length} kapal).</p>
          </div>
        </details>
      </div>

      {shown.length === 0 && (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-6 text-center">
          <p className="text-sm text-slate-500">
            {items.length === 0 ? 'Belum ada kapal. Tambahkan lewat menu Class Validity → Kapal baru.' : 'Tidak ada kapal yang cocok. Coba ubah filter atau kata pencarian.'}
          </p>
          {items.length > 0 && (filter !== 'all' || q.trim()) && (
            <Button size="sm" className="mt-3" onClick={() => { setFilter('all'); setQ(''); }}>
              Hapus filter dan pencarian
            </Button>
          )}
        </div>
      )}

      {shown.length > 0 && <p className="text-[11px] text-slate-500">Menampilkan {shown.length} kapal. Filter dan pencarian juga diterapkan pada file ekspor.</p>}

      {sections.map((sec) => (
        <section key={sec.key} aria-label={sec.title}>
          <h2 className="mb-1.5 flex items-baseline gap-2 px-1 text-xs font-bold uppercase tracking-wide">
            <span className={SEC_TONE[sec.key]}>{sec.title}</span>
            <span className="font-medium text-slate-400">{sec.items.length}</span>
          </h2>
          <ul className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            {sec.items.map((it) => (
              <Row key={it.id} it={it} foreign={!!currentUserId && !!it.owner && it.owner !== currentUserId} selected={it.id === initialVesselId} />
            ))}
          </ul>
        </section>
      ))}
      </section>
    </div>
  );
}
