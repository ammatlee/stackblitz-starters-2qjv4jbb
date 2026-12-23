'use client';

import React from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../components/AuthProvider';
import FleetView from '../../components/fleet/FleetView';
import { useFleetItems } from '../../components/fleet/useFleetItems';
import { Button, Skeleton } from '../../components/Controls';

export default function FleetPage() {
  const { user, configured, isAdmin } = useAuth();
  const { items, err, busy, at, load } = useFleetItems();

  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-teal-700">Workspace / Survey Monitoring</p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl">Dashboard Armada</h1>
          <p className="mt-1 max-w-2xl text-sm leading-6 text-slate-600">Pantau status survei dan tenggat sertifikat kapal. Daftar di bawah diurutkan berdasarkan tingkat urgensi.</p>
        </div>
        {supabase && (
          <Button onClick={load} disabled={busy} size="sm">
            {busy ? 'Memuat…' : 'Muat ulang'}
          </Button>
        )}
      </div>
      {at && <p className="mt-1 text-xs text-slate-500">Diperbarui pukul {at}</p>}
      <div className="mt-6">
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
          <FleetView items={items} currentUserId={isAdmin ? user?.id : undefined} />
        )}
      </div>
    </main>
  );
}