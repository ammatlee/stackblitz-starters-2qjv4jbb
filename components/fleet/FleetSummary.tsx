'use client';

import React from 'react';
import Link from 'next/link';
import { countFleet, daysLabel, dmy } from '../../lib/fleet';
import type { Urgency } from '../../lib/fleet';
import { Button, Notice, Skeleton } from '../Controls';
import { useFleetItems } from './useFleetItems';

const URG_STYLE: Record<Urgency, string> = {
  OVERDUE: 'border-red-200 bg-red-50 text-red-700',
  'DALAM WINDOW': 'border-amber-200 bg-amber-50 text-amber-800',
  'AKAN DATANG': 'border-slate-200 bg-slate-50 text-slate-600',
};

function StatLink({ value, label, detail, tone }: { value: number; label: string; detail: string; tone: string }) {
  return (
    <Link
      href="/fleet"
      className="group rounded-xl border border-slate-200 bg-white p-3 transition hover:-translate-y-0.5 hover:border-teal-300 hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-2"
    >
      <p className={`text-2xl font-extrabold tracking-tight ${tone}`}>{value}</p>
      <p className="mt-0.5 text-xs font-semibold text-slate-800">{label}</p>
      <p className="mt-1 text-[10px] leading-4 text-slate-500">{detail}</p>
    </Link>
  );
}

/** Ringkasan armada untuk beranda: memakai hasil perhitungan yang sama dengan Dashboard Armada. */
export default function FleetSummary() {
  const { items, err, busy, load } = useFleetItems();

  return (
    <section className="mt-6 rounded-2xl border border-slate-200 bg-slate-50 p-4 sm:p-5" aria-label="Ringkasan armada">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[.14em] text-teal-700">Survey monitoring</p>
          <h2 className="mt-1 text-sm font-bold text-slate-900">Dashboard armada</h2>
          <p className="mt-1 text-xs text-slate-500">Ringkasan status dan survei yang perlu diperhatikan.</p>
        </div>
        <Link href="/fleet" className="inline-flex items-center rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-teal-700 transition hover:border-teal-300 hover:bg-teal-50">
          Buka dashboard <span className="ml-1" aria-hidden="true">→</span>
        </Link>
      </div>

      {err ? (
        <Notice tone="warn" size="xs" className="mt-3">
          <p>Ringkasan belum bisa dimuat.</p>
          <Button size="sm" className="mt-2" onClick={load} disabled={busy}>
            Coba lagi
          </Button>
        </Notice>
      ) : items === null ? (
        <div role="status" aria-busy="true" className="mt-4 space-y-3">
          <span className="sr-only">Memuat ringkasan armada…</span>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <Skeleton className="h-20" />
            <Skeleton className="h-20" />
            <Skeleton className="h-20" />
            <Skeleton className="h-20" />
          </div>
          <Skeleton className="h-4 w-2/3" />
          <Skeleton className="h-14" />
        </div>
      ) : items.length === 0 ? (
        <p className="mt-4 rounded-xl border border-dashed border-slate-300 bg-white p-4 text-sm text-slate-600">
          Belum ada kapal. Tambahkan melalui Class Validity → Kapal baru.
        </p>
      ) : (
        (() => {
          const c = countFleet(items);
          const urgent = items.filter((i) => i.next).slice(0, 3);
          return (
            <>
              <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3">
                <StatLink value={c.total} label="Total kapal" detail="Dalam daftar armada" tone="text-slate-900" />
                <StatLink value={c.overdue} label="Overdue" detail="Perlu ditindaklanjuti" tone="text-red-700" />
                <StatLink value={c.d30} label="Jatuh tempo ≤ 30 hari" detail="Prioritas dekat" tone="text-amber-700" />
                <StatLink value={c.d90} label="Jatuh tempo ≤ 90 hari" detail="Untuk perencanaan" tone="text-teal-700" />
              </div>
              <p className="mt-2 text-[10px] leading-4 text-slate-500">
                Angka menunjukkan jumlah kapal. Kategori ≤ 30 hari termasuk dalam kategori ≤ 90 hari.
              </p>

              <div className="mt-4">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <p className="text-xs font-bold uppercase tracking-wide text-slate-600">Prioritas tindak lanjut</p>
                  <Link href="/fleet" className="text-[11px] font-semibold text-teal-700 hover:underline">Lihat semua</Link>
                </div>
                {urgent.length > 0 ? (
                  <ul className="space-y-2">
                    {urgent.map((it) => {
                      const n = it.next!;
                      return (
                        <li key={it.id}>
                          <Link href="/fleet" className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5 transition hover:border-teal-300 hover:shadow-sm">
                            <span className="min-w-0 flex-1">
                              <span className="block truncate text-sm font-semibold text-slate-900">{it.name}</span>
                              <span className="mt-0.5 block text-xs text-slate-500">{n.kind} · batas {dmy(n.deadline)}</span>
                            </span>
                            <span className={`shrink-0 rounded-full border px-2.5 py-1 text-[10px] font-bold ${URG_STYLE[n.urgency]}`}>
                              {n.urgency === 'OVERDUE' ? daysLabel(n.days) : n.urgency === 'DALAM WINDOW' ? daysLabel(n.days) : `Mulai ${n.windowStart ? dmy(n.windowStart) : daysLabel(n.days)}`}
                            </span>
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                ) : (
                  <p className="rounded-xl border border-slate-200 bg-white p-3 text-sm text-slate-600">Tidak ada survei yang menunggu.</p>
                )}
              </div>
            </>
          );
        })()
      )}
    </section>
  );
}
