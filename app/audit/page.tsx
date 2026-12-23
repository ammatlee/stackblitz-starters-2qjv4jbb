'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../components/AuthProvider';
import AuditView from '../../components/audit/AuditView';
import type { AuditRow } from '../../lib/audit';

import { Button } from '../../components/Controls';
const PAGE = 100;

export default function AuditPage() {
  const { user, configured, isAdmin } = useAuth();
  const [rows, setRows] = useState<AuditRow[] | null>(null);
  const [limit, setLimit] = useState(PAGE);
  const [vessel, setVessel] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  // ?vessel=<id> dari tombol "Riwayat perubahan" di Class Validity
  useEffect(() => {
    setVessel(new URLSearchParams(window.location.search).get('vessel') ?? '');
  }, []);

  const load = useCallback(async () => {
    if (!supabase || !user) return;
    setBusy(true);
    setErr('');
    let q = supabase.from('audit_log').select('*').order('at', { ascending: false }).limit(limit);
    if (vessel) q = q.eq('vessel_id', vessel);
    const r = await q;
    if (r.error) {
      setErr(/audit_log/.test(r.error.message) ? 'Tabel riwayat belum ada. Jalankan SQL 04_audit_log.sql di Supabase dulu.' : 'Gagal memuat riwayat: ' + r.error.message);
      setBusy(false);
      return;
    }
    setRows((r.data ?? []) as unknown as AuditRow[]);
    setBusy(false);
  }, [user, limit, vessel]);

  useEffect(() => {
    load();
  }, [load]);

  const filterName = vessel && rows && rows.length > 0 ? rows[0].vessel_name ?? undefined : undefined;

  return (
    <main className="mx-auto max-w-6xl px-4 py-7 md:px-6 md:py-9">
      <section className="relative overflow-hidden rounded-3xl bg-[#102b46] p-5 text-white shadow-lg md:p-7">
        <div className="pointer-events-none absolute -right-10 -top-16 h-56 w-56 rounded-full border-[28px] border-white/5" />
        <div className="relative flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-teal-300">Governance · Activity log</p>
            <h1 className="mt-2 text-2xl font-extrabold tracking-tight md:text-3xl">Riwayat Perubahan</h1>
            <p className="mt-2 text-sm leading-6 text-slate-200">
              {isAdmin ? 'Pantau perubahan data kapal, agenda, dan pembaruan manual dari seluruh pengguna.' : 'Tinjau perubahan pada data kapal dan agenda milikmu.'}
            </p>
          </div>
        <div className="flex gap-2">
          {vessel && (
            <Button onClick={() => setVessel('')} size="sm">
              Semua kapal
            </Button>
          )}
          {supabase && (
            <Button onClick={load} disabled={busy} size="sm">
              {busy ? 'Memuat…' : 'Muat ulang'}
            </Button>
          )}
        </div>
        </div>
      </section>

      <div className="mt-5">
        {!configured || !supabase ? (
          <p className="rounded-2xl border border-amber-300 bg-amber-50 p-5 text-sm text-amber-900">Mode demo: Supabase belum dikonfigurasi.</p>
        ) : err ? (
          <p className="rounded-2xl border border-red-300 bg-red-50 p-5 text-sm text-red-800">{err}</p>
        ) : rows === null ? (
          <p className="p-6 text-center text-sm text-slate-500">Memuat riwayat…</p>
        ) : (
          <>
            <div className="mb-3 flex items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs text-slate-600 shadow-sm">
              <span>Catatan yang dimuat</span>
              <strong className="text-base tabular-nums text-[#102b46]">{rows.length}</strong>
            </div>
            <AuditView rows={rows} vesselFilterName={filterName} isAdmin={isAdmin} userId={user?.id} />
            {rows.length >= limit && (
              <Button onClick={() => setLimit(limit + PAGE)} disabled={busy} className="mt-4 w-full">
                Muat lebih banyak
              </Button>
            )}
          </>
        )}
      </div>
    </main>
  );
}