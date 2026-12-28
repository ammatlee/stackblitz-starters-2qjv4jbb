'use client';

import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../AuthProvider';
import { buildFleet, todayUTC } from '../../lib/fleet';
import { loadFinishedAgendas } from '../../lib/agendaSummary';
import { fetchAllRows } from '../../lib/fetchAll';
import type { AgInput, EvInput, FleetItem, VesselInput } from '../../lib/fleet';

/** Memuat data armada (kapal, agenda selesai, pembaruan manual) dan menghitung status tiap kapal. */
export function useFleetItems(enabled = true) {
  const { user } = useAuth();
  const [items, setItems] = useState<FleetItem[] | null>(null);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [at, setAt] = useState('');

  const load = useCallback(async () => {
    if (!supabase || !user) return;
    setBusy(true);
    setErr('');
    const sb = supabase;
    try {
      // Query berjalan bersamaan. Jika salah satu sumber gagal, jangan menghitung dari data parsial.
      const [v, a, m] = await Promise.all([
        fetchAllRows((f, t) => sb.from('vessels').select('*').order('name').order('id').range(f, t)),
        loadFinishedAgendas(sb),
        fetchAllRows((f, t) => sb.from('vessel_events').select('*').order('id').range(f, t)),
      ]);
      const failed = v.error ? ['kapal', v.error.message] : a.error ? ['agenda selesai', a.error.message] : m.error ? ['pembaruan manual', m.error.message] : null;
      if (failed) {
        setErr(`Gagal memuat ${failed[0]}: ${failed[1]}. Angka tidak ditampilkan agar tidak menyesatkan; coba muat ulang.`);
        return;
      }
      const vessels = (v.data ?? []) as unknown as VesselInput[];
      const ags: AgInput[] = a.data;
      const mev = (m.data ?? []) as unknown as EvInput[];
      setItems(buildFleet(vessels, ags, mev, todayUTC()));
      setAt(new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }));
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Koneksi tidak dapat diselesaikan.';
      setErr(`Gagal memuat data armada: ${message}. Coba muat ulang.`);
    } finally {
      setBusy(false);
    }
  }, [user]);

  useEffect(() => {
    if (enabled) load();
  }, [load, enabled]);

  return { items, err, busy, at, load };
}