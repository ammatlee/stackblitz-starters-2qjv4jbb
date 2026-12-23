'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { supabase } from '../../../lib/supabase';
import type { KeyedClient } from '../../../lib/rowLock';
import { canonicalJson, loadRemote, saveRemote } from '../../../lib/checklistStore';
import type { CheckStore } from '../../../lib/checklistStore';

export type SyncStatus = 'off' | 'idle' | 'saving' | 'saved' | 'error' | 'conflict';

const DEBOUNCE_MS = 800;

/**
 * Satu baris checklist di server (tabel nb_material_checks) untuk satu slot. Dibaca sekali saat tampil, disimpan dengan jeda
 * singkat setelah perubahan terakhir (dan segera saat komponen ditutup), dengan cek edit bersamaan. Tanpa store (halaman Rumus),
 * tanpa Supabase, atau tabel belum dibuat: available=false dan semuanya berjalan seperti sebelumnya (simpanan di perangkat).
 */
export function useRemoteRow(store: CheckStore | undefined, scope: string | undefined, slot: string) {
  const client = store && supabase ? (supabase as unknown as KeyedClient) : null;
  const [loaded, setLoaded] = useState(!client);
  const [available, setAvailable] = useState(false);
  /** Data dari server. nonce naik tiap kali data ini perlu diterapkan (pembacaan awal atau setelah bentrok). */
  const [remote, setRemote] = useState<{ data: unknown | null; nonce: number }>({ data: null, nonce: 0 });
  const [status, setStatus] = useState<SyncStatus>(client ? 'idle' : 'off');
  const [message, setMessage] = useState('');

  const version = useRef<number | null>(null);
  const lastJson = useRef<string | null>(null);
  const pending = useRef<unknown>(undefined);
  const running = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const alive = useRef(true);
  const storeRef = useRef<CheckStore | undefined>(store);
  storeRef.current = store;

  const pid = store?.projectId;
  const ikey = store?.itemKey;

  /** keepStatus: setelah bentrok, pesan bentrok harus tetap tampil (jangan ditimpa status "idle"). */
  const reload = useCallback(async (keepStatus = false) => {
    const s = storeRef.current;
    if (!client || !s) return;
    const r = await loadRemote(client, s, scope, slot);
    if (!alive.current) return;
    if (r.status === 'unavailable') {
      setAvailable(false);
      setStatus('off');
      setLoaded(true);
      return;
    }
    if (r.status === 'error') {
      setAvailable(false);
      setMessage(r.message);
      setStatus('error');
      setLoaded(true);
      return;
    }
    version.current = r.version;
    lastJson.current = r.data == null ? null : canonicalJson(r.data);
    setAvailable(true);
    if (!keepStatus) setStatus('idle');
    setRemote((o) => ({ data: r.data, nonce: o.nonce + 1 }));
    setLoaded(true);
  }, [client, scope, slot]);

  useEffect(() => {
    alive.current = true;
    if (client) void reload();
    return () => {
      alive.current = false;
    };
    // proyek atau item berganti = baris lain
  }, [client, reload, pid, ikey]);

  const flush = useCallback(async () => {
    const s = storeRef.current;
    if (!client || !s || running.current) return;
    running.current = true;
    try {
      while (pending.current !== undefined) {
        const data = pending.current;
        pending.current = undefined;
        const json = canonicalJson(data);
        if (json === lastJson.current) continue;
        if (alive.current) setStatus('saving');
        const r = await saveRemote(client, s, scope, slot, version.current, data);
        if (r.status === 'ok') {
          version.current = r.version ?? version.current;
          lastJson.current = json;
          if (alive.current) setStatus('saved');
        } else if (r.status === 'conflict') {
          pending.current = undefined;
          if (alive.current) {
            setMessage(r.message);
            setStatus('conflict');
          }
          await reload(true); // data terbaru dari server ditampilkan; perubahan lokal yang belum tersimpan ditimpa
          break;
        } else {
          if (alive.current) {
            setMessage(r.message);
            setStatus('error');
          }
          break;
        }
      }
    } finally {
      running.current = false;
    }
  }, [client, scope, slot, reload]);

  /** Jadwalkan penyimpanan. Dipanggil hanya setelah loaded; data yang sama dengan isi server dilewati. */
  const save = useCallback(
    (data: unknown) => {
      if (!client || !available) return;
      pending.current = data;
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => {
        timer.current = null;
        void flush();
      }, DEBOUNCE_MS);
    },
    [client, available, flush]
  );

  // komponen ditutup (mis. pindah tab) sebelum jeda habis: simpan sekarang
  useEffect(
    () => () => {
      if (timer.current) {
        clearTimeout(timer.current);
        timer.current = null;
      }
      if (pending.current !== undefined) void flush();
    },
    [flush]
  );

  /** Baris sudah ada di server (atau akan dibuat). Dipakai agar "kosongkan" ikut menghapus isi di server. */
  const exists = useCallback(() => version.current !== null, []);

  return { loaded, available, remote, status, message, save, exists };
}
