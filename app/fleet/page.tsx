'use client';

import React, { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../components/AuthProvider';
import FleetView from '../../components/fleet/FleetView';
import { useFleetItems } from '../../components/fleet/useFleetItems';
import { Button, Skeleton } from '../../components/Controls';
import PageHeader from '../../components/PageHeader';
import ReportFollowUpPanel from '../../components/ReportFollowUpPanel';
import type { FleetFilter } from '../../lib/fleet';

export default function FleetPage() {
  const { user, configured, isAdmin } = useAuth();
  const { items, err, busy, at, load } = useFleetItems();
  const [initialFilter, setInitialFilter] = useState<FleetFilter | 'incomplete'>('all');
  const [initialVesselId, setInitialVesselId] = useState('');
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const filter = params.get('filter');
    if (filter === 'all' || filter === 'overdue' || filter === 'd30' || filter === 'd90' || filter === 'incomplete') {
      setInitialFilter(filter);
    }
    setInitialVesselId(params.get('vessel') || '');
  }, []);

  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
      <PageHeader
        eyebrow="Workspace · Survey Monitoring"
        title="Dashboard Armada"
        description="Pantau status survei dan tenggat sertifikat kapal. Daftar di bawah diurutkan berdasarkan tingkat urgensi."
        action={supabase ? <Button onClick={load} disabled={busy} size="sm">{busy ? 'Memuat…' : 'Muat ulang'}</Button> : undefined}
      />
      {at && <p className="-mt-2 mb-4 text-xs text-slate-500">Diperbarui pukul {at}</p>}
      <div className="mt-0">
        {!configured || !supabase ? (
          <p className="rounded-2xl border border-amber-300 bg-amber-50 p-5 text-sm text-amber-900">Mode demo: Supabase belum dikonfigurasi, jadi data kapal tidak tersedia.</p>
        ) : err ? (
          <p className="rounded-2xl border border-red-300 bg-red-50 p-5 text-sm text-red-800">{err}</p>
        ) : items === null ? (
          <div role="status" aria-busy="true" className="space-y-3">
            <span className="sr-only">Memuat data kapal…</span>
            <Skeleton className="h-8 rounded-full" />
            <Skeleton className="h-10 rounded-xl" />
            <div className="space-y-1">
              <Skeleton className="h-12 rounded-xl" />
              <Skeleton className="h-12 rounded-xl" />
              <Skeleton className="h-12 rounded-xl" />
              <Skeleton className="h-12 rounded-xl" />
            </div>
          </div>
        ) : (
          <>
            <FleetView items={items} currentUserId={isAdmin ? user?.id : undefined} initialFilter={initialFilter} initialVesselId={initialVesselId} />
            <ReportFollowUpPanel />
          </>
        )}
      </div>
    </main>
  );
}