'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '../lib/supabase';
import { useAuth } from './AuthProvider';
import { fetchAllRows } from '../lib/fetchAll';

const REPORT_DAYS = 7;
type AgendaRow = {
  agenda_no: string | null;
  inspection_completion: string | null;
  data: { reportDone?: unknown; compDate?: unknown } | null;
  vessels: { name?: string | null } | { name?: string | null }[] | null;
};
type FollowUp = { vessel: string; agenda: string; completion: string; due: string; days: number };

const pad = (n: number) => String(n).padStart(2, '0');
const formatDate = (value: string) => value.split('-').reverse().join('.');
function getDaysUntil(due: string) {
  const [y, m, d] = due.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  const today = new Date();
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  return Math.round((date.getTime() - start.getTime()) / 86400000);
}
function vesselNameOf(row: AgendaRow) {
  const vessel = Array.isArray(row.vessels) ? row.vessels[0] : row.vessels;
  return vessel?.name?.trim() || 'Nama kapal tidak tersedia';
}

export default function ReportFollowUpPanel() {
  const { user, configured, approved } = useAuth();
  const [items, setItems] = useState<FollowUp[] | null>(null);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      if (!supabase || !user || !configured || !approved) {
        setItems([]);
        setError('');
        return;
      }
      setItems(null);
      setError('');
      const result = await fetchAllRows((from, to) =>
        supabase!
          .from('agendas')
          .select('agenda_no,inspection_completion,data,vessels(name)')
          .eq('owner', user.id)
          .eq('finished', true)
          .order('inspection_completion', { ascending: true })
          .range(from, to)
      );
      if (cancelled) return;
      if (result.error) {
        setError(result.error.message);
        setItems([]);
        return;
      }

      const rows = result.data as AgendaRow[];
      const followUps = rows.flatMap((row) => {
        const reportDone = typeof row.data?.reportDone === 'string' ? row.data.reportDone : '';
        if (reportDone) return [];
        const completion = typeof row.inspection_completion === 'string' && row.inspection_completion
          ? row.inspection_completion
          : typeof row.data?.compDate === 'string' ? row.data.compDate : '';
        if (!/^\\d{4}-\\d{2}-\\d{2}$/.test(completion)) return [];
        const [y, m, d] = completion.split('-').map(Number);
        const dueDate = new Date(y, m - 1, d + REPORT_DAYS);
        const due = `${dueDate.getFullYear()}-${pad(dueDate.getMonth() + 1)}-${pad(dueDate.getDate())}`;
        return [{
          vessel: vesselNameOf(row),
          agenda: row.agenda_no || '—',
          completion,
          due,
          days: getDaysUntil(due),
        }];
      });
      followUps.sort((a, b) => a.days - b.days || a.vessel.localeCompare(b.vessel));
      setItems(followUps);
    }

    void load();
    return () => { cancelled = true; };
  }, [user, configured, approved, retry]);

  if (!configured || !user || !approved) return null;

  const overdue = items?.filter((x) => x.days < 0).length ?? 0;
  const urgent = items?.filter((x) => x.days >= 0 && x.days <= 3).length ?? 0;
  const upcoming = items?.filter((x) => x.days > 3).length ?? 0;
  const visible = (items ?? []).slice(0, 5);

  return (
    <section className="mt-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5" aria-label="Tindak lanjut laporan survei">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[.14em] text-teal-700">Follow-up</p>
          <h2 className="mt-1 text-sm font-bold text-slate-900">Tindak lanjut laporan survei</h2>
          <p className="mt-1 text-xs text-slate-500">Agenda yang sudah di-Finish dan tanggal laporan belum diisi.</p>
        </div>
        <Link href="/class-validity" className="text-xs font-semibold text-teal-700 hover:underline">Buka Class Validity →</Link>
      </div>

      {error ? (
        <div className="mt-3 rounded-xl bg-amber-50 p-3 text-xs text-amber-900">
          <p>Data tindak lanjut belum bisa dimuat.</p>
          <button type="button" className="mt-2 font-semibold underline" onClick={() => setRetry((v) => v + 1)}>Coba lagi</button>
        </div>
      ) : items === null ? (
        <p className="mt-3 text-xs text-slate-500" role="status">Memuat agenda laporan…</p>
      ) : (
        <>
          <div className="mt-4 grid grid-cols-3 gap-2">
            <div className="rounded-lg border border-red-100 bg-red-50/70 px-3 py-2">
              <p className="text-lg font-bold text-red-800">{overdue}</p>
              <p className="text-[11px] font-medium text-red-700">Terlambat</p>
            </div>
            <div className="rounded-lg border border-amber-100 bg-amber-50/70 px-3 py-2">
              <p className="text-lg font-bold text-amber-900">{urgent}</p>
              <p className="text-[11px] font-medium text-amber-800">Batas ≤ 3 hari</p>
            </div>
            <div className="rounded-lg border border-sky-100 bg-sky-50/70 px-3 py-2">
              <p className="text-lg font-bold text-sky-900">{upcoming}</p>
              <p className="text-[11px] font-medium text-sky-800">Masih tersedia</p>
            </div>
          </div>
          {visible.length ? (
            <ul className="mt-3 divide-y divide-slate-100">
              {visible.map((item, index) => (
                <li key={`${item.agenda}-${item.vessel}-${index}`} className="flex items-start justify-between gap-3 py-2">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900">{item.vessel}</p>
                    <p className="text-xs text-slate-500">Agenda {item.agenda} · selesai {formatDate(item.completion)}</p>
                    <p className="text-xs text-slate-500">Batas laporan {formatDate(item.due)}</p>
                  </div>
                  <span className={`shrink-0 rounded-full px-2 py-1 text-[10px] font-bold ${item.days < 0 ? 'bg-red-100 text-red-800' : item.days <= 3 ? 'bg-amber-100 text-amber-900' : 'bg-sky-100 text-sky-800'}`}>
                    {item.days < 0 ? `Terlambat ${Math.abs(item.days)} hari` : item.days === 0 ? 'Hari ini' : `${item.days} hari lagi`}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">Tidak ada laporan survei yang menunggu tindak lanjut.</p>
          )}
          {items.length > 5 && <p className="mt-2 text-[11px] text-slate-500">Menampilkan 5 dari {items.length} agenda yang masih menunggu laporan.</p>}
          <p className="mt-3 text-[11px] text-slate-400">Pengingat mengikuti aturan aplikasi: 7 hari kalender setelah tanggal inspeksi selesai. Agenda yang belum di-Finish tidak ditampilkan.</p>
        </>
      )}
    </section>
  );
}
